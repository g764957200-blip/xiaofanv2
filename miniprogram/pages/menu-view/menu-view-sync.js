// @ts-nocheck
function syncView(menu) {
  if (!menu) {
    return {
      hasMenu: false,
      restaurantName: '',
      languageLabel: '',
      categories: [],
      itemCount: 0,
    };
  }

  var languageLabels = {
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

  var categories = (menu.categories || []).map(function (cat) {
    return {
      id: cat.id,
      name: cat.name,
      items: (cat.items || []).map(function (item) {
        return {
          id: item.id,
          primaryLabel: item.primaryLabel,
          secondaryLabel: item.secondaryLabel,
          price: item.price,
          displayMode: item.displayMode,
          showSecondary: item.displayMode === 'bilingual' && !!item.secondaryLabel,
        };
      }),
    };
  });

  return {
    hasMenu: true,
    restaurantName: menu.restaurantName || '未命名餐厅',
    languageLabel: languageLabels[menu.languageHint] || menu.languageHint,
    categories: categories,
    itemCount: (menu.items || []).length,
  };
}

module.exports = {
  syncView: syncView,
};
