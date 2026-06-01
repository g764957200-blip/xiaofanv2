const MENU_JSON_SCHEMA_HINT = `{
  "restaurantName": "string (optional, from menu header if visible)",
  "items": [
    {
      "nameOriginal": "string",
      "nameZh": "string",
      "price": "string (optional, as printed on menu)",
      "category": "string (optional section name)"
    }
  ]
}`;

const LANGUAGE_LABELS = {
  en: 'English',
  ja: 'Japanese',
  ko: 'Korean',
  th: 'Thai',
  fr: 'French',
  de: 'German',
  es: 'Spanish',
  it: 'Italian',
  vi: 'Vietnamese',
  zh: 'Chinese',
};

/**
 * @param {string} languageHint
 */
function languageLabel(languageHint) {
  return Object.prototype.hasOwnProperty.call(LANGUAGE_LABELS, languageHint)
    ? LANGUAGE_LABELS[/** @type {keyof typeof LANGUAGE_LABELS} */ (languageHint)]
    : languageHint;
}

/**
 * @param {string[]} ocrTexts
 * @param {string} languageHint
 */
function buildOcrStructPrompt(ocrTexts, languageHint) {
  const merged = ocrTexts
    .map((text, index) => `--- Page ${index + 1} ---\n${text}`)
    .join('\n\n');
  const langLabel = languageLabel(languageHint);

  return [
    'You structure restaurant menu OCR text into JSON for a Chinese diner mini program.',
    `The user selected menu language hint: ${languageHint} (${langLabel}).`,
    'Return ONLY valid JSON matching this schema (no markdown):',
    MENU_JSON_SCHEMA_HINT,
    'Rules:',
    '- nameOriginal: dish name as printed on the menu.',
    '- nameZh: concise Chinese translation for ordering.',
    '- price: copy printed price text when visible; omit if missing.',
    '- category: section heading when obvious (e.g. 热菜, Appetizers).',
    '',
    'OCR text:',
    merged,
  ].join('\n');
}

/**
 * @param {string} languageHint
 * @param {number} pageCount
 */
function buildVisionStructPrompt(languageHint, pageCount) {
  const langLabel = languageLabel(languageHint);
  const pages =
    pageCount > 1
      ? `There are ${pageCount} menu photos (pages) in order; merge them into one menu.`
      : 'There is one menu photo.';

  return [
    'You read restaurant menu photos and output structured JSON for a Chinese diner mini program.',
    pages,
    `The user selected menu language hint: ${languageHint} (${langLabel}).`,
    'Return ONLY valid JSON matching this schema (no markdown, no explanation):',
    MENU_JSON_SCHEMA_HINT,
    'Rules:',
    '- Read all visible dishes from every image.',
    '- nameOriginal: dish name as printed on the menu.',
    '- nameZh: concise Chinese translation for ordering.',
    '- price: copy printed price text when visible; omit if missing.',
    '- category: section heading when obvious (e.g. 热菜, Appetizers).',
    '- restaurantName: shop name from header/logo when visible; else empty string.',
  ].join('\n');
}

module.exports = {
  MENU_JSON_SCHEMA_HINT,
  LANGUAGE_LABELS,
  buildOcrStructPrompt,
  buildVisionStructPrompt,
};
