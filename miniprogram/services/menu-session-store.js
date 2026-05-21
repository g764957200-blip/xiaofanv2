// @ts-nocheck
var STORAGE_KEY = 'recognizedMenu';

function saveRecognizedMenu(menu) {
  wx.setStorageSync(STORAGE_KEY, menu);
}

function loadRecognizedMenu() {
  try {
    var raw = wx.getStorageSync(STORAGE_KEY);
    if (raw && typeof raw === 'object' && Array.isArray(raw.items)) {
      return raw;
    }
  } catch (e) {
    /* ignore */
  }
  return null;
}

function clearRecognizedMenu() {
  try {
    wx.removeStorageSync(STORAGE_KEY);
  } catch (e) {
    /* ignore */
  }
}

module.exports = {
  STORAGE_KEY: STORAGE_KEY,
  saveRecognizedMenu: saveRecognizedMenu,
  loadRecognizedMenu: loadRecognizedMenu,
  clearRecognizedMenu: clearRecognizedMenu,
};
