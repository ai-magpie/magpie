---
name: run-checks
description: 运行项目校验并修复不一致。在用户要求"跑校验/检查项目"或提交前验证时使用。
---

# 运行校验

1. 运行 `npm run check:all`（格式、生成一致性、构建、测试全量检查）。
2. 有失败时读错误输出，先跑对应的生成/修复命令再重跑：
   - README 与 data/ 不一致 → `npm run build`
   - 品牌产物与 config.json 不一致 → `npm run sync:brand`
   - 格式问题 → `npm run format`
3. 全部通过后简述通过了哪些检查；若有生成物被更新，提醒用户一并提交。
