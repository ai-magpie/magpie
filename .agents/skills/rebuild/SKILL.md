---
name: rebuild
description: 从数据重新生成 README 与 issue 表单。在用户要求"重新生成/重新构建产物"或改完 data/ 之后使用。
---

# 重新生成产物

1. 运行 `npm run build`，从 `data/` 重新生成 README 与 issue 表单。
2. 运行 `npm run validate` 确认数据无误。
3. 列出本次被修改的文件，提醒用户把数据改动与生成产物一起提交。
