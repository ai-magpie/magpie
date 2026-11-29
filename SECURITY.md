# 安全策略

Magpie 是一个静态站点：清单数据在 `data/`，构建与校验脚本在 `scripts/`，产物由 GitHub Pages 托管，不接收用户输入，也不存储服务端数据。因此安全问题主要出在构建链、CI 工作流和依赖供应链上，而不是运行时。

## 支持范围

只有 `main` 分支的最新提交会得到修复。历史提交、fork 和已部署的旧版本不在范围内。

## 报告漏洞

**请不要开公开 issue。** 使用 GitHub 的私密漏洞上报：

<https://github.com/ai-magpie/magpie/security/advisories/new>

也可以在仓库的 Security 标签页里选择 Advisories → Report a vulnerability。

报告里请尽量写清：

- 受影响的文件、提交或工作流
- 复现步骤
- 影响评估，例如能否在 CI 中执行任意代码、能否篡改部署产物、是否需要额外前提

## 响应预期

单人维护，按尽力而为处理：

| 阶段         | 目标         |
| ------------ | ------------ |
| 确认收到     | 7 天内       |
| 给出初步判断 | 14 天内      |
| 修复或缓解   | 通常 30 天内 |

修复发布后会在此仓库的 Security Advisories 中致谢，除非报告者要求匿名。

## 关注范围

- `scripts/` 与 `.github/workflows/` 中的命令注入、路径穿越、权限过宽
- 依赖供应链：`package-lock.json` 完整性、GitHub Actions 以 SHA 固定的绕过
- 站点产物注入：`scripts/lib/render.ts`、`src/integrations/site-postprocess.ts` 对清单数据的处理
- 外链巡检（`scripts/check-links.ts`）读写越界之类的逻辑缺陷

## 不在范围

- 清单里外链指向的第三方站点自身的问题，这类请直接反馈给对应站点
- 收录建议、条目纠错、失效链接，这类走普通 issue 或 PR 即可
- 仅指出“缺少某个安全响应头”的自动扫描报告：本站托管在 GitHub Pages 上，响应头不可自定义

## 相关文档

- 构建与校验：`package.json` 的 `check:all` 脚本
- CI 与部署：`.github/workflows/ci.yml`、`.github/workflows/pages.yml`
