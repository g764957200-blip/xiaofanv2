// @ts-nocheck
/**
 * 云配置写在本文件，避免 DevTools 启动时 require 模块导致 timeout 白屏。
 * 也可复制 miniprogram/services/cloud.local.example.js 中的值到下方。
 */
var cloudSettings = {
  envId: 'cloudbase-d6gr5yvfg69e4eb0b',
  /** true=演示假菜单；false=真云函数识别（需已部署 recognizeMenu） */
  useStubRecognition: false,
};

App({
  globalData: cloudSettings,

  onLaunch: function () {
    /* 勿在 onLaunch 里 require 或 wx.cloud.init，模拟器易 timeout */
  },
});
