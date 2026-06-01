// @ts-nocheck
/**
 * Multi-language order card templates (polite / minimal) with toggles.
 */

var ORDER_LANGUAGES = [
  { id: 'en', label: '英语' },
  { id: 'ja', label: '日语' },
  { id: 'ko', label: '韩语' },
  { id: 'th', label: '泰语' },
  { id: 'fr', label: '法语' },
  { id: 'de', label: '德语' },
  { id: 'es', label: '西班牙语' },
  { id: 'it', label: '意大利语' },
  { id: 'vi', label: '越南语' },
  { id: 'zh', label: '中文' },
];

var LANGUAGE_LABELS = {
  en: '英语',
  ja: '日语',
  ko: '韩语',
  th: '泰语',
  fr: '法语',
  de: '德语',
  es: '西班牙语',
  it: '意大利语',
  vi: '越南语',
  zh: '中文',
};

/** @type {Record<string, { polite: object, minimal: object }>} */
var PHRASES = {
  en: {
    polite: {
      header: 'Hello! We would like to order for {{people}} people:',
      total: 'Total (approx.): ¥{{total}}',
      allergy: 'Please note — please avoid: {{list}}',
      thanks: 'Thank you!',
    },
    minimal: {
      header: 'Table for {{people}}',
      total: 'Total ~¥{{total}}',
      allergy: 'Avoid: {{list}}',
      thanks: '',
    },
  },
  zh: {
    polite: {
      header: '你好，我们 {{people}} 位，想点以下菜品：',
      total: '合计约 ¥{{total}}',
      allergy: '忌口说明：{{list}}',
      thanks: '谢谢！',
    },
    minimal: {
      header: '{{people}} 位点单',
      total: '合计 ¥{{total}}',
      allergy: '忌口：{{list}}',
      thanks: '',
    },
  },
  ja: {
    polite: {
      header: 'こんにちは。{{people}}名で以下をお願いします：',
      total: '合計（目安）¥{{total}}',
      allergy: 'アレルギー・避けたい食材：{{list}}',
      thanks: 'よろしくお願いします。',
    },
    minimal: {
      header: '{{people}}名',
      total: '合計 ¥{{total}}',
      allergy: '注意：{{list}}',
      thanks: '',
    },
  },
  ko: {
    polite: {
      header: '안녕하세요. {{people}}명입니다. 다음 메뉴로 주문하고 싶습니다:',
      total: '합계(약) ¥{{total}}',
      allergy: '피해야 할 음식: {{list}}',
      thanks: '감사합니다.',
    },
    minimal: {
      header: '{{people}}명',
      total: '합계 ¥{{total}}',
      allergy: '주의: {{list}}',
      thanks: '',
    },
  },
  th: {
    polite: {
      header: 'สวัสดีครับ/ค่ะ ขอสั่งอาหาร {{people}} ท่าน:',
      total: 'รวมประมาณ ¥{{total}}',
      allergy: 'หลีกเลี่ยง: {{list}}',
      thanks: 'ขอบคุณครับ/ค่ะ',
    },
    minimal: {
      header: '{{people}} ท่าน',
      total: 'รวม ¥{{total}}',
      allergy: 'หลีกเลี่ยง: {{list}}',
      thanks: '',
    },
  },
  fr: {
    polite: {
      header: 'Bonjour, nous sommes {{people}} personnes. Nous aimerions commander :',
      total: 'Total (env.) : ¥{{total}}',
      allergy: 'À éviter : {{list}}',
      thanks: 'Merci !',
    },
    minimal: {
      header: 'Table pour {{people}}',
      total: 'Total ¥{{total}}',
      allergy: 'Éviter : {{list}}',
      thanks: '',
    },
  },
  de: {
    polite: {
      header: 'Guten Tag, wir sind zu {{people}} Personen. Wir möchten bestellen:',
      total: 'Summe (ca.): ¥{{total}}',
      allergy: 'Bitte vermeiden: {{list}}',
      thanks: 'Danke!',
    },
    minimal: {
      header: '{{people}} Personen',
      total: 'Summe ¥{{total}}',
      allergy: 'Vermeiden: {{list}}',
      thanks: '',
    },
  },
  es: {
    polite: {
      header: 'Hola, somos {{people}} personas. Queremos pedir:',
      total: 'Total (aprox.): ¥{{total}}',
      allergy: 'Evitar: {{list}}',
      thanks: '¡Gracias!',
    },
    minimal: {
      header: 'Mesa para {{people}}',
      total: 'Total ¥{{total}}',
      allergy: 'Evitar: {{list}}',
      thanks: '',
    },
  },
  it: {
    polite: {
      header: 'Buongiorno, siamo in {{people}}. Vorremmo ordinare:',
      total: 'Totale (circa): ¥{{total}}',
      allergy: 'Da evitare: {{list}}',
      thanks: 'Grazie!',
    },
    minimal: {
      header: '{{people}} persone',
      total: 'Totale ¥{{total}}',
      allergy: 'Evitare: {{list}}',
      thanks: '',
    },
  },
  vi: {
    polite: {
      header: 'Xin chào, chúng tôi {{people}} người. Muốn gọi món:',
      total: 'Tổng (khoảng): ¥{{total}}',
      allergy: 'Tránh: {{list}}',
      thanks: 'Cảm ơn!',
    },
    minimal: {
      header: '{{people}} người',
      total: 'Tổng ¥{{total}}',
      allergy: 'Tránh: {{list}}',
      thanks: '',
    },
  },
};

