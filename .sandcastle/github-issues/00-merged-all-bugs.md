# Sandcastle + Docker 初始化问题汇总（WSL2 root）

来自消费者项目 **xiaofanv2** 集成 Sandcastle **0.5.9**（`file:../sandcastle`）+ Docker 沙箱的真实踩坑记录。

## 环境

| 项 | 值 |
|----|-----|
| 宿主机 | WSL2，用户 **root**（UID 0） |
| 镜像 | `sandcastle:xiaofanv2`，`AGENT_UID/GID=1000` |
| 模板 | `parallel-planner-with-review`，GitHub Issues backlog |
| 入口 | `npx tsx .sandcastle/main.mts` |

## 目录

1. [Docker UID 不匹配](#bug-1-docker-uid-不匹配)
2. [bootstrap-generator worktree 无效](#bug-2-bootstrap-generator-worktree-无效)
3. [root 构建镜像 usermod 失败](#bug-3-root-构建镜像-usermod-失败)
4. [Cursor CLI 下载超时](#bug-4-cursor-cli-下载超时)
5. [GH_TOKEN 未配置](#bug-5-gh_token-未配置)
6. [无 git remote](#bug-6-无-git-remote)
7. [origin URL 重复拼接](#bug-7-origin-url-重复拼接)
8. [git push TLS 握手失败](#bug-8-git-push-tls-握手失败)

---

## Bug 1: Docker UID 不匹配

WSL 以 **root（UID 0）** 运行 Sandcastle 时，`docker()` 默认使用宿主机 UID 作为容器 `--user`。镜像按 **UID 1000** 构建，预检失败。

```
Git worktree operation failed: Provider 'docker' create failed: UID mismatch:
image 'sandcastle:xiaofanv2' was built with UID 1000, but the expected UID is 0.
Rebuild the image with 'sandcastle docker build-image', or pass containerUid: 1000 to docker() to match the image.
```

**复现**：root WSL 构建镜像 UID=1000；`main.mts` 不设 `containerUid`；删除 `bootstrap.sh`；`npx tsx .sandcastle/main.mts`

**处理**：`docker({ containerUid: 1000, containerGid: 1000 })`（参见 ADR-0014）

---

## Bug 2: bootstrap-generator worktree 无效

容器内 `git config --global --add safe.directory` 失败，worktree 元数据无效。

```
fatal: not a git repository: .../.git/worktrees/sandcastle-bootstrap-generator-20260518-164103
```

**处理**：手动添加 no-op `.sandcastle/bootstrap.sh`；`git worktree prune` 清理陈旧 worktree

---

## Bug 3: root 构建镜像 usermod 失败

```
usermod: UID '0' already exists
```

**处理**：`docker build --build-arg AGENT_UID=1000 --build-arg AGENT_GID=1000 ...`

---

## Bug 4: Cursor CLI 下载超时

Dockerfile `curl https://cursor.com/install` 在国内/受限网络超时，镜像无 `agent` CLI。

**处理**：代理后重建，或临时注释该 `RUN`

---

## Bug 5: GH_TOKEN 未配置

```
gh issue list ... exited with code 4: ... populate the GH_TOKEN environment variable
```

**处理**：`.sandcastle/.env` 配置 `GH_TOKEN`

---

## Bug 6: 无 git remote

```
no git remotes found
```

**处理**：`git remote add origin https://github.com/<user>/<repo>.git`

---

## Bug 7: origin URL 重复拼接

```
fatal: repository 'https://github.com/https://github.com/.../repo.git/repo.git/' not found
```

**处理**：`git remote set-url origin https://github.com/<user>/<repo>.git`（只写一次完整 URL）

---

## Bug 8: git push TLS 握手失败

```
GnuTLS, handshake failed: The TLS connection was non-properly terminated.
```

**处理**：SSH remote、HTTP 代理，或 `gh auth setup-git`

---

## 建议（维护者）

1. **Root + Docker**：文档强调 WSL root 必须 `containerUid`/`containerGid` 与镜像 build-arg 一致；`build-image` 在 root 下避免默认 UID 0。
2. **bootstrap-generator**：调查 bind-mount 下 worktree `gitdir` 与 `.git/worktrees/` 一致性。
3. **Init / GitHub Issues 模板**：`GH_TOKEN`、`git remote` 缺失时更早、更明确地报错。

## 相关

- 消费者项目：`g764957200-blip/xiaofanv2`
- 详细分条记录亦见该仓库 `.sandcastle/github-issues/`
