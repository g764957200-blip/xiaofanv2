## 问题描述

在 **root** 下执行 `npx sandcastle docker build-image` 时，默认 `AGENT_UID=0`，与镜像内已有 root 用户冲突，**镜像构建失败**。

## 报错信息（典型）

```
usermod: UID '0' already exists
```

## 复现方法

```bash
cd ~/projects/xiaofanv2
npx sandcastle docker build-image   # 宿主机为 root，不传 build-arg
```

## 处理

显式指定非 0 UID 构建：

```bash
docker build \
  --build-arg AGENT_UID=1000 \
  --build-arg AGENT_GID=1000 \
  -t sandcastle:xiaofanv2 \
  -f .sandcastle/Dockerfile .
```
