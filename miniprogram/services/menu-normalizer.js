// @ts-nocheck
var menuCategory = require('./menu-category.js');

var DEFAULT_CATEGORY = menuCategory.DEFAULT_ZH;

/**
 * @param {{ restaurantName?: string, items: Array<{ nameOriginal?: string, nameZh?: string, price?: string, category?: string, manual?: boolean, priceEdited?: boolean }> }} raw
 * @param {string} languageHint
 */
function normalizeMenu(raw, languageHint) {
  var stabilized = menuCategory.stabilizeMenuCategories(raw, languageHint);
  var isZh = languageHint === 'zh';
  var items = stabilized.items.map(function (item, idx) {
    var nameOriginal = item.nameOriginal || '';
    var nameZh = item.nameZh || nameOriginal;
    var displayMode = isZh ? 'single' : 'bilingual';
    var primaryLabel = isZh ? nameZh || nameOriginal : nameOriginal;
    var secondaryLabel = isZh
      ? null
      : nameZh && nameZh !== nameOriginal
        ? nameZh
        : nameZh;

    return {
      id: item.id || 'item-' + idx,
      nameOriginal: nameOriginal,
      nameZh: nameZh,
      price: item.price != null ? String(item.price) : '',
      category: item.category,
      displayMode: displayMode,
      primaryLabel: primaryLabel,
      secondaryLabel: secondaryLabel,
      favorite: !!item.favorite,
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

  var sortedNames = menuCategory.sortCategoryNames(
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

module.exports = {
  DEFAULT_CATEGORY: DEFAULT_CATEGORY,
  normalizeMenu: normalizeMenu,
};
