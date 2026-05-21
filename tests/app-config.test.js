const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const appJson = require('../miniprogram/app.json');

describe('app.json', () => {
  it('registers index page with product title', () => {
    assert.deepEqual(appJson.pages, ['pages/index/index']);
    assert.equal(appJson.style, 'v2');
    assert.equal(appJson.window.navigationBarTitleText, '智能菜单助手');
  });
});
