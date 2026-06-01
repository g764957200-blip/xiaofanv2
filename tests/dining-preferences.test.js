const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  computeDishCountRange,
  computeDefaultDishCount,
  createPreferences,
  syncPreferenceView,
  toggleTag,
  addCustomEntry,
} = require('../lib/dining-preferences.js');

describe('dining preferences', () => {
  it('computes dish count range from people count', () => {
    assert.deepEqual(computeDishCountRange(2), { min: 4, max: 4 });
    assert.deepEqual(computeDishCountRange(4), { min: 6, max: 6 });
    assert.deepEqual(computeDishCountRange(6), { min: 8, max: 9 });
  });

  it('defaults dish count from formula until manually overridden', () => {
    var prefs = createPreferences({ peopleCount: 4 });
    assert.equal(prefs.dishCount, 6);
    assert.equal(prefs.dishCountManual, false);

    prefs.peopleCount = 2;
    prefs.dishCount = computeDefaultDishCount(2);
    assert.equal(prefs.dishCount, 4);

    var manual = createPreferences({
      peopleCount: 4,
      dishCount: 10,
      dishCountManual: true,
    });
    assert.equal(manual.dishCount, 10);
    assert.equal(manual.dishCountManual, true);
  });

  it('toggles fixed tags and adds custom entries', () => {
    var allergies = toggleTag([], '花生');
    assert.deepEqual(allergies, ['花生']);
    allergies = toggleTag(allergies, '花生');
    assert.deepEqual(allergies, []);

    var custom = addCustomEntry([], ' 香菜 ');
    assert.deepEqual(custom, ['香菜']);
    custom = addCustomEntry(custom, '香菜');
    assert.deepEqual(custom, ['香菜']);
  });

  it('syncPreferenceView is deterministic for the same prefs', () => {
    var prefs = createPreferences({
      peopleCount: 3,
      allergies: ['海鲜'],
      tastes: ['清淡'],
      customAllergies: ['香菜'],
    });
    var a = syncPreferenceView(prefs);
    var b = syncPreferenceView(prefs);
    assert.deepEqual(a, b);
    var seafood = a.allergyChips.find((c) => c.id === '海鲜');
    assert.equal(seafood && seafood.active, true);
    assert.deepEqual(a.customAllergies, ['香菜']);
  });
});
