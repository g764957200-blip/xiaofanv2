## 问题描述

WSL 以 **root（UID 0）** 运行 Sandcastle 时，`docker()` 默认使用宿主机 UID 作为容器 `--user`。镜像按 **UID 1000** 构建，预检失败，bootstrap / planner 无法启动容器。

## 报错信息

```
Git worktree operation failed: Provider 'docker' create failed: UID mismatch:
image 'sandcastle:xiaofanv2' was built with UID 1000, but the expected UID is 0.
Rebuild the image with 'sandcastle docker build-image', or pass containerUid: 1000 to docker() to match the image.
```

日志：`.sandcastle/logs/master-sandcastle-bootstrap-generator-20260518-163241-bootstrap-generator.log`

## 复现方法

1. 以 root 在 WSL 构建镜像：`docker build --build-arg AGENT_UID=1000 --build-arg AGENT_GID=1000 -t sandcastle:xiaofanv2 .sandcastle`
2. `main.mts` 中**不**设置 `containerUid` / `containerGid`
3. 删除 `.sandcastle/bootstrap.sh`（触发 bootstrap-generator）
4. 执行：`npx tsx .sandcastle/main.mts`

## 处理

在 `main.mts` 的 `docker()` 中增加：

```typescript
containerUid: 1000,
containerGid: 1000,
```

## 环境

- 项目：`xiaofanv2`
- Sandcastle：本地 0.5.9，`file:../sandcastle`
- 宿主机：WSL2 root
