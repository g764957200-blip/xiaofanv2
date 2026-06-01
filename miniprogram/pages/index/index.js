// @ts-nocheck
var COST_WARN_YUAN = 0.03;
var COST_BLOCK_YUAN = 0.05;
var CACHE_TTL_MS = 12 * 60 * 60 * 1000;
var RECOGNITION_CACHE_KEY = 'recognitionResultCache';

function estimateRecognitionCostYuan(imageCount) {
  var n = Math.max(0, Number(imageCount) || 0);
  return Math.round((0.015 + n * 0.012) * 1000) / 1000;
}

function getCostGate(imageCount) {
  var estimatedYuan = estimateRecognitionCostYuan(imageCount);
  if (estimatedYuan > COST_BLOCK_YUAN) {
    return {
      level: 'block',
      estimatedYuan: estimatedYuan,
      message:
        '预计识别费用约 ¥' +
        estimatedYuan.toFixed(2) +
        '，已超过 ¥' +
        COST_BLOCK_YUAN.toFixed(2) +
        ' 上限',
      suggestion: '请删除部分菜单照片后再试（不会自动删图）',
    };
  }
  if (estimatedYuan > COST_WARN_YUAN) {
    return {
      level: 'warn',
      estimatedYuan: estimatedYuan,
      message:
        '预计识别费用约 ¥' +
        estimatedYuan.toFixed(2) +
        '，已超过 ¥' +
        COST_WARN_YUAN.toFixed(2) +
        ' 提示线',
      suggestion: '可继续识别，或自行减少图片张数以降低费用',
    };
  }
  return { level: 'ok', estimatedYuan: estimatedYuan };
}

function buildCacheKey(imagePaths, languageHint) {
  return (languageHint || '') + '::' + (imagePaths || []).join('|');
}

function isCacheFresh(entry, nowMs) {
  if (!entry || !entry.savedAt || !entry.menu) {
    return false;
  }
  var now = nowMs != null ? nowMs : Date.now();
  return now - entry.savedAt < CACHE_TTL_MS;
}

function shouldAutoRetry(message) {
  var msg = message || '';
  return /timeout|network|ECONN|不稳定|重试/i.test(msg);
}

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
var RECOGNIZED_MENU_KEY = 'recognizedMenu';

/** 识别逻辑内联于此文件，避免 DevTools 无法加载 services/*.js 模块 */
function getCloudSettings() {
  try {
    var app = getApp();
    if (app && app.globalData) {
      return app.globalData;
    }
  } catch (e) {
    /* ignore */
  }
  return { useStubRecognition: true, envId: '' };
}

function readUseStubRecognition() {
  return !!getCloudSettings().useStubRecognition;
}

function ensureCloudReady() {
  var settings = getCloudSettings();
  if (!wx.cloud) {
    throw new Error('当前环境不支持云开发');
  }
  var options = { traceUser: true };
  if (settings.envId) {
    options.env = settings.envId;
  }
  wx.cloud.init(options);
}

/** 与 lib/menu-category.js 保持同步（内联，避免 DevTools require 失败） */
var CAT_DEFAULT_ZH = '其他';
var CAT_DEFAULT_EN = 'Other';
var CAT_NOISE_KEYS = {
  '': true,
  '-': true,
  na: true,
  'n/a': true,
  none: true,
  null: true,
  undefined: true,
  unknown: true,
  misc: true,
  general: true,
  other: true,
  uncategorized: true,
  无: true,
  未分类: true,
};
var CAT_ALIASES = {
  appetizer: { zh: '凉菜', en: 'Appetizers' },
  appetizers: { zh: '凉菜', en: 'Appetizers' },
  main: { zh: '热菜', en: 'Mains' },
  mains: { zh: '热菜', en: 'Mains' },
  'main course': { zh: '热菜', en: 'Mains' },
  热菜: { zh: '热菜', en: 'Mains' },
  凉菜: { zh: '凉菜', en: 'Appetizers' },
  soup: { zh: '汤羹', en: 'Soups' },
  汤: { zh: '汤羹', en: 'Soups' },
  drink: { zh: '饮品', en: 'Drinks' },
  drinks: { zh: '饮品', en: 'Drinks' },
  dessert: { zh: '甜点', en: 'Desserts' },
  主食: { zh: '主食', en: 'Mains' },
  饮品: { zh: '饮品', en: 'Drinks' },
  推荐: { zh: '推荐', en: 'Specials' },
  other: { zh: CAT_DEFAULT_ZH, en: CAT_DEFAULT_EN },
};
var CAT_SORT_ZH = ['推荐', '热菜', '凉菜', '主食', '汤羹', '小吃', '饮品', '甜点', '套餐', CAT_DEFAULT_ZH];
var CAT_SORT_EN = ['Specials', 'Appetizers', 'Mains', 'Sides', 'Soups', 'Desserts', 'Drinks', 'Combo', CAT_DEFAULT_EN];

