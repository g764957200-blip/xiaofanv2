// @ts-nocheck
var MENU_LANGUAGES = [
  { id: 'en', label: '英语' },
  { id: 'ja', label: '日语' },
  { id: 'ko', label: '韩语' },
  { id: 'th', label: '泰语' },
  { id: 'fr', label: '法语' },
  { id: 'de', label: '德语' },
  { id: 'es', label: '西班牙语' },
  { id: 'it', label: '意大利语' },
  { id: 'vi', label: '越南语' },
  { id: 'zh', label: '中文' },
];

var MAX_IMAGES = 10;

function HomeCaptureSession(initial) {
  initial = initial || {};
  this.languageId =
    initial.languageId !== undefined && initial.languageId !== null
      ? initial.languageId
      : null;
  this.images = initial.images ? initial.images.slice() : [];
  this.privacyConsent = !!initial.privacyConsent;
}

HomeCaptureSession.prototype.selectLanguage = function (languageId) {
  this.languageId = languageId;
};

HomeCaptureSession.prototype.addImages = function (paths) {
  var room = MAX_IMAGES - this.images.length;
  if (room <= 0) return { ok: false, reason: 'max_images' };
  for (var i = 0; i < paths.length && i < room; i++) {
    this.images.push(paths[i]);
  }
  return { ok: true };
};

HomeCaptureSession.prototype.removeImage = function (index) {
  if (index < 0 || index >= this.images.length) return;
  this.images.splice(index, 1);
};

HomeCaptureSession.prototype.moveImageUp = function (index) {
  if (index <= 0 || index >= this.images.length) return;
  var tmp = this.images[index - 1];
  this.images[index - 1] = this.images[index];
  this.images[index] = tmp;
};

HomeCaptureSession.prototype.moveImageDown = function (index) {
  if (index < 0 || index >= this.images.length - 1) return;
  var tmp = this.images[index + 1];
  this.images[index + 1] = this.images[index];
  this.images[index] = tmp;
};

HomeCaptureSession.prototype.setPrivacyConsent = function (consent) {
  this.privacyConsent = !!consent;
};

HomeCaptureSession.prototype.canStartRecognition = function () {
  return this.getReadiness().status === 'ready';
};

HomeCaptureSession.prototype.getReadiness = function () {
  var blockers = [];
  if (!this.languageId) blockers.push('选择菜单语言');
  if (this.images.length === 0) blockers.push('添加菜单照片');
  if (!this.privacyConsent) blockers.push('同意隐私说明');

  if (blockers.length === 0) {
    return { status: 'ready', blockers: ['可以开始识别'] };
  }
  if (!this.languageId) {
    return { status: 'missing_language', blockers: blockers };
  }
  if (this.images.length === 0) {
    return { status: 'missing_images', blockers: blockers };
  }
  return { status: 'privacy_required', blockers: blockers };
};

HomeCaptureSession.prototype.toJSON = function () {
  return {
    languageId: this.languageId,
    images: this.images.slice(),
    privacyConsent: this.privacyConsent,
  };
};

HomeCaptureSession.fromJSON = function (data) {
  return new HomeCaptureSession(data || {});
};

var STORAGE_KEY = 'homeCaptureSession';

function loadSession() {
  try {
    var raw = wx.getStorageSync(STORAGE_KEY);
    if (raw && typeof raw === 'object') {
      return HomeCaptureSession.fromJSON(raw);
    }
  } catch (e) {
    /* ignore */
  }
  return new HomeCaptureSession();
}

function saveSession(session) {
  wx.setStorageSync(STORAGE_KEY, session.toJSON());
}

function syncPage(session) {
  var readiness = session.getReadiness();
  var titles = {
    missing_language: '还差一步',
    missing_images: '还差一步',
    privacy_required: '还差一步',
    ready: '可以开始识别',
  };
  var json = session.toJSON();
  var imageCount = json.images.length;
  var languages = [];
  var i;
  for (i = 0; i < MENU_LANGUAGES.length; i++) {
    var lang = MENU_LANGUAGES[i];
    languages.push({
      id: lang.id,
      label: lang.label,
      active: json.languageId == lang.id,
    });
  }
  var imageRows = [];
  for (i = 0; i < json.images.length; i++) {
    imageRows.push({
      path: json.images[i],
      index: i,
      moveUpDisabled: i === 0,
      moveDownDisabled: i >= imageCount - 1,
    });
  }
  return {
    session: json,
    languages: languages,
    imageRows: imageRows,
    maxImages: MAX_IMAGES,
    imageCount: imageCount,
    atImageLimit: imageCount >= MAX_IMAGES,
    addPhotoLabel:
      imageCount >= MAX_IMAGES ? '已达 10 张上限' : '+ 拍照 / 相册',
    readiness: readiness,
    readinessTitle: titles[readiness.status],
    canStart: session.canStartRecognition(),
  };
}

