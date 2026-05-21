// @ts-nocheck
var cloudSettings = {
  envId: 'cloudbase-d6gr5yvfg69e4eb0b',
  useStubRecognition: true,
};

try {
  var local = require('./services/cloud.local.js');
  if (local) {
    if (local.envId) {
      cloudSettings.envId = local.envId;
    }
    if (local.useStubRecognition !== undefined) {
      cloudSettings.useStubRecognition = !!local.useStubRecognition;
    }
  }
} catch (e) {
  /* 使用上方默认值；也可编辑 services/cloud.local.js */
}

App({
  globalData: cloudSettings,

  onLaunch: function () {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上基础库以使用云能力');
    }
    /* 不在启动时 wx.cloud.init，避免 DevTools 报 timeout；识别前再初始化 */
  },
});
