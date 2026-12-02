# 使用这个模板

这是一个「清单站点」模板：`data/` 存内容，`config.json` 存身份，`src/` 是机制。
克隆之后不需要改任何代码，就能变成你自己的站点。

## 快速开始

```bash
# 1. 在 GitHub 上点「Use this template」创建仓库，然后
git clone git@github.com:<you>/<repo>.git
cd <repo>

# 2. 安装依赖并初始化（交互式，会问名称 / 仓库 / 描述）
npm install
npm run init

# 3. 本地预览
npm run dev
```

非交互（CI 或脚本里）：

```bash
npm run init -- --yes --name "My List" --repo me/my-list --desc "一句话说明" --reset-data
```

## `init` 会改什么

| 文件                                                          | 改动                                                                                                                                  |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `config.json`                                                 | `site.name` / `slug` / `repo` / `site` / `description` / `author` / `license` / `branch`；`template` 置为 `false`，清掉旧的 `updated` |
| `package.json`                                                | name、description、author、repository、bugs、homepage                                                                                 |
| `LICENSE`                                                     | 版权行（年份 + 作者），法律正文不动                                                                                                   |
| `SECURITY.md`                                                 | 仓库链接与默认分支名                                                                                                                  |
| `.github/ISSUE_TEMPLATE/config.yml`                           | 安全问题与线上站点两个链接                                                                                                            |
| `data/`                                                       | 仅 `--reset-data`：用 `examples/data/` 覆盖（2 个示例分类）                                                                           |
| `README.md`、issue 表单、`theme.generated.css`、`favicon.svg` | 重新生成                                                                                                                              |

`--keep-data`（默认）保留模板里现有的收录；`--force` 可重跑。

跑完 `init` 后必须提交：它是普通的工作区改动，`npm run check:all` 会验证一致性。

`init` 只改「身份」，不改「文案风格」：`tagline`、`contributing`、`messages` 仍是
模板自带的措辞，记得按自己的站点改一遍 `config.json`。

## 之后怎么用

- **改站点身份 / 文案**：只改 `config.json`（`site`、`messages` 两块）。
- **改品牌色**：改 `config.json` 的 `brand.accent` / `brand.background`，然后 `npm run sync:brand`；
  `dev` 与 `site` 会自动跑，`check:all` 会拦下忘记重新生成的情况。
- **改 logo**：改 `scripts/lib/logo.ts` 的 `MARK`（几何唯一来源，组件与 favicon 同时跟随）。
- **加内容**：在 `data/sections/` 加 JSON，并把 id 写进 `data/sections.json`；
  然后 `npm run build` 重新生成 README 与 issue 表单的分类下拉。
- **换语言**：`config.json` 的 `site.locale` 与 `messages` 全部文案；分类/条目内容本身就是纯文本。

### 关于多语言

本模板是**单语言站点**：一个仓库一种语言，`site.locale` 驱动 `<html lang>`、`og:locale`
与 Intl 日期格式，文案在 `config.json` 的 `messages` 里整句存放。

想换语言不需要改代码：把 `locale` 改成 `en-US`，再把 `messages` 与 `data/` 的内容翻一遍即可。

**同一个站点同时提供中英文**属于另一件事，需要先改路由策略：当前 `base: "./"` 的相对化方案
只支持根目录页面（`site-postprocess` 会拒绝子目录页面），所以 `/en/` 这类语言前缀不能直接加。
真要做，顺序是：换资产策略 → 加 `/[locale]/` 路由 → 内容按语言分目录 → 每语言生成
sitemap/404/README。

## 部署

默认面向 GitHub Pages：

1. Settings → Pages → Source 选 **GitHub Actions**（`pages.yml` 已就位）。
2. 项目站点（`https://<owner>.github.io/<repo>/`）无需配置，地址会自动推导。
3. 自定义域名：在 `config.json` 里写死 `site.site`（必须带尾斜杠），
   并在 Pages 里配置自定义域名。
4. 其他平台（Vercel / Netlify / Cloudflare Pages）：构建命令 `npm run site`，
   产物目录 `dist`，同样用 `site.site` 指定正式地址。

> 注意：项目站点的 `robots.txt` 只有 `<owner>.github.io/<repo>/robots.txt` 能被访问，
> 爬虫只读域名根；想让它生效需要自定义域名或用户/组织站点。

## 跟进上游改进

模板的机制代码（`src/`、`scripts/`）会持续演进，衍生仓库可以手动同步：

```bash
git remote add upstream https://github.com/ai-magpie/magpie.git
git fetch upstream
git merge upstream/main   # 冲突大概率落在 config.json，属于预期
```

配置驱动的好处正在这里：衍生仓库与上游的 `src/` 保持一致，冲突面集中在数据与配置。

## 目录约定

```
config.json                 身份 + 品牌 + 阈值 + 全部站点文案（唯一手改的配置）
data/                       内容：分类顺序、分类条目、外链白名单
examples/data/              init --reset-data 用的示例数据
src/                        机制：页面、组件、样式、客户端脚本（衍生仓库尽量不动）
scripts/                    构建、校验、生成（README / issue 表单 / 品牌产物）
```

## 常见问题

- **改了 `config.json` 但页面没变**：颜色/图标需要 `npm run sync:brand`（开发与构建会自动跑）。
- **`check:all` 报「theme.generated.css 与 config.json 不一致」**：跑 `npm run sync:brand` 再提交。
- **`check:all` 报「README 与 data/ 不一致」**：跑 `npm run build` 再提交。
- **构建报「无法确定站点地址」**：`site.repo` 必须是 `owner/name`，或显式给 `site.site`（https）。
