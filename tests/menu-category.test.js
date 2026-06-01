const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizeCategoryName,
  stabilizeMenuCategories,
  sortCategoryNames,
} = require('../lib/menu-category.js');
const { normalizeMenu } = require('../miniprogram/services/menu-normalizer.js');

describe('menu category stabilization', () => {
  it('maps missing and noise categories to default', () => {
    assert.equal(normalizeCategoryName('', 'zh'), '其他');
    assert.equal(normalizeCategoryName('N/A', 'en'), 'Other');
    assert.equal(normalizeCategoryName('uncategorized', 'en'), 'Other');
  });

  it('canonicalizes common LLM aliases deterministically', () => {
    assert.equal(normalizeCategoryName('Appetizers', 'en'), 'Appetizers');
    assert.equal(normalizeCategoryName('appetizer', 'en'), 'Appetizers');
    assert.equal(normalizeCategoryName('主菜', 'zh'), '热菜');
    assert.equal(normalizeCategoryName('MAIN COURSE', 'en'), 'Mains');
  });

  it('stabilizes the same payload identically on repeat', () => {
    var payload = {
      restaurantName: ' Bistro ',
      items: [
        { nameOriginal: 'A', nameZh: '甲', category: 'main' },
        { nameOriginal: 'B', nameZh: '乙', category: '' },
      ],
    };
    var once = stabilizeMenuCategories(payload, 'en');
    var twice = stabilizeMenuCategories(payload, 'en');
    assert.deepEqual(once, twice);
    assert.equal(once.items[0].category, 'Mains');
    assert.equal(once.items[1].category, 'Other');
  });

  it('sorts categories in stable display order', () => {
    var sorted = sortCategoryNames(['Other', 'Mains', 'Appetizers', 'Drinks'], 'en');
    assert.deepEqual(sorted, ['Appetizers', 'Mains', 'Drinks', 'Other']);
  });

  it('normalizeMenu merges mixed categories for filters', () => {
    var menu = normalizeMenu(
      {
        restaurantName: 'Test',
        items: [
          { nameOriginal: 'Soup', nameZh: '汤', category: 'soup' },
          { nameOriginal: 'Tea', nameZh: '茶', category: 'drinks' },
        ],
      },
      'en'
    );
    assert.equal(menu.items[0].category, 'Soups');
    assert.equal(menu.items[1].category, 'Drinks');
    assert.equal(menu.categories[0].name, 'Soups');
  });
});
