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

## 云开发 / recognizeMenu（Slice 2）

1. 微信开发者工具 → **云开发** → 开通环境，记下 **环境 ID**。
2. 复制配置：
   ```bash
   cp miniprogram/services/cloud.local.example.js miniprogram/services/cloud.local.js
   ```
   在 `miniprogram/services/cloud.local.js` 中设置 `envId`，并将 **`useStubRecognition: false`**。  
   （若你之前在 `miniprogram/config/cloud.local.js` 配过，可复制到 `services/` 下同名文件。）
3. 部署云函数（在开发者工具中右键 `cloudfunctions/recognizeMenu` → 上传并部署），在云函数配置中填入（见 `cloudfunctions/recognizeMenu/config.example.json`）：
   - **`DASHSCOPE_API_KEY`**（必填，默认识别走 **Qwen-VL 多模态** `qwen-vl-plus`）
   - 可选：`VL_MODEL`（默认 `qwen-vl-plus`）、`RECOGNITION_MODE`（默认 `vl`；设为 `ocr` 才走腾讯 OCR + 文本 LLM）
   - 仅 `RECOGNITION_MODE=ocr` 时需要：`TENCENT_SECRET_ID` / `TENCENT_SECRET_KEY`
4. 编译后首页「开始识别」将：上传图片 → 调用一段式 `recognizeMenu`（VL 看图直接出 JSON）→ 进入看菜品页。  
   未配置时默认仍为 **stub 演示**（`useStubRecognition: true`）。

## 切片进度

已完成 **#13–#17**（首页 → 识别 → 看菜品增强）。详见 [docs/SLICES.md](./docs/SLICES.md)。

下一步：**#18** 分类稳定化 → **#19–#21** 偏好 / 推荐 / 点餐卡。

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
