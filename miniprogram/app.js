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

function initCloudIfNeeded() {
  if (!wx.cloud || cloudSettings.useStubRecognition) {
    return;
  }
  var options = { traceUser: true };
  if (cloudSettings.envId) {
    options.env = cloudSettings.envId;
  }
  wx.cloud.init(options);
}

App({
  globalData: cloudSettings,

  onLaunch: function () {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上基础库以使用云能力');
      return;
    }
    initCloudIfNeeded();
  },
});