var DEFAULT_ORDER_CARD_SETTINGS = {
  orderLanguage: null,
  cardStyle: 'polite',
  showTotal: true,
  showAllergy: true,
};

/** Preset allergy tags (Chinese UI) → waiter-facing wording per order language */
var ALLERGY_TRANSLATIONS = {
  en: {
    花生: 'peanuts',
    海鲜: 'seafood / shellfish',
    乳制品: 'dairy',
    麸质: 'gluten',
    不吃辣: 'no spicy food',
    不吃牛: 'no beef',
    不吃猪: 'no pork',
    酒精: 'no alcohol',
  },
  ja: {
    花生: 'ピーナッツ',
    海鲜: '魚介類・シーフード',
    乳制品: '乳製品',
    麸质: 'グルテン',
    不吃辣: '辛いもの不可',
    不吃牛: '牛肉不可',
    不吃猪: '豚肉不可',
    酒精: 'アルコール不可',
  },
  ko: {
    花生: '땅콩',
    海鲜: '해산물',
    乳制品: '유제품',
    麸质: '글루텐',
    不吃辣: '매운 음식 불가',
    不吃牛: '소고기 불가',
    不吃猪: '돼지고기 불가',
    酒精: '주류 불가',
  },
  th: {
    花生: 'ถั่วลิสง',
    海鲜: 'อาหารทะเล',
    乳制品: 'นมและผลิตภัณฑ์นม',
    麸质: 'กลูเตน',
    不吃辣: 'ไม่เผ็ด',
    不吃牛: 'ไม่เนื้อวัว',
    不吃猪: 'ไม่เนื้อหมู',
    酒精: 'ไม่แอลกอฮอล์',
  },
  fr: {
    花生: 'arachides',
    海鲜: 'fruits de mer',
    乳制品: 'produits laitiers',
    麸质: 'gluten',
    不吃辣: 'pas épicé',
    不吃牛: 'pas de bœuf',
    不吃猪: 'pas de porc',
    酒精: 'pas d alcool',
  },
  de: {
    花生: 'Erdnüsse',
    海鲜: 'Meeresfrüchte',
    乳制品: 'Milchprodukte',
    麸质: 'Gluten',
    不吃辣: 'nicht scharf',
    不吃牛: 'kein Rindfleisch',
    不吃猪: 'kein Schweinefleisch',
    酒精: 'kein Alkohol',
  },
  es: {
    花生: 'cacahuetes',
    海鲜: 'mariscos',
    乳制品: 'lácteos',
    麸质: 'gluten',
    不吃辣: 'sin picante',
    不吃牛: 'sin ternera',
    不吃猪: 'sin cerdo',
    酒精: 'sin alcohol',
  },
  it: {
    花生: 'arachidi',
    海鲜: 'frutti di mare',
    乳制品: 'latticini',
    麸质: 'glutine',
    不吃辣: 'non piccante',
    不吃牛: 'no manzo',
    不吃猪: 'no maiale',
    酒精: 'no alcol',
  },
  vi: {
    花生: 'đậu phộng',
    海鲜: 'hải sản',
    乳制品: 'sữa',
    麸质: 'gluten',
    不吃辣: 'không cay',
    不吃牛: 'không thịt bò',
    不吃猪: 'không thịt heo',
    酒精: 'không rượu',
  },
};

/**
 * @param {string} text
 */
