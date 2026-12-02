import { readFile, readdir } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { normalizeConfig } from "./config-schema.ts";
import type { Config, Section, SectionIndex, SiteData } from "./types.ts";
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

/** 顶层必须是对象：后面所有字段访问都以此为前提。 */
async function readObject(file: string): Promise<Record<string, unknown>> {
  const value = await readJson(file);
  if (!isRecord(value)) throw new Error(`${file}: 顶层必须是 JSON 对象`);
  return value;
}

/**
 * 加载一个站点的全部数据：`config.json` + `data/`。只负责读取与归一化，
 * 不做完整校验（validateData 才是规则源）。
 *
 * 配置在这里就归一化：渲染端要的是补全默认值、可推导地址的结果；而校验看到
 * 的仍是同一份对象（归一化会保留未知字段），所以拼写错误不会被吞掉。
 */
export async function loadSite(root: string): Promise<SiteData> {
  const configFile = join(root, "config.json");
  const rawConfig = await readObject(configFile);
  const config: Config = normalizeConfig(rawConfig);

  const dataDir = join(root, "data");
  const index = (await readObject(join(dataDir, "sections.json"))) as unknown as SectionIndex;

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
     否则 loadSite 会隐式依赖 cwd（调用方传的是绝对 root）。 */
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
    if (file) sections.set(id, (await readObject(join(root, file))) as unknown as Section);
  }

  return { config, index, files, sections };
}