Page({
  data: {
    languages: [],
    maxImages: MAX_IMAGES,
    session: { languageId: null, images: [], privacyConsent: false },
    readiness: { status: 'missing_language', blockers: ['选择菜单语言'] },
    readinessTitle: '还差一步',
    canStart: false,
    imageCount: 0,
    imageRows: [],
    atImageLimit: false,
    addPhotoLabel: '+ 拍照 / 相册',
  },

  onLoad: function () {
    this._session = loadSession();
    this.setData(syncPage(this._session));
  },

  onShow: function () {
    if (this._session) {
      this.setData(syncPage(this._session));
    }
  },

  _persist: function () {
    saveSession(this._session);
    this.setData(syncPage(this._session));
  },

  onSelectLanguage: function (e) {
    var id = e.currentTarget.dataset.id;
    this._session.selectLanguage(id);
    this._persist();
  },

  onAddImages: function () {
    var self = this;
    var remaining = MAX_IMAGES - this._session.images.length;
    if (remaining <= 0) {
      wx.showToast({ title: '最多 10 张', icon: 'none' });
      return;
    }
    wx.chooseMedia({
      count: remaining,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: function (res) {
        var paths = [];
        var j;
        for (j = 0; j < res.tempFiles.length; j++) {
          paths.push(res.tempFiles[j].tempFilePath);
        }
        var result = self._session.addImages(paths);
        if (!result.ok) {
          wx.showToast({ title: '最多 10 张', icon: 'none' });
        }
        self._persist();
      },
    });
  },

  onRemoveImage: function (e) {
    this._session.removeImage(Number(e.currentTarget.dataset.index));
    this._persist();
  },

  onMoveUp: function (e) {
    this._session.moveImageUp(Number(e.currentTarget.dataset.index));
    this._persist();
  },

  onMoveDown: function (e) {
    this._session.moveImageDown(Number(e.currentTarget.dataset.index));
    this._persist();
  },

  onTogglePrivacy: function () {
    this._session.setPrivacyConsent(!this._session.privacyConsent);
    this._persist();
  },

  onShowPrivacy: function () {
    wx.showModal({
      title: '相机与上传说明',
      content:
        '开始识别时，我们会使用您拍摄的菜单照片进行 OCR 与结构化处理。识别成功后将删除云端原图。您可先浏览本页内容，仅在点击「开始识别」前需勾选同意。',
      showCancel: false,
      confirmText: '知道了',
    });
  },

  onStartRecognition: function () {
    if (!this._session.canStartRecognition()) {
      if (!this._session.privacyConsent) {
        wx.showModal({
          title: '请先同意隐私说明',
          content: '勾选同意后即可开始识别菜单。',
          confirmText: '去勾选',
          showCancel: false,
        });
      } else {
        var blockers = this._session.getReadiness().blockers;
        wx.showToast({
          title: blockers[0] || '请完成必填项',
          icon: 'none',
        });
      }
      return;
    }

    var self = this;
    var json = this._session.toJSON();
    var recognizeMenu = require('../../services/recognize-menu.js').recognizeMenu;
    var saveRecognizedMenu =
      require('../../services/menu-session-store.js').saveRecognizedMenu;
    wx.showLoading({ title: '识别中...', mask: true });
    recognizeMenu({
      imagePaths: json.images,
      languageHint: json.languageId,
    })
      .then(function (result) {
        wx.hideLoading();
        if (!result.ok) {
          wx.showModal({
            title: '识别未成功',
            content: (result.message || '请稍后重试') + '\n' + (result.suggestion || ''),
            showCancel: false,
            confirmText: '知道了',
          });
          return;
        }
        saveRecognizedMenu(result.menu);
        wx.navigateTo({ url: '/pages/menuview/menuview' });
      })
      .catch(function () {
        wx.hideLoading();
        wx.showModal({
          title: '识别未成功',
          content: '识别过程出现异常，请稍后重试。',
          showCancel: false,
          confirmText: '知道了',
        });
      });
  },
});
