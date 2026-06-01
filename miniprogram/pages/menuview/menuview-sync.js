// @ts-nocheck
var menuviewModel = require('./menuview-model.js');
var LANGUAGE_LABELS = menuviewModel.LANGUAGE_LABELS;

/**
 * @param {object | null} menu
 * @param {{ filterMode?: string, categoryId?: string | null }} [options]
 */
function syncView(menu, options) {
  options = options || {};
  if (!menu) {
    return {
      hasMenu: false,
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
  };
}

module.exports = {
  syncView: syncView,
};
