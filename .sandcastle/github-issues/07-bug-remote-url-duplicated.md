## 问题描述

添加 remote 时把完整 URL 写了两遍，`git push` 返回 Not Found。

## 报错信息

```
remote: Not Found
fatal: repository 'https://github.com/https://github.com/g764957200-blip/xiaofanv2.git/xiaofanv2.git/' not found
```

## 复现方法

```bash
git remote add origin https://github.com/https://github.com/g764957200-blip/xiaofanv2.git/xiaofanv2.git
git push -u origin master
```

## 处理

```bash
git remote set-url origin https://github.com/g764957200-blip/xiaofanv2.git
```
