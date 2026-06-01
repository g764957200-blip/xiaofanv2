// @ts-nocheck
/** 逻辑内联于此文件，避免 DevTools 无法加载同目录 require 模块导致白屏 */

var RECOGNIZED_MENU_KEY = 'recognizedMenu';
var PREF_STORAGE_KEY = 'diningPreferences';
var RECOMMEND_SELECTION_KEY = 'recommendSelection';
var ORDER_CARD_SETTINGS_KEY = 'orderCardSettings';

var PEOPLE_MIN = 1;
var PEOPLE_MAX = 12;
var PEOPLE_PRESETS = [1, 2, 3, 4, 6, 8];
var ALLERGY_TAGS = [
  '花生',
  '海鲜',
  '乳制品',
  '麸质',
  '不吃辣',
  '不吃牛',
  '不吃猪',
  '酒精',
];
var TASTE_TAGS = [
  '清淡',
  '偏辣',
  '酸甜',
  '咸香',
  '不吃内脏',
  '少油',
  '爱碳水',
  '趁热',
];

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

function ensureMenuItemIds(menu) {
  if (!menu || !Array.isArray(menu.items)) {
    return menu;
  }
  menu.items.forEach(function (item, idx) {
    if (!item.id) {
      item.id = 'item-' + idx;
    }
  });
  return menu;
}

function loadMenu() {
  try {
    var raw = wx.getStorageSync(RECOGNIZED_MENU_KEY);
    if (raw && typeof raw === 'object' && Array.isArray(raw.items)) {
      return ensureMenuItemIds(raw);
    }
  } catch (e) {
    /* ignore */
  }
  return null;
}

