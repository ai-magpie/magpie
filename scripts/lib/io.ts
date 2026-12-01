import { readFile, readdir } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import type { Meta, Project, Section, SectionIndex } from "./types.ts";
import { isRecord } from "./guards.ts";

/**
 * 读取并解析 JSON，出错时给出带路径的提示。
 *
 * 返回 `unknown`：文件内容是外部输入，形状交给 validateData 守卫。
 */
export async function readJson(file: string): Promise<unknown> {
  const text = await readFile(file, "utf8");
  try {
    return JSON.parse(text);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`${file}: JSON 解析失败（${reason}）`);
  }
}

/**
 * 加载 data/ 下的全部数据。只负责读取，不做完整校验。
 *
 * `as Meta` 之类的断言曾把形状正确性完全押给 validateData；现在用 isRecord 做
 * 最小形状收窄（对象才消费），保证即使新入口忘了先校验，也不会拿 null/数组
 * 去取属性。字段级正确性仍由 validateData 担当守卫。
 */
export async function loadProject(root: string): Promise<Project> {
  const dataDir = join(root, "data");

  const read = async (file: string): Promise<Record<string, unknown>> => {
    const value = await readJson(file);
    if (!isRecord(value)) throw new Error(`${file}: 顶层必须是 JSON 对象`);
    return value;
  };

  const meta = (await read(join(dataDir, "meta.json"))) as unknown as Meta;
  const index = (await read(join(dataDir, "sections.json"))) as unknown as SectionIndex;

  const sectionDir = join(dataDir, "sections");
  let names: string[];
  try {
    names = await readdir(sectionDir);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`读取分类目录失败：${sectionDir}（${reason}）`);
  }

  /* files 的值与站点侧（src/lib/data.ts）统一为仓库相对 POSIX 路径：
     两端都消费这个字段时不必再猜「绝对还是相对」。读取时用 root 拼回绝对路径，
     否则 loadProject 会隐式依赖 cwd（调用方传的是绝对 root）。 */
  const files = new Map(
    names
      .filter((name) => name.endsWith(".json"))
      .map((name) => [
        name.slice(0, -".json".length),
        relative(root, join(sectionDir, name)).split(sep).join("/")
      ])
  );

  const order = Array.isArray(index.sections) ? index.sections : [];
  const sections = new Map<string, Section>();
  for (const id of order) {
    if (typeof id !== "string") continue;
    const file = files.get(id);
    if (file) sections.set(id, (await read(join(root, file))) as unknown as Section);
  }

  return { meta, index, files, sections };
}
