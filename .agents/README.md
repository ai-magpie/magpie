# Agent Skills

本目录存放本仓库的 agent 管理组件，遵循 [Agent Skills](https://agentskills.io)
开放标准的目录约定：技能放在 `.agents/skills/<name>/SKILL.md`。它会随模板
一起带到下游仓库，内容只描述**机制**（目录约定与构建流程），不包含任何与
具体站点内容、品牌、语言绑定的信息。

## 结构

```plaintext
.agents/
└── skills/
    └── <skill-name>/
        ├── SKILL.md          # 必需：YAML frontmatter（name + description）+ 指令正文
        ├── scripts/          # 可选：辅助脚本
        └── references/       # 可选：附加参考文档
```

## 约定

- 每个 skill 一个目录，`SKILL.md` 必须有 `name` 和 `description` frontmatter；
  `description` 要能被 agent 自动触发，但不夸大适用范围。
- 正文遵循渐进披露：指令保持精简（建议 < 5000 tokens），细节放
  `references/`，可执行步骤放 `scripts/`。
- 与 Claude Code 等客户端的原生目录（如 `.claude/skills/`）不同，
  `.agents/skills/` 是**跨客户端互操作**路径——用任何兼容 Agent Skills
  标准的工具都能发现这里的技能，不要把技能只放到某个客户端的私有目录。
- 所有 skill 都与 `package.json` 里的现有 script 对齐；script 改名时同步
  更新这里。

## 与项目的关系

本仓库是配置驱动：`config.json` 是身份与文案，`data/` 是内容，
`src/` 与 `scripts/` 是机制。agent 的工作应优先落在 `config.json` 与
`data/`，机制层的改动需要额外谨慎并跑全量校验。改动前先读
`skills/project-conventions/SKILL.md`。
