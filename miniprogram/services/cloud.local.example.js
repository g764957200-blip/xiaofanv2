/**
 * 本地备忘；微信 DevTools 请改 miniprogram/app.js 的 globalData（勿在 app 里 require 本文件，易白屏）。
 */
module.exports = {
  envId: 'cloudbase-your-env-id',
  /** true=演示假菜单(秒出)；false=真 OCR+LLM(需云函数+密钥，较慢) */
  useStubRecognition: true,
};
