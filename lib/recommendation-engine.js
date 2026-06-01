// @ts-nocheck
/**
 * Score and rank menu items for recommendation view.
 * Rules (PRD): favorite +5, liked taste +2, disliked taste -3;
 * allergen-risk items sink to bottom but stay visible.
 */

var SCORE_FAVORITE = 5;
var SCORE_TASTE_LIKE = 2;
var SCORE_TASTE_DISLIKE = -3;

/** @type {Record<string, string[]>} */
var ALLERGY_PATTERNS = {
  花生: ['花生', 'peanut'],
  海鲜: ['海鲜', '虾', '蟹', '鱼', '贝', '蛤', '螺', '生蚝', '龙虾', '三文鱼', '金枪鱼', 'seafood', 'shrimp', 'crab'],
  乳制品: ['乳', '奶', '芝士', '奶酪', '黄油', '奶油', '酸奶', 'cheese', 'milk', 'cream', 'butter'],
  麸质: ['麸', '面筋', '面包', '意面', '面条', 'wheat', 'gluten', 'bread', 'pasta'],
  不吃辣: ['辣', '椒', '麻辣', '香辣', 'chili', 'spicy', 'curry'],
  不吃牛: ['牛', 'beef', 'steak', '牛腩'],
  不吃猪: ['猪', 'pork', '培根', '火腿'],
  酒精: ['酒', 'wine', 'beer', 'cocktail', 'whisky', 'vodka', '啤酒', '葡萄酒'],
};

/** @type {Record<string, string[]>} */
var TASTE_LIKE_PATTERNS = {
  清淡: ['清', '蒸', '煮', '沙拉', '汤', 'light', 'steam', 'salad', 'soup'],
  偏辣: ['辣', '椒', '麻辣', '香辣', '宫保', '辣子', '水煮', 'spicy', 'chili', 'kung pao'],
  酸甜: ['酸', '甜', '糖醋', 'sour', 'sweet'],
  咸香: ['咸', '香', '烤', '煎', 'roast', 'grill'],
  不吃内脏: ['内脏', '肝', '腰', '肠', 'offal', 'liver'],
  少油: ['蒸', '煮', '沙拉', 'steamed', 'boiled'],
  爱碳水: ['饭', '面', '粉', '饺', '包', 'rice', 'noodle', 'bread', 'pasta'],
  趁热: ['热', '烫', '暖', 'hot'],
};

/**
 * @param {{ nameOriginal?: string, nameZh?: string, category?: string, primaryLabel?: string, secondaryLabel?: string }} item
 */