function autoPickRecommendIds(menu, prefs) {
  var ranked = rankMenuItems(menu, prefs).ranked;
  var count = prefs && prefs.dishCount ? prefs.dishCount : 4;
  var ids = [];
  var i;
  for (i = 0; i < ranked.length && ids.length < count; i++) {
    if (!ranked[i].allergyHit) {
      ids.push(ranked[i].item.id);
    }
  }
  for (i = 0; i < ranked.length && ids.length < count; i++) {
    if (ranked[i].allergyHit) {
      ids.push(ranked[i].item.id);
    }
  }
  return ids;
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

function syncView(menu, options) {
  options = options || {};
  if (!menu) {
    return {
      hasMenu: false,
      showPreferences: false,
      showRecommend: false,
      showOrder: false,
      restaurantName: '',
      languageLabel: '',
      categories: [],
      itemCount: 0,
      favoriteCount: 0,
      filterMode: 'all',
      categoryChips: [],
      showCategoryChips: false,
      filterAllActive: true,
      filterFavoritesActive: false,
      filterCategoryActive: false,
      emptyFilter: false,
    };
  }

  var filterMode = options.filterMode || 'all';
  var categoryId = options.categoryId || null;
  var items = menu.items || [];

  var filtered = items.filter(function (item) {
    if (filterMode === 'favorites') {
      return !!item.favorite;
    }
    if (filterMode === 'category' && categoryId) {
      var catName = null;
      var ci;
      for (ci = 0; ci < (menu.categories || []).length; ci++) {
        if (menu.categories[ci].id === categoryId) {
          catName = menu.categories[ci].name;
          break;
        }
      }
      return catName ? item.category === catName : true;
    }
    return true;
  });

  var categoryChips = (menu.categories || []).map(function (cat) {
    return {
      id: cat.id,
      name: cat.name,
      active: categoryId === cat.id,
    };
  });

  var grouped = {};
  var displayCategories = [];
  filtered.forEach(function (item) {
    var catName = item.category || '其他';
    if (!grouped[catName]) {
      grouped[catName] = {
        id: 'view-' + catName,
        name: catName,
        items: [],
      };
      displayCategories.push(grouped[catName]);
    }
    grouped[catName].items.push({
      id: item.id,
      primaryLabel: item.primaryLabel,
      secondaryLabel: item.secondaryLabel,
      price: item.price,
      displayMode: item.displayMode,
      showSecondary: item.displayMode === 'bilingual' && !!item.secondaryLabel,
      favorite: !!item.favorite,
      favoriteOn: !!item.favorite,
      favoriteIcon: item.favorite ? '♥' : '♡',
      priceEdited: !!item.priceEdited,
      manual: !!item.manual,
    });
  });

  var favoriteCount = items.filter(function (i) {
    return i.favorite;
  }).length;

  return {
    hasMenu: true,
    showPreferences: false,
    showRecommend: false,
    showOrder: false,
    restaurantName: menu.restaurantName || '未命名餐厅',
    languageLabel: LANGUAGE_LABELS[menu.languageHint] || menu.languageHint,
    categories: displayCategories,
    itemCount: items.length,
    favoriteCount: favoriteCount,
    filterMode: filterMode,
    filterAllActive: filterMode === 'all',
    filterFavoritesActive: filterMode === 'favorites',
    filterCategoryActive: filterMode === 'category',
    categoryChips: categoryChips,
    showCategoryChips: filterMode === 'category',
    emptyFilter: filtered.length === 0,
    showPreferences: false,
    showRecommend: false,
    showOrder: false,
  };
}

/** 推荐引擎（与 lib/recommendation-engine.js 同步） */
/**
 * Score and rank menu items for recommendation view.
 * Rules (PRD): favorite +5, liked taste +2, disliked taste -3;
 * allergen-risk items sink to bottom but stay visible.
 */

var SCORE_FAVORITE = 5;
var SCORE_TASTE_LIKE = 2;
var SCORE_TASTE_DISLIKE = -3;

/** @type {Record<string, string[]>} */
var ALLERGY_PATTERNS = {
  花生: ['花生', 'peanut'],
  海鲜: ['海鲜', '虾', '蟹', '鱼', '贝', '蛤', '螺', '生蚝', '龙虾', '三文鱼', '金枪鱼', 'seafood', 'shrimp', 'crab'],
  乳制品: ['乳', '奶', '芝士', '奶酪', '黄油', '奶油', '酸奶', 'cheese', 'milk', 'cream', 'butter'],
  麸质: ['麸', '面筋', '面包', '意面', '面条', 'wheat', 'gluten', 'bread', 'pasta'],
  不吃辣: ['辣', '椒', '麻辣', '香辣', 'chili', 'spicy', 'curry'],
  不吃牛: ['牛', 'beef', 'steak', '牛腩'],
  不吃猪: ['猪', 'pork', '培根', '火腿'],
  酒精: ['酒', 'wine', 'beer', 'cocktail', 'whisky', 'vodka', '啤酒', '葡萄酒'],
};

/** @type {Record<string, string[]>} */
var TASTE_LIKE_PATTERNS = {
  清淡: ['清', '蒸', '煮', '沙拉', '汤', 'light', 'steam', 'salad', 'soup'],
  偏辣: ['辣', '椒', '麻辣', '香辣', '宫保', '辣子', '水煮', 'spicy', 'chili', 'kung pao'],
  酸甜: ['酸', '甜', '糖醋', 'sour', 'sweet'],
  咸香: ['咸', '香', '烤', '煎', 'roast', 'grill'],
  不吃内脏: ['内脏', '肝', '腰', '肠', 'offal', 'liver'],
  少油: ['蒸', '煮', '沙拉', 'steamed', 'boiled'],
  爱碳水: ['饭', '面', '粉', '饺', '包', 'rice', 'noodle', 'bread', 'pasta'],
  趁热: ['热', '烫', '暖', 'hot'],
};

/**
 * @param {{ nameOriginal?: string, nameZh?: string, category?: string, primaryLabel?: string, secondaryLabel?: string }} item
 */
function itemSearchText(item) {
  return [
    item.nameOriginal,
    item.nameZh,
    item.category,
    item.primaryLabel,
    item.secondaryLabel,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

/**
 * @param {string} text
 * @param {string[]} patterns
 */
function textMatchesAny(text, patterns) {
  var i;
  for (i = 0; i < patterns.length; i++) {
    if (text.indexOf(String(patterns[i]).toLowerCase()) >= 0) {
      return true;
    }
  }
  return false;
}

/**
 * @param {{ allergies?: string[], customAllergies?: string[] }} prefs
 */
function collectAllergyTags(prefs) {
  var tags = (prefs.allergies || []).concat(prefs.customAllergies || []);
  var out = [];
  var seen = {};
  tags.forEach(function (tag) {
    var t = String(tag || '').trim();
    if (!t || seen[t]) {
      return;
    }
    seen[t] = true;
    out.push(t);
  });
  return out;
}

/**
 * @param {{ item: object, allergyHit: boolean, allergyKeyword: string }} entry
 * @param {{ item: object, allergyHit: boolean, allergyKeyword: string }} other
 */
function compareRank(a, b) {
  if (a.allergyHit !== b.allergyHit) {
    return a.allergyHit ? 1 : -1;
  }
  if (b.score !== a.score) {
    return b.score - a.score;
  }
  var aLabel = a.item.primaryLabel || a.item.nameOriginal || '';
  var bLabel = b.item.primaryLabel || b.item.nameOriginal || '';
  return aLabel < bLabel ? -1 : aLabel > bLabel ? 1 : 0;
}

/**
 * @param {object} item
 * @param {string[]} allergyTags
 */
function detectAllergyHit(item, allergyTags) {
  var text = itemSearchText(item);
  var i;
  for (i = 0; i < allergyTags.length; i++) {
    var tag = allergyTags[i];
    var patterns = ALLERGY_PATTERNS[tag];
    if (!patterns) {
      patterns = [tag];
    }
    if (textMatchesAny(text, patterns)) {
      return { allergyHit: true, allergyKeyword: tag };
    }
  }
  return { allergyHit: false, allergyKeyword: '' };
}

/**
 * @param {string} label
 */
function isDislikeLabel(label) {
  return /不吃|不要|忌|避免|过敏/.test(label);
}

/**
 * @param {string} label
 */
function dislikePatterns(label) {
  var stripped = label.replace(/不吃|不要|忌|避免|过敏/g, '').trim();
  return stripped ? [stripped, label] : [label];
}

/**
 * @param {object} item
 * @param {{ tastes?: string[], customTastes?: string[] }} prefs
 */
function scoreTaste(item, prefs) {
  var text = itemSearchText(item);
  var scoreDelta = 0;
  /** @type {string[]} */
  var reasons = [];

  (prefs.tastes || []).forEach(function (taste) {
    var patterns = TASTE_LIKE_PATTERNS[taste];
    if (!patterns) {
      patterns = [taste];
    }
    if (textMatchesAny(text, patterns)) {
      scoreDelta += SCORE_TASTE_LIKE;
      reasons.push(taste + '+' + SCORE_TASTE_LIKE);
    }
  });

  (prefs.customTastes || []).forEach(function (taste) {
    var label = String(taste || '').trim();
    if (!label) {
      return;
    }
    if (isDislikeLabel(label)) {
      if (textMatchesAny(text, dislikePatterns(label))) {
        scoreDelta += SCORE_TASTE_DISLIKE;
        reasons.push(label + ' ' + SCORE_TASTE_DISLIKE);
      }
      return;
    }
    if (text.indexOf(label.toLowerCase()) >= 0) {
      scoreDelta += SCORE_TASTE_LIKE;
      reasons.push(label + '+' + SCORE_TASTE_LIKE);
    }
  });

  return { scoreDelta: scoreDelta, reasons: reasons };
}

/**
 * @param {object} item
 * @param {{ allergies?: string[], customAllergies?: string[], tastes?: string[], customTastes?: string[] }} prefs
 */
function scoreMenuItem(item, prefs) {
  var score = 0;
  /** @type {string[]} */
  var reasons = [];

  if (item.favorite) {
    score += SCORE_FAVORITE;
    reasons.push('收藏+' + SCORE_FAVORITE);
  }

  var taste = scoreTaste(item, prefs);
  score += taste.scoreDelta;
  reasons = reasons.concat(taste.reasons);

  var allergyTags = collectAllergyTags(prefs);
  var allergy = detectAllergyHit(item, allergyTags);

  return {
    item: item,
    score: score,
    reasons: reasons,
    allergyHit: allergy.allergyHit,
    allergyKeyword: allergy.allergyKeyword,
  };
}

/**
 * @param {{ items?: object[] }} menu
 * @param {object} prefs
 * @returns {{ ranked: object[], safeCount: number, allergyCount: number }}
 */
function rankMenuItems(menu, prefs) {
  var items = menu && Array.isArray(menu.items) ? menu.items : [];
  var ranked = items.map(function (item) {
    return scoreMenuItem(item, prefs);
  });
  ranked.sort(compareRank);

  var safeCount = 0;
  var allergyCount = 0;
  ranked.forEach(function (entry) {
    if (entry.allergyHit) {
      allergyCount += 1;
    } else {
      safeCount += 1;
    }
  });

  return { ranked: ranked, safeCount: safeCount, allergyCount: allergyCount };
}

/**
 * @param {object[]} ranked
 * @param {string[]} selectedIds
 */
function buildRecommendCards(ranked, selectedIds) {
  var selectedMap = {};
  var i;
  for (i = 0; i < (selectedIds || []).length; i++) {
    selectedMap[selectedIds[i]] = true;
  }

  return ranked.map(function (entry, index) {
    var item = entry.item;
    var selected = !!selectedMap[item.id];
    return {
      id: item.id,
      rank: index + 1,
      primaryLabel: item.primaryLabel || item.nameOriginal || '',
      secondaryLabel: item.secondaryLabel || '',
      showSecondary: item.displayMode === 'bilingual' && !!item.secondaryLabel,
      price: item.price || '',
      score: entry.score,
      scoreText: '推荐分 ' + entry.score,
      reasonsText: entry.reasons.length ? entry.reasons.join(' · ') : '基础分 0',
      allergyHit: entry.allergyHit,
      allergyWarning: entry.allergyHit
        ? '忌口风险：' + (entry.allergyKeyword || '可能含忌口成分')
        : '',
      selected: selected,
      selectedOn: selected,
      favoriteOn: !!item.favorite,
    };
  });
}


/** 点餐卡模板（与 lib/order-card-template.js 同步） */
/**
 * Multi-language order card templates (polite / minimal) with toggles.
 */

var ORDER_LANGUAGES = [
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

/** @type {Record<string, { polite: object, minimal: object }>} */
var PHRASES = {
  en: {
    polite: {
      header: 'Hello! We would like to order for {{people}} people:',
      total: 'Total (approx.): ¥{{total}}',
      allergy: 'Please note — please avoid: {{list}}',
      thanks: 'Thank you!',
    },
    minimal: {
      header: 'Table for {{people}}',
      total: 'Total ~¥{{total}}',
      allergy: 'Avoid: {{list}}',
      thanks: '',
    },
  },
  zh: {
    polite: {
      header: '你好，我们 {{people}} 位，想点以下菜品：',
      total: '合计约 ¥{{total}}',
      allergy: '忌口说明：{{list}}',
      thanks: '谢谢！',
    },
    minimal: {
      header: '{{people}} 位点单',
      total: '合计 ¥{{total}}',
      allergy: '忌口：{{list}}',
      thanks: '',
    },
  },
  ja: {
    polite: {
      header: 'こんにちは。{{people}}名で以下をお願いします：',
      total: '合計（目安）¥{{total}}',
      allergy: 'アレルギー・避けたい食材：{{list}}',
      thanks: 'よろしくお願いします。',
    },
    minimal: {
      header: '{{people}}名',
      total: '合計 ¥{{total}}',
      allergy: '注意：{{list}}',
      thanks: '',
    },
  },
  ko: {
    polite: {
      header: '안녕하세요. {{people}}명입니다. 다음 메뉴로 주문하고 싶습니다:',
      total: '합계(약) ¥{{total}}',
      allergy: '피해야 할 음식: {{list}}',
      thanks: '감사합니다.',
    },
    minimal: {
      header: '{{people}}명',
      total: '합계 ¥{{total}}',
      allergy: '주의: {{list}}',
      thanks: '',
    },
  },
  th: {
    polite: {
      header: 'สวัสดีครับ/ค่ะ ขอสั่งอาหาร {{people}} ท่าน:',
      total: 'รวมประมาณ ¥{{total}}',
      allergy: 'หลีกเลี่ยง: {{list}}',
      thanks: 'ขอบคุณครับ/ค่ะ',
    },
    minimal: {
      header: '{{people}} ท่าน',
      total: 'รวม ¥{{total}}',
      allergy: 'หลีกเลี่ยง: {{list}}',
      thanks: '',
    },
  },
  fr: {
    polite: {
      header: 'Bonjour, nous sommes {{people}} personnes. Nous aimerions commander :',
      total: 'Total (env.) : ¥{{total}}',
      allergy: 'À éviter : {{list}}',
      thanks: 'Merci !',
    },
    minimal: {
      header: 'Table pour {{people}}',
      total: 'Total ¥{{total}}',
      allergy: 'Éviter : {{list}}',
      thanks: '',
    },
  },
  de: {
    polite: {
      header: 'Guten Tag, wir sind zu {{people}} Personen. Wir möchten bestellen:',
      total: 'Summe (ca.): ¥{{total}}',
      allergy: 'Bitte vermeiden: {{list}}',
      thanks: 'Danke!',
    },
    minimal: {
      header: '{{people}} Personen',
      total: 'Summe ¥{{total}}',
      allergy: 'Vermeiden: {{list}}',
      thanks: '',
    },
  },
  es: {
    polite: {
      header: 'Hola, somos {{people}} personas. Queremos pedir:',
      total: 'Total (aprox.): ¥{{total}}',
      allergy: 'Evitar: {{list}}',
      thanks: '¡Gracias!',
    },
    minimal: {
      header: 'Mesa para {{people}}',
      total: 'Total ¥{{total}}',
      allergy: 'Evitar: {{list}}',
      thanks: '',
    },
  },
  it: {
    polite: {
      header: 'Buongiorno, siamo in {{people}}. Vorremmo ordinare:',
      total: 'Totale (circa): ¥{{total}}',
      allergy: 'Da evitare: {{list}}',
      thanks: 'Grazie!',
    },
    minimal: {
      header: '{{people}} persone',
      total: 'Totale ¥{{total}}',
      allergy: 'Evitare: {{list}}',
      thanks: '',
    },
  },
  vi: {
    polite: {
      header: 'Xin chào, chúng tôi {{people}} người. Muốn gọi món:',
      total: 'Tổng (khoảng): ¥{{total}}',
      allergy: 'Tránh: {{list}}',
      thanks: 'Cảm ơn!',
    },
    minimal: {
      header: '{{people}} người',
      total: 'Tổng ¥{{total}}',
      allergy: 'Tránh: {{list}}',
      thanks: '',
    },
  },
};

var DEFAULT_ORDER_CARD_SETTINGS = {
  orderLanguage: null,
  cardStyle: 'polite',
  showTotal: true,
  showAllergy: true,
};

/** Preset allergy tags (Chinese UI) → waiter-facing wording per order language */
var ALLERGY_TRANSLATIONS = {
  en: {
    花生: 'peanuts',
    海鲜: 'seafood / shellfish',
    乳制品: 'dairy',
    麸质: 'gluten',
    不吃辣: 'no spicy food',
    不吃牛: 'no beef',
    不吃猪: 'no pork',
    酒精: 'no alcohol',
  },
  ja: {
    花生: 'ピーナッツ',
    海鲜: '魚介類・シーフード',
    乳制品: '乳製品',
    麸质: 'グルテン',
    不吃辣: '辛いもの不可',
    不吃牛: '牛肉不可',
    不吃猪: '豚肉不可',
    酒精: 'アルコール不可',
  },
  ko: {
    花生: '땅콩',
    海鲜: '해산물',
    乳制品: '유제품',
    麸质: '글루텐',
    不吃辣: '매운 음식 불가',
    不吃牛: '소고기 불가',
    不吃猪: '돼지고기 불가',
    酒精: '주류 불가',
  },
  th: {
    花生: 'ถั่วลิสง',
    海鲜: 'อาหารทะเล',
    乳制品: 'นมและผลิตภัณฑ์นม',
    麸质: 'กลูเตน',
    不吃辣: 'ไม่เผ็ด',
    不吃牛: 'ไม่เนื้อวัว',
    不吃猪: 'ไม่เนื้อหมู',
    酒精: 'ไม่แอลกอฮอล์',
  },
  fr: {
    花生: 'arachides',
    海鲜: 'fruits de mer',
    乳制品: 'produits laitiers',
    麸质: 'gluten',
    不吃辣: 'pas épicé',
    不吃牛: 'pas de bœuf',
    不吃猪: 'pas de porc',
    酒精: 'pas d alcool',
  },
  de: {
    花生: 'Erdnüsse',
    海鲜: 'Meeresfrüchte',
    乳制品: 'Milchprodukte',
    麸质: 'Gluten',
    不吃辣: 'nicht scharf',
    不吃牛: 'kein Rindfleisch',
    不吃猪: 'kein Schweinefleisch',
    酒精: 'kein Alkohol',
  },
  es: {
    花生: 'cacahuetes',
    海鲜: 'mariscos',
    乳制品: 'lácteos',
    麸质: 'gluten',
    不吃辣: 'sin picante',
    不吃牛: 'sin ternera',
    不吃猪: 'sin cerdo',
    酒精: 'sin alcohol',
  },
  it: {
    花生: 'arachidi',
    海鲜: 'frutti di mare',
    乳制品: 'latticini',
    麸质: 'glutine',
    不吃辣: 'non piccante',
    不吃牛: 'no manzo',
    不吃猪: 'no maiale',
    酒精: 'no alcol',
  },
  vi: {
    花生: 'đậu phộng',
    海鲜: 'hải sản',
    乳制品: 'sữa',
    麸质: 'gluten',
    不吃辣: 'không cay',
    不吃牛: 'không thịt bò',
    不吃猪: 'không thịt heo',
    酒精: 'không rượu',
  },
};

/**
 * @param {string} text
 */
function hasCjk(text) {
  return /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(String(text || ''));
}

/**
 * @param {string} template
 * @param {Record<string, string|number>} vars
 */
function fillTemplate(template, vars) {
  return String(template).replace(/\{\{(\w+)\}\}/g, function (_m, key) {
    return vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : '';
  });
}

/**
 * @param {{ allergies?: string[], customAllergies?: string[] }} prefs
 */
function collectAllergyList(prefs) {
  var list = (prefs.allergies || []).concat(prefs.customAllergies || []);
  var out = [];
  var seen = {};
  list.forEach(function (tag) {
    var t = String(tag || '').trim();
    if (!t || seen[t]) {
      return;
    }
    seen[t] = true;
    out.push(t);
  });
  return out;
}

/**
 * @param {string} tag
 * @param {string} orderLang
 */
function localizeAllergyTag(tag, orderLang) {
  if (orderLang === 'zh') {
    return tag;
  }
  var table = ALLERGY_TRANSLATIONS[orderLang] || ALLERGY_TRANSLATIONS.en;
  if (table[tag]) {
    return table[tag];
  }
  if (hasCjk(tag)) {
    return '';
  }
  return tag;
}

/**
 * @param {object} prefs
 * @param {string} orderLang
 */
function localizeAllergyList(prefs, orderLang) {
  return collectAllergyList(prefs)
    .map(function (tag) {
      return localizeAllergyTag(tag, orderLang);
    })
    .filter(Boolean);
}

/**
 * @param {object[]} items
 */
function sumItemPrices(items) {
  var total = 0;
  var hasAny = false;
  var i;
  for (i = 0; i < items.length; i++) {
    var raw = String(items[i].price || '').replace(/[^\d.]/g, '');
    var n = parseFloat(raw);
    if (!isNaN(n)) {
      total += n;
      hasAny = true;
    }
  }
  if (!hasAny) {
    return null;
  }
  return Math.round(total * 100) / 100;
}

/**
 * @param {object} item
 * @param {string} orderLang
 * @param {string} menuLang
 * @param {'polite'|'minimal'} style
 */
function formatItemLine(item, orderLang, menuLang, style) {
  var local = item.primaryLabel || item.nameOriginal || item.nameZh || '';
  var zh = item.nameZh || item.secondaryLabel || '';
  var original = item.nameOriginal || local;

  if (orderLang === 'zh') {
    return zh || local;
  }

  if (orderLang === menuLang) {
    if (hasCjk(local) && original && !hasCjk(original)) {
      return original;
    }
    return local;
  }

  var line = original || local;
  if (hasCjk(line)) {
    if (local && !hasCjk(local)) {
      line = local;
    } else if (original && !hasCjk(original)) {
      line = original;
    }
  }
  return line;
}

/**
 * @param {{ items?: object[] }} menu
 * @param {object} prefs
 * @param {string[]} selectedIds
 * @param {object[]|null} rankedEntries scored entries with .item
 */
function resolveOrderItems(menu, prefs, selectedIds, rankedEntries) {
  var items = menu && Array.isArray(menu.items) ? menu.items : [];
  var byId = {};
  var i;
  for (i = 0; i < items.length; i++) {
    byId[items[i].id] = items[i];
  }

  if (selectedIds && selectedIds.length) {
    var picked = [];
    for (i = 0; i < selectedIds.length; i++) {
      if (byId[selectedIds[i]]) {
        picked.push(byId[selectedIds[i]]);
      }
    }
    return picked;
  }

  var count = prefs && prefs.dishCount ? prefs.dishCount : 4;
  var out = [];
  if (rankedEntries && rankedEntries.length) {
    rankedEntries.forEach(function (entry) {
      if (!entry.allergyHit && out.length < count) {
        out.push(entry.item);
      }
    });
    rankedEntries.forEach(function (entry) {
      if (entry.allergyHit && out.length < count) {
        out.push(entry.item);
      }
    });
    return out;
  }
  return items.slice(0, count);
}

/**
 * @param {string} lang
 * @param {'polite'|'minimal'} style
 */
function getPhrases(lang, style) {
  var pack = PHRASES[lang] || PHRASES.en;
  return pack[style] || pack.polite;
}

/**
 * @param {object[]} items
 * @param {object} prefs
 * @param {string} orderLang
 * @param {string} menuLang
 * @param {'polite'|'minimal'} style
 * @param {boolean} showTotal
 * @param {boolean} showAllergy
 */
function renderOrderCardText(items, prefs, orderLang, menuLang, style, showTotal, showAllergy) {
  var phrases = getPhrases(orderLang, style);
  var lines = [];
  var people = prefs && prefs.peopleCount ? prefs.peopleCount : 2;

  lines.push(fillTemplate(phrases.header, { people: people }));

  var idx;
  for (idx = 0; idx < items.length; idx++) {
    lines.push(
      idx + 1 + '. ' + formatItemLine(items[idx], orderLang, menuLang, style)
    );
  }

  if (showTotal) {
    var total = sumItemPrices(items);
    if (total !== null) {
      lines.push(fillTemplate(phrases.total, { total: total }));
    }
  }

  if (showAllergy) {
    var allergyList = localizeAllergyList(prefs, orderLang);
    if (allergyList.length) {
      lines.push(
        fillTemplate(phrases.allergy, { list: allergyList.join(', ') })
      );
    }
  }

  if (phrases.thanks) {
    lines.push(phrases.thanks);
  }

  return lines.join('\n');
}

/**
 * @param {{ items?: object[], languageHint?: string, restaurantName?: string }} menu
 * @param {object} prefs
 * @param {string[]} selectedIds
 * @param {object} settings
 * @param {object[]|null} rankedEntries
 */
function buildOrderCardView(menu, prefs, selectedIds, settings, rankedEntries) {
  settings = settings || DEFAULT_ORDER_CARD_SETTINGS;
  var menuLang = (menu && menu.languageHint) || 'en';
  var orderLang = settings.orderLanguage || menuLang;
  var cardStyle = settings.cardStyle === 'minimal' ? 'minimal' : 'polite';
  var showTotal = settings.showTotal !== false;
  var showAllergy = settings.showAllergy !== false;

  var orderItems = resolveOrderItems(menu, prefs, selectedIds, rankedEntries);
  var politeText = renderOrderCardText(
    orderItems,
    prefs,
    orderLang,
    menuLang,
    'polite',
    showTotal,
    showAllergy
  );
  var minimalText = renderOrderCardText(
    orderItems,
    prefs,
    orderLang,
    menuLang,
    'minimal',
    showTotal,
    showAllergy
  );
  var activeText = cardStyle === 'minimal' ? minimalText : politeText;

  var previewLines = orderItems.map(function (item, index) {
    return {
      index: index + 1,
      label: formatItemLine(item, orderLang, menuLang, cardStyle),
      price: item.price ? '¥' + item.price : '',
    };
  });

  var totalAmount = sumItemPrices(orderItems);

  return {
    orderRestaurantName: (menu && menu.restaurantName) || '未命名餐厅',
    orderLanguage: orderLang,
    orderLanguageLabel: LANGUAGE_LABELS[orderLang] || orderLang,
    orderMenuLanguageLabel: LANGUAGE_LABELS[menuLang] || menuLang,
    orderLanguageOptions: ORDER_LANGUAGES.map(function (lang) {
      return {
        id: lang.id,
        label: lang.label,
        active: lang.id === orderLang,
      };
    }),
    orderCardStyle: cardStyle,
    orderPoliteActive: cardStyle === 'polite',
    orderMinimalActive: cardStyle === 'minimal',
    orderShowTotal: showTotal,
    orderShowAllergy: showAllergy,
    orderShowTotalOn: showTotal,
    orderShowAllergyOn: showAllergy,
    orderItemCount: orderItems.length,
    orderPreviewLines: previewLines,
    orderTotalText: totalAmount !== null ? '¥' + totalAmount : '',
    orderHasTotal: totalAmount !== null,
    orderPoliteText: politeText,
    orderMinimalText: minimalText,
    orderCardText: activeText,
    orderSkippedRecommend: !!settings.skippedRecommend,
    orderSourceHint: settings.skippedRecommend
      ? '已跳过推荐，按默认策略选取 ' + orderItems.length + ' 道菜'
      : '来自你的推荐选择 · ' + orderItems.length + ' 道菜',
  };
}


function loadOrderCardSettings(menu) {
  var menuLang = (menu && menu.languageHint) || 'en';
  try {
    var raw = wx.getStorageSync(ORDER_CARD_SETTINGS_KEY);
    if (raw && typeof raw === 'object') {
      return {
        orderLanguage: raw.orderLanguage || menuLang,
        cardStyle: raw.cardStyle === 'minimal' ? 'minimal' : 'polite',
        showTotal: raw.showTotal !== false,
        showAllergy: raw.showAllergy !== false,
      };
    }
  } catch (e) {
    /* ignore */
  }
  return {
    orderLanguage: menuLang,
    cardStyle: 'polite',
    showTotal: true,
    showAllergy: true,
  };
}

function saveOrderCardSettings(settings) {
  try {
    wx.setStorageSync(ORDER_CARD_SETTINGS_KEY, settings);
  } catch (e) {
    console.warn('saveOrderCardSettings failed:', e);
  }
}

function loadRecommendSelection() {
  try {
    var raw = wx.getStorageSync(RECOMMEND_SELECTION_KEY);
    if (Array.isArray(raw)) {
      return raw.filter(function (id) {
        return typeof id === 'string' && id;
      });
    }
  } catch (e) {
    /* ignore */
  }
  return [];
}

function saveRecommendSelection(ids) {
  try {
    wx.setStorageSync(RECOMMEND_SELECTION_KEY, ids);
  } catch (e) {
    console.warn('saveRecommendSelection failed:', e);
  }
}

function buildRecommendSummary(prefs) {
  var allergies = (prefs.allergies || []).concat(prefs.customAllergies || []);
  var tastes = (prefs.tastes || []).concat(prefs.customTastes || []);
  return {
    recommendPeopleCount: prefs.peopleCount,
    recommendDishCount: prefs.dishCount,
    recommendAllergySummary: allergies.length ? allergies.join('、') : '',
    recommendTasteSummary: tastes.length ? tastes.join('、') : '',
  };
}

function buildRecommendView(menu, prefs, selectedIds) {
  var summary = buildRecommendSummary(prefs);
  var result = rankMenuItems(menu, prefs);
  var ids = selectedIds || [];
  summary.recommendCards = buildRecommendCards(result.ranked, ids).map(function (card) {
    card.showSecondary = false;
    return card;
  });
  summary.recommendSafeCount = result.safeCount;
  summary.recommendAllergyCount = result.allergyCount;
  summary.recommendSelectedCount = ids.length;
  summary.recommendTargetCount = prefs.dishCount;
  summary.recommendContinueDisabled = false;
  summary.recommendHint =
    '按推荐分排序 · 建议选 ' +
    prefs.dishCount +
    ' 道（已选 ' +
    ids.length +
    '）';
  summary.recommendSelectHint =
    ids.length === 0
      ? '请点击菜品卡片右侧 ＋ 选择，再点下方按钮去点餐'
      : '';
  return summary;
}

function clampPeople(people) {
  var n = Math.round(Number(people) || 1);
  if (n < PEOPLE_MIN) return PEOPLE_MIN;
  if (n > PEOPLE_MAX) return PEOPLE_MAX;
  return n;
}

function computeDishCountRange(people) {
  var p = clampPeople(people);
  var min = p + 2;
  var max = Math.max(min, Math.ceil(p * 1.5));
  return { min: min, max: max };
}

function computeDefaultDishCount(people) {
  var range = computeDishCountRange(people);
  return Math.round((range.min + range.max) / 2);
}

function clampDishCount(count, people) {
  var n = Math.round(Number(count) || 1);
  if (n < 1) return 1;
  if (n > 20) return 20;
  return n;
}

function toggleTag(list, tag) {
  var next = list.slice();
  var idx = next.indexOf(tag);
  if (idx >= 0) next.splice(idx, 1);
  else next.push(tag);
  return next;
}

function addCustomEntry(list, entry) {
  var trimmed = String(entry || '').trim();
  if (!trimmed || list.indexOf(trimmed) >= 0) return list.slice();
  return list.concat([trimmed]);
}

function removeCustomEntry(list, entry) {
  return list.filter(function (item) {
    return item !== entry;
  });
}

function createPreferences(initial) {
  initial = initial || {};
  var peopleCount = clampPeople(
    initial.peopleCount !== undefined ? initial.peopleCount : 2
  );
  var dishCountManual = !!initial.dishCountManual;
  var dishCount = dishCountManual
    ? clampDishCount(initial.dishCount, peopleCount)
    : computeDefaultDishCount(peopleCount);
  return {
    peopleCount: peopleCount,
    dishCount: dishCount,
    dishCountManual: dishCountManual,
    allergies: Array.isArray(initial.allergies) ? initial.allergies.slice() : [],
    customAllergies: Array.isArray(initial.customAllergies)
      ? initial.customAllergies.slice()
      : [],
    tastes: Array.isArray(initial.tastes) ? initial.tastes.slice() : [],
    customTastes: Array.isArray(initial.customTastes)
      ? initial.customTastes.slice()
      : [],
    updatedAt: initial.updatedAt || Date.now(),
  };
}

function syncPreferenceView(prefs) {
  var range = computeDishCountRange(prefs.peopleCount);
  return {
    peopleCount: prefs.peopleCount,
    dishCount: prefs.dishCount,
    dishRangeHint:
      '建议 ' + range.min + '–' + range.max + ' 道（按人数自动估算，可手动调整）',
    peopleMinusDisabled: prefs.peopleCount <= PEOPLE_MIN,
    peoplePlusDisabled: prefs.peopleCount >= PEOPLE_MAX,
    dishMinusDisabled: prefs.dishCount <= 1,
    dishPlusDisabled: prefs.dishCount >= 20,
    allergyChips: ALLERGY_TAGS.map(function (tag) {
      return {
        id: tag,
        label: tag,
        active: prefs.allergies.indexOf(tag) >= 0,
      };
    }),
    tasteChips: TASTE_TAGS.map(function (tag) {
      return {
        id: tag,
        label: tag,
        active: prefs.tastes.indexOf(tag) >= 0,
      };
    }),
    customAllergies: prefs.customAllergies,
    customTastes: prefs.customTastes,
    peoplePresets: PEOPLE_PRESETS.map(function (n) {
      return { value: n, active: prefs.peopleCount === n };
    }),
    customAllergyInput: '',
    customTasteInput: '',
  };
}

function loadPreferences() {
  try {
    var raw = wx.getStorageSync(PREF_STORAGE_KEY);
    if (raw && typeof raw === 'object') {
      return createPreferences(raw);
    }
  } catch (e) {
    /* ignore */
  }
  return createPreferences({});
}

function savePreferences(prefs) {
  prefs.updatedAt = Date.now();
  wx.setStorageSync(PREF_STORAGE_KEY, prefs);
}

Page({
  data: {
    hasMenu: false,
    showPreferences: false,
    showRecommend: false,
    showOrder: false,
    orderRestaurantName: '',
    orderLanguageLabel: '',
    orderMenuLanguageLabel: '',
    orderLanguageOptions: [],
    orderCardStyle: 'polite',
    orderPoliteActive: true,
    orderMinimalActive: false,
    orderShowTotalOn: true,
    orderShowAllergyOn: true,
    orderCardText: '',
    orderPreviewLines: [],
    orderItemCount: 0,
    orderTotalText: '',
    orderHasTotal: false,
    orderSourceHint: '',
    recommendPeopleCount: 2,
    recommendDishCount: 4,
    recommendAllergySummary: '',
    recommendTasteSummary: '',
    recommendHint: '',
    restaurantName: '',
    languageLabel: '',
    categories: [],
    itemCount: 0,
    favoriteCount: 0,
    filterMode: 'all',
    categoryId: null,
    categoryChips: [],
    showCategoryChips: false,
    filterAllActive: true,
    filterFavoritesActive: false,
    filterCategoryActive: false,
    emptyFilter: false,
    showEditPanel: false,
    editItemId: '',
    editPrimary: '',
    editSecondary: '',
    editPrice: '',
    editShowSecondary: false,
  },

  _menu: null,
  _prefs: null,

  _refresh: function () {
    var view = syncView(this._menu, {
      filterMode: this.data.filterMode,
      categoryId: this.data.categoryId,
    });
    view.showPreferences = this.data.showPreferences;
    view.showRecommend = this.data.showRecommend;
    view.showOrder = this.data.showOrder;
    view.showEditPanel = this.data.showEditPanel;
    this.setData(view);
  },

  _showOrder: function (skippedRecommend) {
    if (!this._menu) {
      wx.showToast({ title: '菜单数据缺失', icon: 'none' });
      return;
    }
    if (!this._prefs) {
      this._prefs = loadPreferences();
    }
    wx.showLoading({ title: '生成点餐卡…', mask: true });
    try {
      var settings = loadOrderCardSettings(this._menu);
      settings.skippedRecommend = !!skippedRecommend;
      var selectedIds = skippedRecommend ? [] : loadRecommendSelection();
      var ranked = rankMenuItems(this._menu, this._prefs).ranked;
      var view = buildOrderCardView(
        this._menu,
        this._prefs,
        selectedIds,
        settings,
        ranked
      );
      view.showOrder = true;
      view.showRecommend = false;
      view.showPreferences = false;
      view.hasMenu = true;
      view.recommendCards = [];
      view.recommendSelectHint = '';
      wx.setNavigationBarTitle({ title: '去点餐' });
      var self = this;
      this.setData(view, function () {
        if (self.data.showOrder !== true) {
          wx.showToast({ title: '页面切换失败，请重试', icon: 'none' });
        }
      });
    } catch (err) {
      console.error('_showOrder failed:', err);
      wx.showToast({
        title: '生成点餐卡失败',
        icon: 'none',
        duration: 2500,
      });
    } finally {
      wx.hideLoading();
    }
  },

  _applyOrderSettings: function (patch) {
    var settings = loadOrderCardSettings(this._menu);
    var key;
    for (key in patch) {
      if (Object.prototype.hasOwnProperty.call(patch, key)) {
        settings[key] = patch[key];
      }
    }
    saveOrderCardSettings({
      orderLanguage: settings.orderLanguage,
      cardStyle: settings.cardStyle,
      showTotal: settings.showTotal,
      showAllergy: settings.showAllergy,
    });
    var skipped = this.data.orderSkippedRecommend;
    settings.skippedRecommend = skipped;
    var selectedIds = skipped ? [] : loadRecommendSelection();
    var ranked = rankMenuItems(this._menu, this._prefs).ranked;
    var view = buildOrderCardView(
      this._menu,
      this._prefs,
      selectedIds,
      settings,
      ranked
    );
    view.showOrder = true;
    view.showRecommend = false;
    view.showPreferences = false;
    view.hasMenu = true;
    this.setData(view);
  },

  _showRecommend: function () {
    if (!this._prefs) {
      this._prefs = loadPreferences();
    }
    var selectedIds = loadRecommendSelection();
    var summary = buildRecommendView(this._menu, this._prefs, selectedIds);
    summary.showPreferences = false;
    summary.showRecommend = true;
    summary.hasMenu = true;
    wx.setNavigationBarTitle({ title: '选推荐' });
    this.setData(summary);
  },

  _applyRecommendSelection: function (selectedIds) {
    saveRecommendSelection(selectedIds);
    var summary = buildRecommendView(this._menu, this._prefs, selectedIds);
    summary.showPreferences = false;
    summary.showRecommend = true;
    summary.hasMenu = true;
    this.setData(summary);
  },

  _refreshPref: function (extra) {
    var view = syncPreferenceView(this._prefs);
    view.showPreferences = true;
    view.showRecommend = false;
    view.showOrder = false;
    view.hasMenu = this.data.hasMenu;
    if (extra) {
      var key;
      for (key in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, key)) {
          view[key] = extra[key];
        }
      }
    }
    this.setData(view);
  },

  _applyPeople: function (people, resetDishAuto) {
    this._prefs.peopleCount = clampPeople(people);
    if (resetDishAuto) {
      this._prefs.dishCountManual = false;
      this._prefs.dishCount = computeDefaultDishCount(this._prefs.peopleCount);
    } else {
      this._prefs.dishCount = clampDishCount(
        this._prefs.dishCount,
        this._prefs.peopleCount
      );
    }
    this._refreshPref();
  },

  onLoad: function () {
    try {
      this._menu = loadMenu();
      this._refresh();
    } catch (e) {
      console.error('menuview onLoad failed:', e);
      this._menu = null;
      this.setData(syncView(null));
    }
  },

  onShow: function () {
    try {
      this._menu = loadMenu();
      this._refresh();
    } catch (e) {
      console.error('menuview onShow failed:', e);
    }
  },

  onFilterAll: function () {
    this.setData({ filterMode: 'all', categoryId: null }, this._refresh.bind(this));
  },

  onFilterFavorites: function () {
    this.setData({ filterMode: 'favorites', categoryId: null }, this._refresh.bind(this));
  },

  onFilterCategory: function () {
    var first =
      this._menu && this._menu.categories && this._menu.categories[0]
        ? this._menu.categories[0].id
        : null;
    this.setData(
      { filterMode: 'category', categoryId: first },
      this._refresh.bind(this)
    );
  },

  onSelectCategory: function (e) {
    this.setData(
      { categoryId: e.currentTarget.dataset.id },
      this._refresh.bind(this)
    );
  },

  onToggleFavorite: function (e) {
    if (!this._menu) {
      return;
    }
    this._menu = toggleFavorite(this._menu, e.currentTarget.dataset.id);
    saveMenu(this._menu);
    this._refresh();
  },

  onEditDish: function (e) {
    var item = findItem(this._menu, e.currentTarget.dataset.id);
    if (!item) {
      return;
    }
    this.setData({
      showEditPanel: true,
      editItemId: item.id,
      editPrimary: item.primaryLabel || '',
      editSecondary: item.secondaryLabel || '',
      editPrice: item.price || '',
      editShowSecondary: item.displayMode === 'bilingual',
    });
  },

  onCancelEdit: function () {
    this.setData({ showEditPanel: false });
  },

  onEditPrimaryInput: function (e) {
    this.setData({ editPrimary: e.detail.value });
  },

  onEditSecondaryInput: function (e) {
    this.setData({ editSecondary: e.detail.value });
  },

  onEditPriceInput: function (e) {
    this.setData({ editPrice: e.detail.value });
  },

  onSaveEdit: function () {
    if (!this._menu || !this.data.editItemId) {
      return;
    }
    this._menu = updateItem(this._menu, this.data.editItemId, {
      primaryLabel: this.data.editPrimary,
      secondaryLabel: this.data.editSecondary,
      price: this.data.editPrice,
    });
    saveMenu(this._menu);
    this.setData({ showEditPanel: false });
    this._refresh();
  },

  onAddDish: function () {
    var self = this;
    if (!this._menu) {
      return;
    }
    wx.showModal({
      title: '手动添加菜品',
      editable: true,
      placeholderText: '菜名（原文或中文）',
      success: function (res) {
        if (!res.confirm || !res.content) {
          return;
        }
        self._menu = addManualItem(self._menu, {
          primaryLabel: res.content,
          price: '',
          category: '其他',
        });
        saveMenu(self._menu);
        self._refresh();
      },
    });
  },

  onGoPreferences: function () {
    if (!this._menu) {
      return;
    }
    this._prefs = loadPreferences();
    wx.setNavigationBarTitle({ title: '设偏好' });
    this._refreshPref();
  },

  onClosePreferences: function () {
    wx.setNavigationBarTitle({ title: '看菜品' });
    this.setData({ showPreferences: false }, this._refresh.bind(this));
  },

  onPeopleMinus: function () {
    this._applyPeople(this._prefs.peopleCount - 1, false);
  },

  onPeoplePlus: function () {
    this._applyPeople(this._prefs.peopleCount + 1, false);
  },

  onPeoplePreset: function (e) {
    this._applyPeople(Number(e.currentTarget.dataset.value), true);
  },

  onDishMinus: function () {
    this._prefs.dishCountManual = true;
    this._prefs.dishCount = clampDishCount(
      this._prefs.dishCount - 1,
      this._prefs.peopleCount
    );
    this._refreshPref();
  },

  onDishPlus: function () {
    this._prefs.dishCountManual = true;
    this._prefs.dishCount = clampDishCount(
      this._prefs.dishCount + 1,
      this._prefs.peopleCount
    );
    this._refreshPref();
  },

  onToggleAllergy: function (e) {
    this._prefs.allergies = toggleTag(this._prefs.allergies, e.currentTarget.dataset.tag);
    this._refreshPref();
  },

  onToggleTaste: function (e) {
    this._prefs.tastes = toggleTag(this._prefs.tastes, e.currentTarget.dataset.tag);
    this._refreshPref();
  },

  onCustomAllergyInput: function (e) {
    this.setData({ customAllergyInput: e.detail.value });
  },

  onCustomTasteInput: function (e) {
    this.setData({ customTasteInput: e.detail.value });
  },

  onAddCustomAllergy: function () {
    var input = this.data.customAllergyInput || '';
    this._prefs.customAllergies = addCustomEntry(this._prefs.customAllergies, input);
    this._refreshPref({ customAllergyInput: '' });
  },

  onAddCustomTaste: function () {
    var input = this.data.customTasteInput || '';
    this._prefs.customTastes = addCustomEntry(this._prefs.customTastes, input);
    this._refreshPref({ customTasteInput: '' });
  },

  onRemoveCustomAllergy: function (e) {
    this._prefs.customAllergies = removeCustomEntry(
      this._prefs.customAllergies,
      e.currentTarget.dataset.entry
    );
    this._refreshPref();
  },

  onRemoveCustomTaste: function (e) {
    this._prefs.customTastes = removeCustomEntry(
      this._prefs.customTastes,
      e.currentTarget.dataset.entry
    );
    this._refreshPref();
  },

  onSavePreferences: function () {
    savePreferences(this._prefs);
    saveRecommendSelection([]);
    this._showRecommend();
  },

  onEditPreferencesFromRecommend: function () {
    wx.setNavigationBarTitle({ title: '设偏好' });
    this._refreshPref();
  },

  onBackMenuFromRecommend: function () {
    wx.setNavigationBarTitle({ title: '看菜品' });
    this.setData({ showRecommend: false }, this._refresh.bind(this));
  },

  onToggleRecommendSelect: function (e) {
    var id = e.currentTarget.dataset.id;
    if (id === undefined || id === null || id === '') {
      wx.showToast({ title: '菜品数据异常，请返回重新识别', icon: 'none' });
      return;
    }
    id = String(id);
    var selectedIds = loadRecommendSelection().map(String);
    var idx = selectedIds.indexOf(id);
    var card = null;
    var cards = this.data.recommendCards || [];
    var i;
    for (i = 0; i < cards.length; i++) {
      if (String(cards[i].id) === id) {
        card = cards[i];
        break;
      }
    }
    if (idx >= 0) {
      selectedIds.splice(idx, 1);
    } else {
      var target = this._prefs ? this._prefs.dishCount : 6;
      if (selectedIds.length >= target) {
        wx.showToast({
          title: '建议最多选 ' + target + ' 道',
          icon: 'none',
        });
        return;
      }
      if (card && card.allergyHit) {
        wx.showToast({
          title: '含忌口风险，请谨慎选择',
          icon: 'none',
        });
      }
      selectedIds.push(id);
    }
    this._applyRecommendSelection(selectedIds);
  },

  onSkipRecommend: function () {
    wx.showModal({
      title: '跳过推荐？',
      content: '跳过后不使用本次推荐结果，将按默认策略生成点餐卡。',
      confirmText: '跳过',
      cancelText: '继续选',
      success: function (res) {
        if (!res.confirm) {
          return;
        }
        saveRecommendSelection([]);
        this._showOrder(true);
      }.bind(this),
    });
  },

  onContinueRecommend: function () {
    var self = this;
    var count = this.data.recommendSelectedCount || 0;
    if (!this._menu) {
      wx.showToast({ title: '菜单数据缺失', icon: 'none' });
      return;
    }
    if (!this._prefs) {
      this._prefs = loadPreferences();
    }
    if (count === 0) {
      var target = this._prefs.dishCount || 4;
      wx.showModal({
        title: '还未选择菜品',
        content:
          '请点击上方卡片右侧的 ＋ 选择菜品；也可按推荐分自动选取 ' +
          target +
          ' 道后继续。',
        confirmText: '自动选取',
        cancelText: '我去选',
        success: function (res) {
          if (!res.confirm) {
            return;
          }
          var ids = autoPickRecommendIds(self._menu, self._prefs);
          if (!ids.length) {
            wx.showToast({ title: '没有可选菜品', icon: 'none' });
            return;
          }
          saveRecommendSelection(ids);
          self._showOrder(false);
        },
      });
      return;
    }
    this._showOrder(false);
  },

  onSelectOrderLanguage: function (e) {
    var lang = e.currentTarget.dataset.id;
    if (!lang) {
      return;
    }
    this._applyOrderSettings({ orderLanguage: lang });
  },

  onOrderStylePolite: function () {
    this._applyOrderSettings({ cardStyle: 'polite' });
  },

  onOrderStyleMinimal: function () {
    this._applyOrderSettings({ cardStyle: 'minimal' });
  },

  onToggleOrderShowTotal: function () {
    this._applyOrderSettings({ showTotal: !this.data.orderShowTotalOn });
  },

  onToggleOrderShowAllergy: function () {
    this._applyOrderSettings({ showAllergy: !this.data.orderShowAllergyOn });
  },

  onCopyOrderCard: function () {
    var text = this.data.orderCardText || '';
    if (!text) {
      wx.showToast({ title: '暂无点餐文案', icon: 'none' });
      return;
    }
    wx.setClipboardData({
      data: text,
      success: function () {
        wx.showToast({ title: '已复制点餐卡', icon: 'success' });
      },
    });
  },

  onBackRecommendFromOrder: function () {
    wx.setNavigationBarTitle({ title: '选推荐' });
    this._showRecommend();
  },

  onBackMenuFromOrder: function () {
    wx.setNavigationBarTitle({ title: '看菜品' });
    this.setData({ showOrder: false }, this._refresh.bind(this));
  },

  onBackHome: function () {
    wx.navigateBack({
      fail: function () {
        wx.redirectTo({ url: '/pages/index/index' });
      },
    });
  },
});
