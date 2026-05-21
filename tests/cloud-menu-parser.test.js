const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { parseMenuResult } = require('../cloudfunctions/recognizeMenu/lib/menuParser');
const { buildPrompt } = require('../cloudfunctions/recognizeMenu/lib/llmClient');

describe('cloud recognizeMenu menuParser', () => {
  it('parses restaurantName and items for v2 UI', () => {
    const parsed = parseMenuResult({
      restaurantName: ' 川味馆 ',
      items: [
        {
          nameOriginal: '宫保鸡丁',
          nameZh: '宫保鸡丁',
          price: '38',
          category: '热菜',
        },
      ],
    });

    assert.equal(parsed.ok, true);
    assert.equal(parsed.data.restaurantName, '川味馆');
    assert.equal(parsed.data.items[0].price, '38');
    assert.equal(parsed.data.items[0].category, '热菜');
  });

  it('includes language hint in LLM prompt', () => {
    const prompt = buildPrompt(['ラーメン 800'], 'ja');
    assert.match(prompt, /language hint: ja/);
    assert.match(prompt, /Japanese/);
  });
});
