// @ts-nocheck
var cloudConfig = require('./services/cloud-config.js');

App({
  onLaunch: function () {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上基础库以使用云能力');
      return;
    }
    var initOptions = { traceUser: true };
    if (cloudConfig.envId) {
      initOptions.env = cloudConfig.envId;
    }
    wx.cloud.init(initOptions);
  },
});
