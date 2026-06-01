# 纵向切片进度（xiaofanv2）

| Slice | Issue | 状态 | 说明 |
|-------|-------|------|------|
| 1 | #13 首页语言+拍照+隐私 | ✅ | 首页闭环 |
| 2 | #14 recognizeMenu VL / OCR+LLM | ✅ | 默认 Qwen-VL 多模态；`RECOGNITION_MODE=ocr` 回退旧链路 |
| 3 | #15 成本阈值+失败恢复 | ✅ | 0.03 提示 / 0.05 拦截、自动重试 1 次 |
| 4 | #16 删云图+12h 缓存 | ✅ | 云函数识别后删图；本地 12h 结果缓存 |
| 5 | #17 看菜品增强 | ✅ | 全部/收藏/分类筛选、收藏、编辑、手动添加 |
| 6 | #18 分类稳定化 | ✅ | LLM 分类 + 规则兜底；云函数/客户端统一 `menu-category` |
| 7 | #19 设偏好页 | ✅ | 内嵌于 `menuview`（无新页面，避免 WSL 同步问题）；人数/忌口/口味/道数 |
| 8 | #20 推荐页 | ✅ | 内嵌 `menuview`：平铺卡、评分排序、忌口沉底、选中与跳过确认 |
| 9 | #21 去点餐 | ✅ | 内嵌 `menuview`：多语言、礼貌/极简、总价/忌口开关、复制 |
| 10–12 | #22–#24 | ⏳ | 历史、纠错、灰度 |

## 配置备忘

- 云函数环境变量（各一条，不可重复）：**`DASHSCOPE_API_KEY`**（必填）；可选 `RECOGNITION_MODE`（默认 `vl`）、`VL_MODEL`；仅 OCR 模式需 `TENCENT_SECRET_ID` / `TENCENT_SECRET_KEY`
- 小程序：`miniprogram/services/cloud.local.js` → `envId`、`useStubRecognition`

## 下一步建议

1. **#22** 餐厅级收藏 + 历史快照
2. 真机验证：推荐 → 点餐卡复制；跳过推荐默认选菜
3. 真机预览 + 关闭 GitHub #13–#19
