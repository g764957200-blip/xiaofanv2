const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { recognizeMenu } = require('../miniprogram/services/recognize-menu.js');
const { syncView } = require('../miniprogram/pages/menuview/menuview-sync.js');

describe('menu-view syncView', () => {
  it('renders recognizeMenu output for bilingual foreign menu', async () => {
    const result = await recognizeMenu({
      imagePaths: ['menu.jpg'],
      languageHint: 'ja',
      ocrFn: async () => ({ pages: [{ lines: ['ラーメン 880'] }] }),
      llmFn: async () => ({
        restaurantName: 'テスト食堂',
        items: [
          {
            nameOriginal: 'ラーメン',
            nameZh: '拉面',
            price: '880',
            category: '主食',
          },
        ],
      }),
    });

    assert.equal(result.ok, true);
    assert.ok(result.menu);
    const view = syncView(result.menu);

    assert.equal(view.hasMenu, true);
    assert.equal(view.restaurantName, 'テスト食堂');
    assert.equal(view.languageLabel, '日语');
    assert.equal(view.itemCount, 1);
    assert.equal(view.categories.length, 1);
    assert.equal(view.categories[0].name, 'Mains');
    const dish = view.categories[0].items[0];
    assert.equal(dish.primaryLabel, 'ラーメン');
    assert.equal(dish.showSecondary, true);
    assert.equal(dish.secondaryLabel, '拉面');
    assert.equal(dish.price, '880');
  });

  it('shows empty state when no menu is stored', () => {
    const view = syncView(null);
    assert.equal(view.hasMenu, false);
    assert.equal(view.itemCount, 0);
    assert.deepEqual(view.categories, []);
  });
});
