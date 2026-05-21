// @ts-nocheck
var { syncView } = require('./menuview-sync.js');

var RECOGNIZED_MENU_KEY = 'recognizedMenu';

function loadRecognizedMenu() {
  try {
    var raw = wx.getStorageSync(RECOGNIZED_MENU_KEY);
    if (raw && typeof raw === 'object' && Array.isArray(raw.items)) {
      return raw;
    }
  } catch (e) {
    /* ignore */
  }
  return null;
}

Page({
  data: {
    hasMenu: false,
    restaurantName: '',
    languageLabel: '',
    categories: [],
    itemCount: 0,
  },

  onLoad: function () {
    var menu = loadRecognizedMenu();
    this.setData(syncView(menu));
  },

  onShow: function () {
    var menu = loadRecognizedMenu();
    this.setData(syncView(menu));
  },

  onBackHome: function () {
    wx.navigateBack({
      fail: function () {
        wx.redirectTo({ url: '/pages/index/index' });
      },
    });
  },
});
