## 问题描述

构建 Step 9 从 `cursor.com` / `downloads.cursor.com` 拉取 CLI 时网络超时，镜像构建中断（沙箱内无 `agent` 命令）。

## 报错信息（典型）

```
curl: (28) Connection timed out after ...
# 或无法连接 downloads.cursor.com
```

## 复现方法

在网络受限环境（无代理、国内直连等）下构建含以下内容的 Dockerfile：

```dockerfile
RUN curl https://cursor.com/install -fsS | bash
```

## 处理

- 配置代理/VPN 后重试构建，或
- 临时注释该 `RUN`（镜像可建，但容器内无 Cursor agent CLI）
