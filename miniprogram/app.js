// @ts-nocheck
App({
  onLaunch: function () {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上基础库以使用云能力');
      return;
    }
    var initOptions = { traceUser: true };
    try {
      var local = require('./services/cloud.local.js');
      if (local && local.envId) {
        initOptions.env = local.envId;
      }
    } catch (e) {
      /* 无 cloud.local.js 时使用开发者工具当前选中的云环境 */
    }
    wx.cloud.init(initOptions);
  },
});
