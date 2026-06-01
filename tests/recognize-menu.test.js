const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  recognizeMenu,
} = require('../miniprogram/services/recognize-menu.js');

describe('recognizeMenu', () => {
  it('returns structured menu consumable by UI', async () => {
    const result = await recognizeMenu({
      imagePaths: ['a.jpg', 'b.jpg'],
      languageHint: 'ja',
      ocrFn: async () => ({
        pages: [{ lines: ['ラーメン 880'] }, { lines: ['ビール 500'] }],
      }),
      llmFn: async ({ pages, languageHint }) => ({
        restaurantName: 'テスト食堂',
        languageHint,
        items: [
          {
            nameOriginal: 'ラーメン',
            nameZh: '拉面',
            price: '880',
            category: '主食',
          },
          {
            nameOriginal: 'ビール',
            nameZh: '啤酒',
            price: '500',
            category: '',
          },
        ],
      }),
    });

    assert.equal(result.ok, true);
    assert.ok(result.menu);
    const menu = result.menu;
    assert.equal(menu.languageHint, 'ja');
    assert.equal(menu.restaurantName, 'テスト食堂');
    assert.ok(menu.categories.length >= 1);
    assert.ok(menu.items.length === 2);
    const beer = menu.items.find((i) => i.nameOriginal === 'ビール');
    assert.ok(beer);
    assert.equal(beer.category, 'Other');
    assert.equal(menu.items[0].category, 'Mains');
    assert.equal(beer.displayMode, 'bilingual');
    assert.equal(beer.secondaryLabel, '啤酒');
  });

  it('passes language hint through to LLM structuring', async () => {
    let capturedHint = null;
    await recognizeMenu({
      imagePaths: ['x.jpg'],
      languageHint: 'fr',
      ocrFn: async () => ({ pages: [{ lines: ['Soupe 12€'] }] }),
      llmFn: async ({ languageHint }) => {
        capturedHint = languageHint;
        return {
          restaurantName: 'Bistro',
          items: [
            {
              nameOriginal: 'Soupe',
              nameZh: '汤',
              price: '12',
              category: '汤品',
            },
          ],
        };
      },
    });
    assert.equal(capturedHint, 'fr');
  });

  it('uses single-column display for Chinese menu hint', async () => {
    const result = await recognizeMenu({
      imagePaths: ['cn.jpg'],
      languageHint: 'zh',
      ocrFn: async () => ({ pages: [{ lines: ['宫保鸡丁 38'] }] }),
      llmFn: async () => ({
        restaurantName: '川味馆',
        items: [
          {
            nameOriginal: '宫保鸡丁',
            nameZh: '宫保鸡丁',
            price: '38',
            category: '热菜',
          },
        ],
      }),
    });

    assert.equal(result.ok, true);
    assert.ok(result.menu);
    const dish = result.menu.items[0];
    assert.equal(dish.displayMode, 'single');
    assert.equal(dish.primaryLabel, '宫保鸡丁');
    assert.equal(dish.secondaryLabel, null);
  });

  it('returns readable failure when OCR fails', async () => {
    const result = await recognizeMenu({
      imagePaths: ['bad.jpg'],
      languageHint: 'en',
      ocrFn: async () => {
        throw new Error('network timeout');
      },
      llmFn: async () => ({ items: [] }),
    });

    assert.equal(result.ok, false);
    assert.ok(result.message);
    assert.match(result.message, /识别失败|重试|网络/);
    assert.ok(result.suggestion);
  });
});
