// @ts-nocheck
App({
  onLaunch: function () {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上基础库以使用云能力');
      return;
    }
    var useStub = true;
    try {
      var local = require('./services/cloud.local.js');
      if (local && local.useStubRecognition !== undefined) {
        useStub = !!local.useStubRecognition;
      }
    } catch (e) {
      /* 无 cloud.local.js */
    }
    if (useStub) {
      return;
    }
    var initOptions = { traceUser: true };
    try {
      var cfg = require('./services/cloud.local.js');
      if (cfg && cfg.envId) {
        initOptions.env = cfg.envId;
      }
    } catch (e2) {
      /* 使用开发者工具当前选中的云环境 */
    }
    wx.cloud.init(initOptions);
  },
});
