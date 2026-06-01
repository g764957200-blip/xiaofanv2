// @ts-nocheck
/**
 * Deterministic menu category stabilization (LLM output + rule fallback).
 * Shared by Node tests; mirrored in miniprogram/services and cloudfunctions.
 */

var DEFAULT_ZH = '其他';
var DEFAULT_EN = 'Other';

var NOISE_KEYS = {
  '': true,
  '-': true,
  na: true,
  'n/a': true,
  none: true,
  null: true,
  undefined: true,
  unknown: true,
  misc: true,
  miscellaneous: true,
  general: true,
  other: true,
  others: true,
  uncategorized: true,
  default: true,
  无: true,
  未分类: true,
  其他类: true,
};

/** @type {Record<string, { zh: string, en: string }>} */
var CANONICAL_ALIASES = {
  appetizer: { zh: '凉菜', en: 'Appetizers' },
  appetizers: { zh: '凉菜', en: 'Appetizers' },
  starter: { zh: '凉菜', en: 'Appetizers' },
  starters: { zh: '凉菜', en: 'Appetizers' },
  前菜: { zh: '凉菜', en: 'Appetizers' },
  开胃菜: { zh: '凉菜', en: 'Appetizers' },
  cold: { zh: '凉菜', en: 'Appetizers' },
  凉菜: { zh: '凉菜', en: 'Appetizers' },
  main: { zh: '热菜', en: 'Mains' },
  mains: { zh: '热菜', en: 'Mains' },
  'main course': { zh: '热菜', en: 'Mains' },
  entree: { zh: '热菜', en: 'Mains' },
  entrees: { zh: '热菜', en: 'Mains' },
  主菜: { zh: '热菜', en: 'Mains' },
  热菜: { zh: '热菜', en: 'Mains' },
  炒菜: { zh: '热菜', en: 'Mains' },
  side: { zh: '小吃', en: 'Sides' },
  sides: { zh: '小吃', en: 'Sides' },
  配菜: { zh: '小吃', en: 'Sides' },
  小吃: { zh: '小吃', en: 'Sides' },
  soup: { zh: '汤羹', en: 'Soups' },
  soups: { zh: '汤羹', en: 'Soups' },
  汤: { zh: '汤羹', en: 'Soups' },
  汤羹: { zh: '汤羹', en: 'Soups' },
  汤类: { zh: '汤羹', en: 'Soups' },
  drink: { zh: '饮品', en: 'Drinks' },
  drinks: { zh: '饮品', en: 'Drinks' },
  beverage: { zh: '饮品', en: 'Drinks' },
  beverages: { zh: '饮品', en: 'Drinks' },
  饮品: { zh: '饮品', en: 'Drinks' },
  饮料: { zh: '饮品', en: 'Drinks' },
  酒水: { zh: '饮品', en: 'Drinks' },
  dessert: { zh: '甜点', en: 'Desserts' },
  desserts: { zh: '甜点', en: 'Desserts' },
  甜点: { zh: '甜点', en: 'Desserts' },
  甜品: { zh: '甜点', en: 'Desserts' },
  rice: { zh: '主食', en: 'Mains' },
  noodle: { zh: '主食', en: 'Mains' },
  noodles: { zh: '主食', en: 'Mains' },
  主食: { zh: '主食', en: 'Mains' },
  饭: { zh: '主食', en: 'Mains' },
  面: { zh: '主食', en: 'Mains' },
  combo: { zh: '套餐', en: 'Combo' },
  set: { zh: '套餐', en: 'Combo' },
  套餐: { zh: '套餐', en: 'Combo' },
  special: { zh: '推荐', en: 'Specials' },
  specials: { zh: '推荐', en: 'Specials' },
  recommended: { zh: '推荐', en: 'Specials' },
  推荐: { zh: '推荐', en: 'Specials' },
  招牌: { zh: '推荐', en: 'Specials' },
  其他: { zh: DEFAULT_ZH, en: DEFAULT_EN },
  other: { zh: DEFAULT_ZH, en: DEFAULT_EN },
};

var SORT_ORDER_ZH = [
  '推荐',
  '热菜',
  '凉菜',
  '主食',
  '汤羹',
  '小吃',
  '饮品',
  '甜点',
  '套餐',
  DEFAULT_ZH,
];

var SORT_ORDER_EN = [
  'Specials',
  'Appetizers',
  'Mains',
  'Sides',
  'Soups',
  'Desserts',
  'Drinks',
  'Combo',
  DEFAULT_EN,
];

function collapseWhitespace(text) {
  return String(text)
    .replace(/\s+/g, ' ')
    .trim();
}

function defaultCategory(languageHint) {
  return languageHint === 'zh' ? DEFAULT_ZH : DEFAULT_EN;
}

function lookupKey(text) {
  return collapseWhitespace(text).toLowerCase();
}

/**
 * @param {unknown} raw
 * @param {string} languageHint
 * @returns {string}
 */
function normalizeCategoryName(raw, languageHint) {
  var trimmed = collapseWhitespace(raw == null ? '' : raw);
  if (!trimmed) {
    return defaultCategory(languageHint);
  }

  var key = lookupKey(trimmed);
  if (NOISE_KEYS[key]) {
    return defaultCategory(languageHint);
  }

  if (Object.prototype.hasOwnProperty.call(CANONICAL_ALIASES, key)) {
    return languageHint === 'zh'
      ? CANONICAL_ALIASES[key].zh
      : CANONICAL_ALIASES[key].en;
  }

  if (trimmed.length > 40) {
    return defaultCategory(languageHint);
  }

  return trimmed;
}

/**
 * @param {string[]} names
 * @param {string} languageHint
 * @returns {string[]}
 */
function sortCategoryNames(names, languageHint) {
  var order = languageHint === 'zh' ? SORT_ORDER_ZH : SORT_ORDER_EN;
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

/**
 * @template {object} T
 * @param {{ restaurantName?: string, items?: T[] }} menu
 * @param {string} languageHint
 * @returns {{ restaurantName: string, items: T[] }}
 */
function stabilizeMenuCategories(menu, languageHint) {
  var src = menu || {};
  var items = Array.isArray(src.items) ? src.items : [];
  var normalized = items.map(function (item) {
    return Object.assign({}, item, {
      category: normalizeCategoryName(item && item.category, languageHint),
    });
  });

  return {
    restaurantName:
      typeof src.restaurantName === 'string' ? src.restaurantName.trim() : '',
    items: normalized,
  };
}

module.exports = {
  DEFAULT_ZH: DEFAULT_ZH,
  DEFAULT_EN: DEFAULT_EN,
  normalizeCategoryName: normalizeCategoryName,
  sortCategoryNames: sortCategoryNames,
  stabilizeMenuCategories: stabilizeMenuCategories,
};
