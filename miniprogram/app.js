// @ts-nocheck
var cloudSettings = {
  envId: 'cloudbase-d6gr5yvfg69e4eb0b',
  useStubRecognition: true,
};

App({
  globalData: cloudSettings,

  onLaunch: function () {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上基础库以使用云能力');
      return;
    }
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
      /* 无 cloud.local.js 时使用 globalData 默认值 */
    }
  },
});
