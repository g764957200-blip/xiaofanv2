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

## 根因（已确认）

WSL 下仓库在 `/root/projects/...`，宿主机 `/root` 为 `700`，容器以 **UID 1000** 运行时无法遍历 `/root`，因此读不到 bind-mount 在 `/root/.../.git/worktrees/...` 的元数据 → `fatal: not a git repository`。

## 修复

1. **Sandcastle**（`../sandcastle`）：`patchGitMountsForWindows` 在 Linux worktree 上同样生效，将父 `.git` 挂到 `/.sandcastle-parent-git` 并重写 worktree 的 `gitdir:`（ADR-0006）。
2. **`main.mts`**：去掉多余的同路径 `.git` mount；保留 `containerUid: 1000`。
3. **`npm run sandcastle:doctor`**：增加 UID 1000 + ADR-0006 的 worktree 自检。

## 其他

- 清理陈旧 worktree：`npm run sandcastle:clean`
- 若仍见 `Connection stalled`：属 Cursor API 网络，与 git 无关；确认未设置无效 `HTTPS_PROXY`，宿主机 `agent` 可直连后再跑
