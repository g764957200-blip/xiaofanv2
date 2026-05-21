// @ts-nocheck
var RECOGNIZED_MENU_KEY = 'recognizedMenu';

var LANGUAGE_LABELS = {
  en: '英语',
  ja: '日语',
  ko: '韩语',
  th: '泰语',
  fr: '法语',
  de: '德语',
  es: '西班牙语',
  it: '意大利语',
  vi: '越南语',
  zh: '中文',
};

function loadMenu() {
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

function saveMenu(menu) {
  wx.setStorageSync(RECOGNIZED_MENU_KEY, menu);
}

function rebuildCategories(items) {
  var categoryMap = {};
  var categories = [];
  (items || []).forEach(function (item) {
    var catName = item.category || '其他';
    if (!categoryMap[catName]) {
      categoryMap[catName] = {
        id: 'cat-' + categories.length,
        name: catName,
        items: [],
      };
      categories.push(categoryMap[catName]);
    }
    categoryMap[catName].items.push(item);
  });
  return categories;
}

function findItem(menu, itemId) {
  for (var i = 0; i < (menu.items || []).length; i++) {
    if (menu.items[i].id === itemId) {
      return menu.items[i];
    }
  }
  return null;
}

function toggleFavorite(menu, itemId) {
  var item = findItem(menu, itemId);
  if (!item) {
    return menu;
  }
  item.favorite = !item.favorite;
  menu.categories = rebuildCategories(menu.items);
  return menu;
}

function updateItem(menu, itemId, patch) {
  var item = findItem(menu, itemId);
  if (!item) {
    return menu;
  }
  if (patch.primaryLabel != null) {
    item.primaryLabel = String(patch.primaryLabel);
    if (item.displayMode === 'single') {
      item.nameZh = item.primaryLabel;
      item.nameOriginal = item.primaryLabel;
    } else {
      item.nameOriginal = item.primaryLabel;
    }
  }
  if (patch.secondaryLabel != null && item.displayMode === 'bilingual') {
    item.secondaryLabel = String(patch.secondaryLabel);
    item.nameZh = item.secondaryLabel;
  }
  if (patch.price != null) {
    item.price = String(patch.price);
    item.priceEdited = true;
  }
  menu.categories = rebuildCategories(menu.items);
  return menu;
}

function addManualItem(menu, draft) {
  var idx = (menu.items || []).length;
  var isZh = menu.languageHint === 'zh';
  var primary = draft.primaryLabel || '新菜品';
  var secondary = draft.secondaryLabel || primary;
  var item = {
    id: 'item-manual-' + Date.now(),
    nameOriginal: isZh ? primary : primary,
    nameZh: isZh ? primary : secondary,
    price: draft.price != null ? String(draft.price) : '',
    category: draft.category || '其他',
    displayMode: isZh ? 'single' : 'bilingual',
    primaryLabel: primary,
    secondaryLabel: isZh ? null : secondary,
    favorite: false,
    manual: true,
    priceEdited: true,
  };
  menu.items = menu.items || [];
  menu.items.push(item);
  menu.categories = rebuildCategories(menu.items);
  return menu;
}

module.exports = {
  RECOGNIZED_MENU_KEY: RECOGNIZED_MENU_KEY,
  LANGUAGE_LABELS: LANGUAGE_LABELS,
  loadMenu: loadMenu,
  saveMenu: saveMenu,
  rebuildCategories: rebuildCategories,
  findItem: findItem,
  toggleFavorite: toggleFavorite,
  updateItem: updateItem,
  addManualItem: addManualItem,
};
