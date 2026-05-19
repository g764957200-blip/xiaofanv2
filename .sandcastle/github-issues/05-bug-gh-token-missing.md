## 问题描述

`plan-prompt.md` 在沙箱内执行 `gh issue list`。`.sandcastle/.env` 中 `GH_TOKEN` 为空时失败。

## 报错信息

```
PromptError: Command `gh issue list --state open -l Sandcastle ...` exited with code 4:
To get started with GitHub CLI, please run: gh auth login
Alternatively, populate the GH_TOKEN environment variable with a GitHub API authentication token.
```

## 复现方法

1. `bootstrap.sh` 已存在，能进入 Iteration 1
2. `.sandcastle/.env` 中 `GH_TOKEN=` 为空
3. `npx tsx .sandcastle/main.mts`

## 处理

在 `.sandcastle/.env` 写入有效 `GH_TOKEN`（Fine-grained 或 Classic PAT）。
