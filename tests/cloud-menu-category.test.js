const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { stabilizeMenuCategories } = require('../cloudfunctions/recognizeMenu/lib/menuCategory');

describe('cloud menuCategory', () => {
  it('stabilizes categories before menu payload returns to client', () => {
    var out = stabilizeMenuCategories(
      {
        restaurantName: 'R',
        items: [
          { nameOriginal: 'X', nameZh: 'X', category: '  ' },
          { nameOriginal: 'Y', nameZh: 'Y', category: '前菜' },
        ],
      },
      'zh'
    );
    assert.equal(out.items[0].category, '其他');
    assert.equal(out.items[1].category, '凉菜');
  });
});