function hasCjk(text) {
  return /[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(String(text || ''));
}

/**
 * @param {string} template
 * @param {Record<string, string|number>} vars
 */
function fillTemplate(template, vars) {
  return String(template).replace(/\{\{(\w+)\}\}/g, function (_m, key) {
    return vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : '';
  });
}

/**
 * @param {{ allergies?: string[], customAllergies?: string[] }} prefs
 */
function collectAllergyList(prefs) {
  var list = (prefs.allergies || []).concat(prefs.customAllergies || []);
  var out = [];
  var seen = {};
  list.forEach(function (tag) {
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
 * @param {string} tag
 * @param {string} orderLang
 */
function localizeAllergyTag(tag, orderLang) {
  if (orderLang === 'zh') {
    return tag;
  }
  var table = ALLERGY_TRANSLATIONS[orderLang] || ALLERGY_TRANSLATIONS.en;
  if (table[tag]) {
    return table[tag];
  }
  if (hasCjk(tag)) {
    return '';
  }
  return tag;
}

/**
 * @param {object} prefs
 * @param {string} orderLang
 */
function localizeAllergyList(prefs, orderLang) {
  return collectAllergyList(prefs)
    .map(function (tag) {
      return localizeAllergyTag(tag, orderLang);
    })
    .filter(Boolean);
}

/**
 * @param {object[]} items
 */
function sumItemPrices(items) {
  var total = 0;
  var hasAny = false;
  var i;
  for (i = 0; i < items.length; i++) {
    var raw = String(items[i].price || '').replace(/[^\d.]/g, '');
    var n = parseFloat(raw);
    if (!isNaN(n)) {
      total += n;
      hasAny = true;
    }
  }
  if (!hasAny) {
    return null;
  }
  return Math.round(total * 100) / 100;
}

/**
 * @param {object} item
 * @param {string} orderLang
 * @param {string} menuLang
 * @param {'polite'|'minimal'} style
 */
function formatItemLine(item, orderLang, menuLang, style) {
  var local = item.primaryLabel || item.nameOriginal || item.nameZh || '';
  var zh = item.nameZh || item.secondaryLabel || '';
  var original = item.nameOriginal || local;

  if (orderLang === 'zh') {
    return zh || local;
  }

  if (orderLang === menuLang) {
    if (hasCjk(local) && original && !hasCjk(original)) {
      return original;
    }
    return local;
  }

  var line = original || local;
  if (hasCjk(line)) {
    if (local && !hasCjk(local)) {
      line = local;
    } else if (original && !hasCjk(original)) {
      line = original;
    }
  }
  return line;
}

/**
 * @param {{ items?: object[] }} menu
 * @param {object} prefs
 * @param {string[]} selectedIds
 * @param {object[]|null} rankedEntries scored entries with .item
 */
function resolveOrderItems(menu, prefs, selectedIds, rankedEntries) {
  var items = menu && Array.isArray(menu.items) ? menu.items : [];
  var byId = {};
  var i;
  for (i = 0; i < items.length; i++) {
    byId[items[i].id] = items[i];
  }

  if (selectedIds && selectedIds.length) {
    var picked = [];
    for (i = 0; i < selectedIds.length; i++) {
      if (byId[selectedIds[i]]) {
        picked.push(byId[selectedIds[i]]);
      }
    }
    return picked;
  }

  var count = prefs && prefs.dishCount ? prefs.dishCount : 4;
  var out = [];
  if (rankedEntries && rankedEntries.length) {
    rankedEntries.forEach(function (entry) {
      if (!entry.allergyHit && out.length < count) {
        out.push(entry.item);
      }
    });
    rankedEntries.forEach(function (entry) {
      if (entry.allergyHit && out.length < count) {
        out.push(entry.item);
      }
    });
    return out;
  }
  return items.slice(0, count);
}

/**
 * @param {string} lang
 * @param {'polite'|'minimal'} style
 */
function getPhrases(lang, style) {
  var pack = PHRASES[lang] || PHRASES.en;
  return pack[style] || pack.polite;
}

/**
 * @param {object[]} items
 * @param {object} prefs
 * @param {string} orderLang
 * @param {string} menuLang
 * @param {'polite'|'minimal'} style
 * @param {boolean} showTotal
 * @param {boolean} showAllergy
 */
function renderOrderCardText(items, prefs, orderLang, menuLang, style, showTotal, showAllergy) {
  var phrases = getPhrases(orderLang, style);
  var lines = [];
  var people = prefs && prefs.peopleCount ? prefs.peopleCount : 2;

  lines.push(fillTemplate(phrases.header, { people: people }));

  var idx;
  for (idx = 0; idx < items.length; idx++) {
    lines.push(
      idx + 1 + '. ' + formatItemLine(items[idx], orderLang, menuLang, style)
    );
  }

  if (showTotal) {
    var total = sumItemPrices(items);
    if (total !== null) {
      lines.push(fillTemplate(phrases.total, { total: total }));
    }
  }

  if (showAllergy) {
    var allergyList = localizeAllergyList(prefs, orderLang);
    if (allergyList.length) {
      lines.push(
        fillTemplate(phrases.allergy, { list: allergyList.join(', ') })
      );
    }
  }

  if (phrases.thanks) {
    lines.push(phrases.thanks);
  }

  return lines.join('\n');
}

/**
 * @param {{ items?: object[], languageHint?: string, restaurantName?: string }} menu
 * @param {object} prefs
 * @param {string[]} selectedIds
 * @param {object} settings
 * @param {object[]|null} rankedEntries
 */
function buildOrderCardView(menu, prefs, selectedIds, settings, rankedEntries) {
  settings = settings || DEFAULT_ORDER_CARD_SETTINGS;
  var menuLang = (menu && menu.languageHint) || 'en';
  var orderLang = settings.orderLanguage || menuLang;
  var cardStyle = settings.cardStyle === 'minimal' ? 'minimal' : 'polite';
  var showTotal = settings.showTotal !== false;
  var showAllergy = settings.showAllergy !== false;

  var orderItems = resolveOrderItems(menu, prefs, selectedIds, rankedEntries);
  var politeText = renderOrderCardText(
    orderItems,
    prefs,
    orderLang,
    menuLang,
    'polite',
    showTotal,
    showAllergy
  );
  var minimalText = renderOrderCardText(
    orderItems,
    prefs,
    orderLang,
    menuLang,
    'minimal',
    showTotal,
    showAllergy
  );
  var activeText = cardStyle === 'minimal' ? minimalText : politeText;

  var previewLines = orderItems.map(function (item, index) {
    return {
      index: index + 1,
      label: formatItemLine(item, orderLang, menuLang, cardStyle),
      price: item.price ? '¥' + item.price : '',
    };
  });

  var totalAmount = sumItemPrices(orderItems);

  return {
    orderRestaurantName: (menu && menu.restaurantName) || '未命名餐厅',
    orderLanguage: orderLang,
    orderLanguageLabel: LANGUAGE_LABELS[orderLang] || orderLang,
    orderMenuLanguageLabel: LANGUAGE_LABELS[menuLang] || menuLang,
    orderLanguageOptions: ORDER_LANGUAGES.map(function (lang) {
      return {
        id: lang.id,
        label: lang.label,
        active: lang.id === orderLang,
      };
    }),
    orderCardStyle: cardStyle,
    orderPoliteActive: cardStyle === 'polite',
    orderMinimalActive: cardStyle === 'minimal',
    orderShowTotal: showTotal,
    orderShowAllergy: showAllergy,
    orderShowTotalOn: showTotal,
    orderShowAllergyOn: showAllergy,
    orderItemCount: orderItems.length,
    orderPreviewLines: previewLines,
    orderTotalText: totalAmount !== null ? '¥' + totalAmount : '',
    orderHasTotal: totalAmount !== null,
    orderPoliteText: politeText,
    orderMinimalText: minimalText,
    orderCardText: activeText,
    orderSkippedRecommend: !!settings.skippedRecommend,
    orderSourceHint: settings.skippedRecommend
      ? '已跳过推荐，按默认策略选取 ' + orderItems.length + ' 道菜'
      : '来自你的推荐选择 · ' + orderItems.length + ' 道菜',
  };
}

module.exports = {
  ORDER_LANGUAGES: ORDER_LANGUAGES,
  LANGUAGE_LABELS: LANGUAGE_LABELS,
  DEFAULT_ORDER_CARD_SETTINGS: DEFAULT_ORDER_CARD_SETTINGS,
  resolveOrderItems: resolveOrderItems,
  renderOrderCardText: renderOrderCardText,
  buildOrderCardView: buildOrderCardView,
  formatItemLine: formatItemLine,
  localizeAllergyList: localizeAllergyList,
  hasCjk: hasCjk,
  sumItemPrices: sumItemPrices,
};