function catCollapse(text) {
  return String(text).replace(/\s+/g, ' ').trim();
}

function catDefault(languageHint) {
  return languageHint === 'zh' ? CAT_DEFAULT_ZH : CAT_DEFAULT_EN;
}

function catNormalizeName(raw, languageHint) {
  var trimmed = catCollapse(raw == null ? '' : raw);
  if (!trimmed) {
    return catDefault(languageHint);
  }
  var key = trimmed.toLowerCase();
  if (CAT_NOISE_KEYS[key]) {
    return catDefault(languageHint);
  }
  if (Object.prototype.hasOwnProperty.call(CAT_ALIASES, key)) {
    return languageHint === 'zh' ? CAT_ALIASES[key].zh : CAT_ALIASES[key].en;
  }
  if (trimmed.length > 40) {
    return catDefault(languageHint);
  }
  return trimmed;
}

function catSortNames(names, languageHint) {
  var order = languageHint === 'zh' ? CAT_SORT_ZH : CAT_SORT_EN;
  var rank = {};
  var i;
  for (i = 0; i < order.length; i++) {
    rank[order[i]] = i;
  }
  return names.slice().sort(function (a, b) {
    var ra = Object.prototype.hasOwnProperty.call(rank, a) ? rank[a] : 999;
    var rb = Object.prototype.hasOwnProperty.call(rank, b) ? rank[b] : 999;
    if (ra !== rb) {
      return ra - rb;
    }
    return a < b ? -1 : a > b ? 1 : 0;
  });
}

function catStabilizeMenu(menu, languageHint) {
  var src = menu || {};
  var items = Array.isArray(src.items) ? src.items : [];
  var normalized = items.map(function (item) {
    var next = Object.assign({}, item);
    next.category = catNormalizeName(item && item.category, languageHint);
    return next;
  });
  return {
    restaurantName:
      typeof src.restaurantName === 'string' ? src.restaurantName.trim() : '',
    items: normalized,
  };
}

function normalizeMenuRaw(raw, languageHint) {
  var stabilized = catStabilizeMenu(raw, languageHint);
  var isZh = languageHint === 'zh';
  var items = stabilized.items.map(function (item, idx) {
    var nameOriginal = item.nameOriginal || '';
    var nameZh = item.nameZh || nameOriginal;
    return {
      id: 'item-' + idx,
      nameOriginal: nameOriginal,
      nameZh: nameZh,
      price: item.price != null ? String(item.price) : '',
      category: item.category,
      displayMode: isZh ? 'single' : 'bilingual',
      primaryLabel: isZh ? nameZh || nameOriginal : nameOriginal,
      secondaryLabel: isZh
        ? null
        : nameZh && nameZh !== nameOriginal
          ? nameZh
          : nameZh,
      favorite: false,
      manual: !!item.manual,
      priceEdited: !!item.priceEdited,
    };
  });
  var categoryMap = {};
  var categories = [];
  items.forEach(function (item) {
    if (!categoryMap[item.category]) {
      categoryMap[item.category] = {
        id: 'cat-' + categories.length,
        name: item.category,
        items: [],
      };
      categories.push(categoryMap[item.category]);
    }
    categoryMap[item.category].items.push(item);
  });
  var sortedNames = catSortNames(
    categories.map(function (c) {
      return c.name;
    }),
    languageHint
  );
  var orderMap = {};
  var si;
  for (si = 0; si < sortedNames.length; si++) {
    orderMap[sortedNames[si]] = si;
  }
  categories.sort(function (a, b) {
    var oa = Object.prototype.hasOwnProperty.call(orderMap, a.name) ? orderMap[a.name] : 999;
    var ob = Object.prototype.hasOwnProperty.call(orderMap, b.name) ? orderMap[b.name] : 999;
    return oa - ob;
  });
  return {
    languageHint: languageHint,
    restaurantName: stabilized.restaurantName,
    categories: categories,
    items: items,
  };
}

