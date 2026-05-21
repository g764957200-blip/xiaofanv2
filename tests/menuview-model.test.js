const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  toggleFavorite,
  addManualItem,
  updateItem,
} = require('../miniprogram/pages/menuview/menuview-model.js');
const { syncView } = require('../miniprogram/pages/menuview/menuview-sync.js');

const sampleMenu = {
  languageHint: 'en',
  restaurantName: 'Test',
  items: [
    {
      id: 'item-0',
      nameOriginal: 'Soup',
      nameZh: '汤',
      price: '10',
      category: 'Main',
      displayMode: 'bilingual',
      primaryLabel: 'Soup',
      secondaryLabel: '汤',
      favorite: false,
    },
    {
      id: 'item-1',
      nameOriginal: 'Salad',
      nameZh: '沙拉',
      price: '8',
      category: 'Side',
      displayMode: 'bilingual',
      primaryLabel: 'Salad',
      secondaryLabel: '沙拉',
      favorite: true,
    },
  ],
  categories: [
    { id: 'cat-0', name: 'Main', items: [] },
    { id: 'cat-1', name: 'Side', items: [] },
  ],
};

describe('menuview model', () => {
  it('toggles favorite and rebuilds categories', () => {
    const menu = toggleFavorite(JSON.parse(JSON.stringify(sampleMenu)), 'item-0');
    assert.equal(menu.items[0].favorite, true);
  });

  it('filters favorites in syncView', () => {
    const view = syncView(sampleMenu, { filterMode: 'favorites' });
    assert.equal(view.itemCount, 2);
    assert.equal(view.categories.length, 1);
    assert.equal(view.categories[0].items[0].primaryLabel, 'Salad');
  });

  it('supports manual add and price edit flag', () => {
    let menu = addManualItem(JSON.parse(JSON.stringify(sampleMenu)), {
      primaryLabel: 'Tea',
      price: '5',
    });
    menu = updateItem(menu, 'item-0', { price: '12' });
    var edited = null;
    var i;
    for (i = 0; i < menu.items.length; i++) {
      if (menu.items[i].id === 'item-0') {
        edited = menu.items[i];
        break;
      }
    }
    assert.equal(edited && edited.priceEdited, true);
    var hasManual = false;
    for (i = 0; i < menu.items.length; i++) {
      if (menu.items[i].manual && menu.items[i].primaryLabel === 'Tea') {
        hasManual = true;
        break;
      }
    }
    assert.ok(hasManual);
  });
});
