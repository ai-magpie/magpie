# AGENTS.md

本文件是给 AI coding agent 的项目说明书（AGENTS.md 开放标准，30+ 工具读取，
Claude Code 自 2.1.277 起无 CLAUDE.md 时也读取它）。

## 项目是什么

配置驱动的清单站点模板：`config.json` 是身份与文案，`data/` 是内容，
`src/` 与 `scripts/` 是机制。克隆后跑 `npm run init` 即可变成自己的站点。

## 分层规则（改动前先定位目标文件在哪一层）

| 层         | 位置                                                          | 策略                                     |
| ---------- | ------------------------------------------------------------- | ---------------------------------------- |
| 身份与文案 | `config.json`                                                 | 随时改；界面文案在 `messages` 里整句存放 |
| 内容       | `data/sections.json`（顺序）+ `data/sections/`（条目）        | 随时改；改后需 `npm run build`           |
| 机制       | `src/`、`scripts/`                                            | 谨慎改；下游仓库依赖它与上游同步         |
| 生成产物   | `README.md`、issue 表单、`theme.generated.css`、`favicon.svg` | 不要手改，由脚本生成                     |

完整目录约定与流程见 `.agents/skills/project-conventions/SKILL.md`。

## 常用命令

```bash
npm run build        # 从 data/ 重新生成 README 与 issue 表单
npm run validate     # 数据校验
npm run check:all    # 提交前全量校验（格式 / 生成一致性 / 构建 / 测试）
npm run sync:brand   # config.json 品牌色 → theme.generated.css + favicon.svg
npm run init         # 模板初始化（交互式；--yes 非交互）
npm run check:links  # 外链巡检
```

## 硬性规则

- 永远不直接编辑带"自动生成"标注的文件，改源头再生成。
- `site.repo` 必须是 `owner/name` 格式，否则构建无法推导站点地址。
- 单语言站点：不要在代码里散落界面字符串，文案进 `config.json` 的 `messages`。
- 本项目是**模板**：写文档或 agent 组件时不要引入任何站点特定的内容
  （站名、品牌色值、分类名、语言假设等），保持对下游仓库通用。
- 提交前跑 `npm run check:all`，报"不一致"时先跑对应生成命令。

## Agent 组件

技能在 `.agents/skills/`（Agent Skills 开放标准目录），加条目 / 重建产物 /
跑校验 / 改品牌 / 初始化模板各有对应技能，按需加载。
