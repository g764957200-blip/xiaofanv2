const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  buildOrderCardView,
  resolveOrderItems,
  renderOrderCardText,
  formatItemLine,
  sumItemPrices,
} = require('../lib/order-card-template.js');

const menu = {
  restaurantName: 'Demo Bistro',
  languageHint: 'en',
  items: [
    {
      id: 'a',
      nameOriginal: 'Kung Pao Chicken',
      nameZh: '宫保鸡丁',
      primaryLabel: 'Kung Pao Chicken',
      secondaryLabel: '宫保鸡丁',
      displayMode: 'bilingual',
      price: '12',
    },
    {
      id: 'b',
      nameOriginal: 'Steamed Fish',
      nameZh: '清蒸鱼',
      primaryLabel: 'Steamed Fish',
      secondaryLabel: '清蒸鱼',
      displayMode: 'bilingual',
      price: '18',
    },
  ],
};

const prefs = {
  peopleCount: 2,
  dishCount: 2,
  allergies: ['海鲜'],
  customAllergies: [],
  tastes: [],
  customTastes: [],
};

describe('order card template', () => {
  it('does not append Chinese on non-Chinese order cards', () => {
    var line = formatItemLine(menu.items[0], 'en', 'ja', 'polite');
    assert.equal(line, 'Kung Pao Chicken');
    assert.equal(line.indexOf('宫保'), -1);
  });

  it('resolves items by selected ids in order', () => {
    var picked = resolveOrderItems(menu, prefs, ['b', 'a'], null);
    assert.deepEqual(
      picked.map(function (i) {
        return i.id;
      }),
      ['b', 'a']
    );
  });

  it('sums prices for total line', () => {
    assert.equal(sumItemPrices(menu.items), 30);
  });

  it('builds polite English card with total and allergy', () => {
    var view = buildOrderCardView(
      menu,
      prefs,
      ['a', 'b'],
      { orderLanguage: 'en', cardStyle: 'polite', showTotal: true, showAllergy: true },
      null
    );
    assert.ok(view.orderCardText.indexOf('Hello!') >= 0);
    assert.ok(view.orderCardText.indexOf('Kung Pao Chicken') >= 0);
    assert.ok(view.orderCardText.indexOf('Total') >= 0);
    assert.ok(view.orderCardText.indexOf('seafood') >= 0);
    assert.equal(view.orderCardText.indexOf('海鲜'), -1);
    assert.equal(view.orderItemCount, 2);
  });

  it('switches to minimal style text', () => {
    var view = buildOrderCardView(menu, prefs, ['a'], {
      orderLanguage: 'en',
      cardStyle: 'minimal',
      showTotal: false,
      showAllergy: false,
    }, null);
    assert.ok(view.orderCardText.indexOf('Table for 2') >= 0);
    assert.equal(view.orderCardText.indexOf('Thank you'), -1);
  });

  it('uses Chinese template when order language is zh', () => {
    var text = renderOrderCardText(
      [menu.items[0]],
      prefs,
      'zh',
      'en',
      'polite',
      true,
      true
    );
    assert.ok(text.indexOf('你好') >= 0);
    assert.ok(text.indexOf('宫保鸡丁') >= 0);
  });
});