function itemSearchText(item) {
  return [
    item.nameOriginal,
    item.nameZh,
    item.category,
    item.primaryLabel,
    item.secondaryLabel,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

/**
 * @param {string} text
 * @param {string[]} patterns
 */
function textMatchesAny(text, patterns) {
  var i;
  for (i = 0; i < patterns.length; i++) {
    if (text.indexOf(String(patterns[i]).toLowerCase()) >= 0) {
      return true;
    }
  }
  return false;
}

/**
 * @param {{ allergies?: string[], customAllergies?: string[] }} prefs
 */
function collectAllergyTags(prefs) {
  var tags = (prefs.allergies || []).concat(prefs.customAllergies || []);
  var out = [];
  var seen = {};
  tags.forEach(function (tag) {
    var t = String(tag || '').trim();
    if (!t || seen[t]) {
      return;
    }
    seen[t] = true;
    out.push(t);
  });
  return out;
}

/**
 * @param {{ item: object, allergyHit: boolean, allergyKeyword: string }} entry
 * @param {{ item: object, allergyHit: boolean, allergyKeyword: string }} other
 */
function compareRank(a, b) {
  if (a.allergyHit !== b.allergyHit) {
    return a.allergyHit ? 1 : -1;
  }
  if (b.score !== a.score) {
    return b.score - a.score;
  }
  var aLabel = a.item.primaryLabel || a.item.nameOriginal || '';
  var bLabel = b.item.primaryLabel || b.item.nameOriginal || '';
  return aLabel < bLabel ? -1 : aLabel > bLabel ? 1 : 0;
}

/**
 * @param {object} item
 * @param {string[]} allergyTags
 */
function detectAllergyHit(item, allergyTags) {
  var text = itemSearchText(item);
  var i;
  for (i = 0; i < allergyTags.length; i++) {
    var tag = allergyTags[i];
    var patterns = ALLERGY_PATTERNS[tag];
    if (!patterns) {
      patterns = [tag];
    }
    if (textMatchesAny(text, patterns)) {
      return { allergyHit: true, allergyKeyword: tag };
    }
  }
  return { allergyHit: false, allergyKeyword: '' };
}

/**
 * @param {string} label
 */
function isDislikeLabel(label) {
  return /不吃|不要|忌|避免|过敏/.test(label);
}

/**
 * @param {string} label
 */
function dislikePatterns(label) {
  var stripped = label.replace(/不吃|不要|忌|避免|过敏/g, '').trim();
  return stripped ? [stripped, label] : [label];
}

/**
 * @param {object} item
 * @param {{ tastes?: string[], customTastes?: string[] }} prefs
 */
function scoreTaste(item, prefs) {
  var text = itemSearchText(item);
  var scoreDelta = 0;
  /** @type {string[]} */
  var reasons = [];

  (prefs.tastes || []).forEach(function (taste) {
    var patterns = TASTE_LIKE_PATTERNS[taste];
    if (!patterns) {
      patterns = [taste];
    }
    if (textMatchesAny(text, patterns)) {
      scoreDelta += SCORE_TASTE_LIKE;
      reasons.push(taste + '+' + SCORE_TASTE_LIKE);
    }
  });

  (prefs.customTastes || []).forEach(function (taste) {
    var label = String(taste || '').trim();
    if (!label) {
      return;
    }
    if (isDislikeLabel(label)) {
      if (textMatchesAny(text, dislikePatterns(label))) {
        scoreDelta += SCORE_TASTE_DISLIKE;
        reasons.push(label + ' ' + SCORE_TASTE_DISLIKE);
      }
      return;
    }
    if (text.indexOf(label.toLowerCase()) >= 0) {
      scoreDelta += SCORE_TASTE_LIKE;
      reasons.push(label + '+' + SCORE_TASTE_LIKE);
    }
  });

  return { scoreDelta: scoreDelta, reasons: reasons };
}

/**
 * @param {object} item
 * @param {{ allergies?: string[], customAllergies?: string[], tastes?: string[], customTastes?: string[] }} prefs
 */
function scoreMenuItem(item, prefs) {
  var score = 0;
  /** @type {string[]} */
  var reasons = [];

  if (item.favorite) {
    score += SCORE_FAVORITE;
    reasons.push('收藏+' + SCORE_FAVORITE);
  }

  var taste = scoreTaste(item, prefs);
  score += taste.scoreDelta;
  reasons = reasons.concat(taste.reasons);

  var allergyTags = collectAllergyTags(prefs);
  var allergy = detectAllergyHit(item, allergyTags);

  return {
    item: item,
    score: score,
    reasons: reasons,
    allergyHit: allergy.allergyHit,
    allergyKeyword: allergy.allergyKeyword,
  };
}

/**
 * @param {{ items?: object[] }} menu
 * @param {object} prefs
 * @returns {{ ranked: object[], safeCount: number, allergyCount: number }}
 */
function rankMenuItems(menu, prefs) {
  var items = menu && Array.isArray(menu.items) ? menu.items : [];
  var ranked = items.map(function (item) {
    return scoreMenuItem(item, prefs);
  });
  ranked.sort(compareRank);

  var safeCount = 0;
  var allergyCount = 0;
  ranked.forEach(function (entry) {
    if (entry.allergyHit) {
      allergyCount += 1;
    } else {
      safeCount += 1;
    }
  });

  return { ranked: ranked, safeCount: safeCount, allergyCount: allergyCount };
}

/**
 * @param {object[]} ranked
 * @param {string[]} selectedIds
 */
function buildRecommendCards(ranked, selectedIds) {
  var selectedMap = {};
  var i;
  for (i = 0; i < (selectedIds || []).length; i++) {
    selectedMap[selectedIds[i]] = true;
  }

  return ranked.map(function (entry, index) {
    var item = entry.item;
    var selected = !!selectedMap[item.id];
    return {
      id: item.id,
      rank: index + 1,
      primaryLabel: item.primaryLabel || item.nameOriginal || '',
      secondaryLabel: item.secondaryLabel || '',
      showSecondary: item.displayMode === 'bilingual' && !!item.secondaryLabel,
      price: item.price || '',
      score: entry.score,
      scoreText: '推荐分 ' + entry.score,
      reasonsText: entry.reasons.length ? entry.reasons.join(' · ') : '基础分 0',
      allergyHit: entry.allergyHit,
      allergyWarning: entry.allergyHit
        ? '忌口风险：' + (entry.allergyKeyword || '可能含忌口成分')
        : '',
      selected: selected,
      selectedOn: selected,
      favoriteOn: !!item.favorite,
    };
  });
}

module.exports = {
  SCORE_FAVORITE: SCORE_FAVORITE,
  SCORE_TASTE_LIKE: SCORE_TASTE_LIKE,
  SCORE_TASTE_DISLIKE: SCORE_TASTE_DISLIKE,
  rankMenuItems: rankMenuItems,
  buildRecommendCards: buildRecommendCards,
  detectAllergyHit: detectAllergyHit,
  scoreMenuItem: scoreMenuItem,
};
