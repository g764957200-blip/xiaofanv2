// @ts-nocheck
/** @typedef {'single' | 'bilingual'} DisplayMode */

var DEFAULT_CATEGORY = '其他';

function normalizeCategory(name) {
  if (name && String(name).trim()) return String(name).trim();
  return DEFAULT_CATEGORY;
}

/**
 * @param {{ restaurantName?: string, items: Array<{ nameOriginal?: string, nameZh?: string, price?: string, category?: string }> }} raw
 * @param {string} languageHint
 */
function normalizeMenu(raw, languageHint) {
  var isZh = languageHint === 'zh';
  var items = (raw.items || []).map(function (item, idx) {
    var category = normalizeCategory(item.category);
    var nameOriginal = item.nameOriginal || '';
    var nameZh = item.nameZh || nameOriginal;
    var displayMode = isZh ? 'single' : 'bilingual';
    var primaryLabel = isZh ? nameZh || nameOriginal : nameOriginal;
    var secondaryLabel = isZh ? null : nameZh && nameZh !== nameOriginal ? nameZh : nameZh;

    return {
      id: 'item-' + idx,
      nameOriginal: nameOriginal,
      nameZh: nameZh,
      price: item.price != null ? String(item.price) : '',
      category: category,
      displayMode: displayMode,
      primaryLabel: primaryLabel,
      secondaryLabel: secondaryLabel,
    };
  });

  var categoryMap = {};
  var categories = [];
  items.forEach(function (item) {
    if (!categoryMap[item.category]) {
      categoryMap[item.category] = { id: 'cat-' + categories.length, name: item.category, items: [] };
      categories.push(categoryMap[item.category]);
    }
    categoryMap[item.category].items.push(item);
  });

  return {
    languageHint: languageHint,
    restaurantName: raw.restaurantName || '',
    categories: categories,
    items: items,
  };
}

module.exports = {
  DEFAULT_CATEGORY: DEFAULT_CATEGORY,
  normalizeMenu: normalizeMenu,
};
