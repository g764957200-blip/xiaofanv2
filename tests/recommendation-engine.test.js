const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  rankMenuItems,
  buildRecommendCards,
  scoreMenuItem,
} = require('../lib/recommendation-engine.js');

const sampleMenu = {
  items: [
    {
      id: 'a',
      nameOriginal: 'Kung Pao Chicken',
      nameZh: '宫保鸡丁',
      category: 'Mains',
      primaryLabel: 'Kung Pao Chicken',
      secondaryLabel: '宫保鸡丁',
      displayMode: 'bilingual',
      favorite: true,
      price: '12',
    },
    {
      id: 'b',
      nameOriginal: 'Steamed Fish',
      nameZh: '清蒸鱼',
      category: '海鲜',
      primaryLabel: 'Steamed Fish',
      secondaryLabel: '清蒸鱼',
      displayMode: 'bilingual',
      favorite: false,
      price: '18',
    },
    {
      id: 'c',
      nameOriginal: 'Vegetable Soup',
      nameZh: '蔬菜汤',
      category: 'Soups',
      primaryLabel: 'Vegetable Soup',
      secondaryLabel: '蔬菜汤',
      displayMode: 'bilingual',
      favorite: false,
      price: '6',
    },
  ],
};

describe('recommendation engine', () => {
  it('adds favorite bonus and taste bonus', () => {
    var scored = scoreMenuItem(sampleMenu.items[0], { tastes: ['偏辣'], allergies: [] });
    assert.equal(scored.score, 7);
    assert.equal(scored.allergyHit, false);
  });

  it('detects allergen risk and sinks items to bottom', () => {
    var result = rankMenuItems(sampleMenu, {
      allergies: ['海鲜'],
      tastes: [],
      customAllergies: [],
      customTastes: [],
    });
    assert.equal(result.ranked[result.ranked.length - 1].item.id, 'b');
    assert.equal(result.ranked[0].item.id, 'a');
    assert.ok(result.allergyCount >= 1);
  });

  it('builds flat cards with selection state', () => {
    var result = rankMenuItems(sampleMenu, { allergies: [], tastes: ['清淡'] });
    var cards = buildRecommendCards(result.ranked, ['c']);
    var picked = cards.find(function (c) {
      return c.id === 'c';
    });
    assert.equal(picked && picked.selected, true);
    assert.equal(cards[0].rank, 1);
  });

  it('ranks deterministically for same input', () => {
    var prefs = { allergies: [], tastes: ['清淡'] };
    var a = rankMenuItems(sampleMenu, prefs);
    var b = rankMenuItems(sampleMenu, prefs);
    assert.deepEqual(
      a.ranked.map(function (x) {
        return x.item.id;
      }),
      b.ranked.map(function (x) {
        return x.item.id;
      })
    );
  });
});
