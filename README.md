# xiaofanv2

**智能菜单助手** — 微信原生小程序（完整版规格见 [docs/PRD.md](./docs/PRD.md)）。与 `xiaofan` 极简 MVP 为不同范围。

## 技术栈

- 微信小程序原生（WXML / WXSS / JS）
- TypeScript 仅用于 `tsc --noEmit` 类型检查（运行时仍为 JS）
- 云函数目录已预留（`cloudfunctions/`，按需启用云开发）

## 安装微信开发者工具（你当前未安装）

你在 **WSL2** 下开发时，推荐在 **Windows 宿主机** 安装开发者工具，再打开 WSL 里的项目路径。

### 1. Windows 安装

1. 打开 [微信开发者工具下载页](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 下载并安装 **Windows 稳定版**
3. 用微信扫码登录

### 2. 在 WSL 项目中打开

1. 启动微信开发者工具 → **导入项目**
2. 目录选择（任选其一）：
   - 资源管理器地址栏输入：`\\wsl$\<你的发行版名>\root\projects\xiaofanv2`
   - 或在工具里浏览到上述路径
3. **AppID**：首版可用测试号（工程已配置 `touristappid`）；注册正式小程序后，复制 `project.private.config.example.json` 为 `project.private.config.json`，填入真实 `appid`
4. 点击 **编译** → 模拟器应显示首页

**若报找不到 `pages/.../xxx.wxml`**：说明工具打开的不是当前这份仓库。在 WSL 执行 `npm run verify:pages`（应全部 `OK`），然后在 DevTools 左侧确认存在 `miniprogram/pages/menuview/`。仍失败则 **关闭项目 → 重新导入** 上述 `\\wsl$\...` 路径，并 **清缓存 → 全部清除** 后编译。

### 3. 真机预览（可选）

工具栏 **预览** → 手机微信扫码。测试号能力有限，正式能力需注册 AppID。

## 本地脚本（WSL / Linux）

```bash
cd /root/projects/xiaofanv2
npm install
npm run typecheck
npm test
```

## 目录结构

```
xiaofanv2/
├── project.config.json      # 微信工程配置（提交）
├── project.private.config.json  # 本地 AppID（gitignore）
├── miniprogram/             # 小程序前端
│   ├── app.js
│   ├── app.json
│   └── pages/index/         # 首页壳
└── cloudfunctions/          # 云函数（待按需添加）
```

## 下一步（按 PRD 第 1 周）

1. 接入 `wx.cloud.init` 与云开发环境
2. 首页：7 国切换 + 多图拍照/相册 + 已添加页数
3. 详见 [docs/PRD.md](./docs/PRD.md) 开发计划

## Sandcastle（WSL + Clash）

**完整网络设置**（避免 `Connection stalled`）：[.sandcastle/NETWORK.md](.sandcastle/NETWORK.md)

```bash
npm run sandcastle:doctor   # 必须 agent -p: OK 再跑下面
npm run sandcastle
```

要点：Clash 开 **Allow LAN** → WSL 测通 `10.255.255.254:端口` → 在 `.sandcastle/.env` 配置 `HTTPS_PROXY` / `HTTP_PROXY`。

## 相关

- 旧项目参考（菜单识别）：同级目录 `../xiaofan`
- Sandcastle 自动化：`.sandcastle/`
