## 问题描述

UID 修好后，`bootstrap-generator` 创建 worktree 并启动容器。在 **Setting up sandbox** 阶段，容器内执行 `git config --global --add safe.directory` 时，Git 认为 worktree 元数据目录不是合法仓库，随后清理 worktree 并抛出 `ExecError`。

## 报错信息

```
Worktree removed (no uncommitted changes)

ExecError: Command failed (exit 128): git config --global --add safe.directory "/home/agent/workspace"
fatal: not a git repository: /root/projects/xiaofanv2/.git/worktrees/sandcastle-bootstrap-generator-20260518-164103
```

日志：`.sandcastle/logs/master-sandcastle-bootstrap-generator-20260518-164103-bootstrap-generator.log`

## 复现方法

1. 已完成 Bug #1 的 `containerUid: 1000` 配置
2. 确保**不存在** `.sandcastle/bootstrap.sh`
3. 本地至少有一次 `git commit`
4. Docker 可用，镜像 `sandcastle:xiaofanv2` 已构建
5. 执行：`npx tsx .sandcastle/main.mts`

## 可能原因

- 前一次失败留下的陈旧 worktree 未清理
- 容器 bind-mount 下 worktree `.git` → `gitdir:` 与 `.git/worktrees/<name>` 不同步
- WSL + `/root/projects/...` 路径在 Docker bind-mount 上的兼容性

## 处理（本次采用）

- 手动添加 no-op `.sandcastle/bootstrap.sh`，跳过 bootstrap-generator
- 清理陈旧 worktree：`git worktree remove --force ...`；`git worktree prune`
