---
name: init-template
description: 指导下游用户把模板初始化为自己站点的流程。在用户说"刚克隆模板/要初始化/Use this template 之后"或询问如何开始使用本模板时使用。
---

# 初始化模板

本仓库是模板：克隆后跑一次 `npm run init` 即可变成自己的站点，不需要改代码。

## 步骤

1. 安装依赖：`npm install`。
2. 交互式初始化（会问名称 / 仓库 / 描述三件事）：`npm run init`。
   或非交互（CI 或脚本）：

   ```bash
   npm run init -- --yes --name "My List" --repo me/my-list \
     --desc "一句话说明" --reset-data
   ```

   参数含义用 `npm run init -- --help` 查看；`--reset-data` 用示例数据替换
   现有收录，`--keep-data`（默认）保留。

3. `init` 只改"身份"（config.json、package.json、LICENSE 等），不改"文案
   风格"：`tagline`、`contributing`、`messages` 仍是模板措辞，提醒用户按
   自己的站点改一遍 `config.json`。
4. 本地预览：`npm run dev`。
5. 提交：`init` 的改动是普通工作区改动，`npm run check:all` 通过后提交。

## 部署

默认 GitHub Pages（`.github/workflows/pages.yml` 已就位，Settings → Pages →
Source 选 GitHub Actions）；其他平台构建命令 `npm run site`，产物目录 `dist`。
完整说明见仓库根目录的 `TEMPLATE.md`。
