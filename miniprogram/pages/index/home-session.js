// @ts-nocheck
/** ES5 — shared with tests; WeChat page uses inline copy in index.js */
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

module.exports = {
  MENU_LANGUAGES: MENU_LANGUAGES,
  HomeCaptureSession: HomeCaptureSession,
  MAX_IMAGES: MAX_IMAGES,
};
