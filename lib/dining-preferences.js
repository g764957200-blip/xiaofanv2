// @ts-nocheck
/**
 * Dining preferences model (people, dish count, allergies, tastes).
 */

var STORAGE_KEY = 'diningPreferences';

var PEOPLE_MIN = 1;
var PEOPLE_MAX = 12;

var PEOPLE_PRESETS = [1, 2, 3, 4, 6, 8];

var ALLERGY_TAGS = [
  '花生',
  '海鲜',
  '乳制品',
  '麸质',
  '不吃辣',
  '不吃牛',
  '不吃猪',
  '酒精',
];

var TASTE_TAGS = [
  '清淡',
  '偏辣',
  '酸甜',
  '咸香',
  '不吃内脏',
  '少油',
  '爱碳水',
  '趁热',
];

/**
 * @param {number} people
 */
function clampPeople(people) {
  var n = Math.round(Number(people) || 1);
  if (n < PEOPLE_MIN) {
    return PEOPLE_MIN;
  }
  if (n > PEOPLE_MAX) {
    return PEOPLE_MAX;
  }
  return n;
}

/**
 * PRD: 推荐道数 people+2 ~ people*1.5
 * @param {number} people
 */
function computeDishCountRange(people) {
  var p = clampPeople(people);
  var min = p + 2;
  var max = Math.max(min, Math.ceil(p * 1.5));
  return { min: min, max: max };
}

/**
 * @param {number} people
 */
function computeDefaultDishCount(people) {
  var range = computeDishCountRange(people);
  return Math.round((range.min + range.max) / 2);
}

/**
 * @param {number} count
 * @param {number} people
 */
function clampDishCount(count, people) {
  var range = computeDishCountRange(people);
  var n = Math.round(Number(count) || range.min);
  if (n < range.min) {
    return range.min;
  }
  if (n > range.max + 4) {
    return range.max + 4;
  }
  if (n > 20) {
    return 20;
  }
  return n;
}

/**
 * @param {string[]} list
 * @param {string} tag
 */
function toggleTag(list, tag) {
  var next = list.slice();
  var idx = next.indexOf(tag);
  if (idx >= 0) {
    next.splice(idx, 1);
  } else {
    next.push(tag);
  }
  return next;
}

/**
 * @param {string[]} list
 * @param {string} entry
 */
function addCustomEntry(list, entry) {
  var trimmed = String(entry || '').trim();
  if (!trimmed) {
    return list.slice();
  }
  if (list.indexOf(trimmed) >= 0) {
    return list.slice();
  }
  return list.concat([trimmed]);
}

/**
 * @param {string[]} list
 * @param {string} entry
 */
function removeCustomEntry(list, entry) {
  return list.filter(function (item) {
    return item !== entry;
  });
}

/**
 * @param {Partial<{
 *   peopleCount: number,
 *   dishCount: number,
 *   dishCountManual: boolean,
 *   allergies: string[],
 *   customAllergies: string[],
 *   tastes: string[],
 *   customTastes: string[],
 * }>} initial
 */
function createPreferences(initial) {
  initial = initial || {};
  var peopleCount = clampPeople(
    initial.peopleCount !== undefined ? initial.peopleCount : 2
  );
  var dishCountManual = !!initial.dishCountManual;
  var dishCount = dishCountManual
    ? clampDishCount(initial.dishCount, peopleCount)
    : computeDefaultDishCount(peopleCount);

  return {
    peopleCount: peopleCount,
    dishCount: dishCount,
    dishCountManual: dishCountManual,
    allergies: Array.isArray(initial.allergies) ? initial.allergies.slice() : [],
    customAllergies: Array.isArray(initial.customAllergies)
      ? initial.customAllergies.slice()
      : [],
    tastes: Array.isArray(initial.tastes) ? initial.tastes.slice() : [],
    customTastes: Array.isArray(initial.customTastes)
      ? initial.customTastes.slice()
      : [],
    updatedAt: initial.updatedAt || Date.now(),
  };
}

/**
 * @param {ReturnType<typeof createPreferences>} prefs
 */
function syncPreferenceView(prefs) {
  var range = computeDishCountRange(prefs.peopleCount);
  var allergyChips = ALLERGY_TAGS.map(function (tag) {
    return {
      id: tag,
      label: tag,
      active: prefs.allergies.indexOf(tag) >= 0,
    };
  });
  var tasteChips = TASTE_TAGS.map(function (tag) {
    return {
      id: tag,
      label: tag,
      active: prefs.tastes.indexOf(tag) >= 0,
    };
  });
  var peoplePresets = PEOPLE_PRESETS.map(function (n) {
    return {
      value: n,
      active: prefs.peopleCount === n,
    };
  });

  return {
    peopleCount: prefs.peopleCount,
    dishCount: prefs.dishCount,
    dishCountManual: prefs.dishCountManual,
    dishRangeMin: range.min,
    dishRangeMax: range.max,
    dishRangeHint:
      '建议 ' + range.min + '–' + range.max + ' 道（按人数自动估算，可手动调整）',
    peopleMinusDisabled: prefs.peopleCount <= PEOPLE_MIN,
    peoplePlusDisabled: prefs.peopleCount >= PEOPLE_MAX,
    dishMinusDisabled: prefs.dishCount <= 1,
    dishPlusDisabled: prefs.dishCount >= 20,
    allergyChips: allergyChips,
    tasteChips: tasteChips,
    customAllergies: prefs.customAllergies,
    customTastes: prefs.customTastes,
    peoplePresets: peoplePresets,
  };
}

module.exports = {
  STORAGE_KEY: STORAGE_KEY,
  PEOPLE_MIN: PEOPLE_MIN,
  PEOPLE_MAX: PEOPLE_MAX,
  PEOPLE_PRESETS: PEOPLE_PRESETS,
  ALLERGY_TAGS: ALLERGY_TAGS,
  TASTE_TAGS: TASTE_TAGS,
  clampPeople: clampPeople,
  computeDishCountRange: computeDishCountRange,
  computeDefaultDishCount: computeDefaultDishCount,
  clampDishCount: clampDishCount,
  toggleTag: toggleTag,
  addCustomEntry: addCustomEntry,
  removeCustomEntry: removeCustomEntry,
  createPreferences: createPreferences,
  syncPreferenceView: syncPreferenceView,
};