function buildStubMenu(imagePaths, languageHint) {
  var items = [];
  imagePaths.forEach(function (path, pi) {
    var suffix = String(pi);
    if (languageHint === 'zh') {
      items.push({
        nameOriginal: '示例菜' + suffix,
        nameZh: '示例菜' + suffix,
        price: '38',
        category: pi === 0 ? '热菜' : '',
      });
    } else {
      items.push({
        nameOriginal: 'Sample dish ' + suffix,
        nameZh: '示例菜' + suffix,
        price: String(10 + pi),
        category: pi === 0 ? 'Main' : '',
      });
    }
  });
  return normalizeMenuRaw(
    {
      restaurantName: languageHint === 'zh' ? '演示餐厅' : 'Demo Bistro',
      items: items,
    },
    languageHint
  );
}

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise(function (_resolve, reject) {
      setTimeout(function () {
        reject(new Error(label + ' timeout'));
      }, ms);
    }),
  ]);
}

function compressImageIfNeeded(localPath) {
  return new Promise(function (resolve) {
    wx.compressImage({
      src: localPath,
      quality: 80,
      success: function (res) {
        resolve(res.tempFilePath || localPath);
      },
      fail: function () {
        resolve(localPath);
      },
    });
  });
}

function uploadMenuImages(imagePaths) {
  var stamp = Date.now();
  return Promise.all(
    imagePaths.map(function (localPath, index) {
      return compressImageIfNeeded(localPath).then(function (compressed) {
        return withTimeout(
          wx.cloud.uploadFile({
            cloudPath: 'menu-uploads/' + stamp + '_' + index + '.jpg',
            filePath: compressed,
          }),
          90000,
          '上传菜单图片'
        );
      });
    })
  ).then(function (results) {
    return results.map(function (res) {
      return res.fileID;
    });
  });
}

function mapRecognitionError(err) {
  var msg = err && err.message ? String(err.message) : '未知错误';
  if (/timeout|network|ECONN/i.test(msg)) {
    return {
      message: '识别失败：网络不稳定，请稍后重试',
      suggestion: '请检查网络后重新拍摄菜单，或稍少几张图片再试',
    };
  }
  return {
    message: '识别失败：' + msg,
    suggestion: '请确保菜单清晰、光线充足后重新拍摄',
  };
}

function loadRecognitionCache(cacheKey) {
  try {
    var raw = wx.getStorageSync(RECOGNITION_CACHE_KEY);
    if (!raw || typeof raw !== 'object' || raw.key !== cacheKey) {
      return null;
    }
    if (!isCacheFresh(raw)) {
      return null;
    }
    return raw.menu;
  } catch (e) {
    return null;
  }
}

function saveRecognitionCache(cacheKey, menu) {
  wx.setStorageSync(RECOGNITION_CACHE_KEY, {
    key: cacheKey,
    savedAt: Date.now(),
    menu: menu,
  });
}

