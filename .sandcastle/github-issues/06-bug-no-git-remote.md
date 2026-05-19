## 问题描述

`GH_TOKEN` 配置后，`gh issue list` 依赖 `git remote` 判断 GitHub 仓库；本地仓库未配置 `origin`。

## 报错信息

```
PromptError: ... exited with code 1: no git remotes found
```

## 复现方法

1. 本地 `git init` + commit，**未** `git remote add origin`
2. 已配置 `GH_TOKEN`
3. `npx tsx .sandcastle/main.mts`

## 处理

```bash
git remote add origin https://github.com/<user>/xiaofanv2.git
git push -u origin master   # 或 main
```
