## 问题描述

remote URL 正确后，`git push` 因 GnuTLS 与 GitHub 的 TLS 握手异常失败（常见于 WSL2 + 国内网络/无代理）。

## 报错信息

```
fatal: unable to access 'https://github.com/g764957200-blip/xiaofanv2.git/':
GnuTLS, handshake failed: The TLS connection was non-properly terminated.
```

## 复现方法

```bash
git remote set-url origin https://github.com/g764957200-blip/xiaofanv2.git
git push -u origin master   # WSL，网络受限或未配置代理
```

## 处理（择一）

- 改用 SSH：`git remote set-url origin git@github.com:g764957200-blip/xiaofanv2.git`
- 为 Git 配置 HTTP 代理
- `gh auth login` + `gh auth setup-git`