function runRecognitionOnce(imagePaths, languageHint) {
  if (readUseStubRecognition()) {
    return Promise.resolve({
      ok: true,
      menu: buildStubMenu(imagePaths, languageHint),
    });
  }
  if (!wx.cloud) {
    return Promise.resolve({
      ok: false,
      message: '识别服务未配置',
      suggestion: '请开通云开发并部署 recognizeMenu 云函数',
    });
  }
  try {
    ensureCloudReady();
  } catch (e) {
    return Promise.resolve({
      ok: false,
      message: '识别服务未配置',
      suggestion: String(e.message || e),
    });
  }
  return uploadMenuImages(imagePaths)
    .then(function (fileIds) {
      return withTimeout(
        wx.cloud.callFunction({
          name: 'recognizeMenu',
          data: { fileIds: fileIds, languageHint: languageHint },
          config: { timeout: 120000 },
        }),
        120000,
        '云端识别'
      );
    })
    .then(function (res) {
      var result = res && res.result;
      if (!result || !result.ok) {
        throw new Error(
          (result && (result.error || result.message)) || '识别失败，请稍后重试'
        );
      }
      return normalizeMenuRaw(result.data, languageHint);
    })
    .then(function (menu) {
      return { ok: true, menu: menu };
    })
    .catch(function (err) {
      var mapped = mapRecognitionError(err);
      return {
        ok: false,
        message: mapped.message,
        suggestion: mapped.suggestion,
      };
    });
}

function runRecognitionWithRetry(imagePaths, languageHint) {
  var cacheKey = buildCacheKey(imagePaths, languageHint);
  var cached = loadRecognitionCache(cacheKey);
  if (cached) {
    return Promise.resolve({ ok: true, menu: cached, fromCache: true });
  }

  var attempt = function () {
    return runRecognitionOnce(imagePaths, languageHint);
  };

  return attempt().then(function (result) {
    if (result.ok) {
      saveRecognitionCache(cacheKey, result.menu);
      return result;
    }
    if (!shouldAutoRetry(result.message)) {
      return result;
    }
    return attempt().then(function (retryResult) {
      if (retryResult.ok) {
        saveRecognitionCache(cacheKey, retryResult.menu);
        retryResult.retried = true;
      } else {
        retryResult.message =
          (retryResult.message || '识别失败') + '（已自动重试 1 次）';
      }
      return retryResult;
    });
  });
}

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
    privacyConsent: !!json.privacyConsent,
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
    privacyConsent: false,
    readiness: { status: 'missing_language', blockers: ['选择菜单语言'] },
    readinessTitle: '还差一步',
    canStart: false,
    imageCount: 0,
    imageRows: [],
    atImageLimit: false,
    addPhotoLabel: '+ 拍照 / 相册',
  },

  onLoad: function () {
    try {
      this._session = loadSession();
      this.setData(syncPage(this._session));
    } catch (e) {
      console.error('index onLoad failed:', e);
      this._session = new HomeCaptureSession();
      this.setData(syncPage(this._session));
    }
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
    var gate = getCostGate(json.images.length);

    if (gate.level === 'block') {
      wx.showModal({
        title: '识别费用超限',
        content: gate.message + '\n' + gate.suggestion,
        showCancel: false,
        confirmText: '知道了',
      });
      return;
    }

    function startRecognize() {
      var useStub = readUseStubRecognition();
      wx.showLoading({
        title: useStub ? '演示识别中...' : '上传并识别中...',
        mask: true,
      });
      runRecognitionWithRetry(json.images, json.languageId)
        .then(function (result) {
          wx.hideLoading();
          if (!result.ok) {
            wx.showModal({
              title: '识别未成功',
              content:
                (result.message || '请稍后重试') + '\n' + (result.suggestion || ''),
              showCancel: false,
              confirmText: '知道了',
            });
            return;
          }
          wx.setStorageSync(RECOGNIZED_MENU_KEY, result.menu);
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
    }

    if (gate.level === 'warn') {
      wx.showModal({
        title: '识别费用提示',
        content: gate.message + '\n' + gate.suggestion,
        confirmText: '继续识别',
        cancelText: '先去删图',
        success: function (res) {
          if (res.confirm) {
            startRecognize();
          }
        },
      });
      return;
    }

    startRecognize();
  },
});
