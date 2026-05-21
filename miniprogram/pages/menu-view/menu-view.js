// @ts-nocheck
var { loadRecognizedMenu } = require('../../services/menu-session-store.js');
var { syncView } = require('./menu-view-sync.js');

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
