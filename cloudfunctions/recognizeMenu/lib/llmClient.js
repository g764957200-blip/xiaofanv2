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
 * @param {string[]} ocrTexts
 * @param {string} languageHint
 */
function buildPrompt(ocrTexts, languageHint) {
  const merged = ocrTexts
    .map((text, index) => `--- Page ${index + 1} ---\n${text}`)
    .join('\n\n');
  const langLabel =
    Object.prototype.hasOwnProperty.call(LANGUAGE_LABELS, languageHint)
      ? LANGUAGE_LABELS[/** @type {keyof typeof LANGUAGE_LABELS} */ (languageHint)]
      : languageHint;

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
 * @param {unknown} payload
 * @returns {string}
 */
function extractGenerationText(payload) {
  const body = /** @type {{ output?: { choices?: { message?: { content?: string } }[], text?: string } }} */ (
    payload
  );
  const content =
    body.output?.choices?.[0]?.message?.content ?? body.output?.text ?? '';

  if (!content || typeof content !== 'string') {
    throw new Error('LLM returned empty content');
  }

  return content;
}

/** @param {string} content */
function unwrapJsonFence(content) {
  const trimmed = content.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) {
    return fenced[1].trim();
  }
  return trimmed;
}

/**
 * @param {{ apiKey: string, model?: string, fetchImpl?: typeof fetch }} deps
 */
function createLlmClient(deps) {
  const model = deps.model || 'qwen-turbo';
  const fetchImpl = deps.fetchImpl || fetch;

  return {
    /**
     * @param {string[]} ocrTexts
     * @param {string} languageHint
     */
    async parseMenu(ocrTexts, languageHint) {
      const response = await fetchImpl(
        'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${deps.apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
            input: {
              messages: [
                {
                  role: 'user',
                  content: buildPrompt(ocrTexts, languageHint),
                },
              ],
            },
            parameters: {
              result_format: 'message',
            },
          }),
        }
      );

      if (!response.ok) {
        const body = await response.text();
        throw new Error(`LLM request failed (${response.status}): ${body}`);
      }

      const payload = await response.json();
      return unwrapJsonFence(extractGenerationText(payload));
    },
  };
}

module.exports = { createLlmClient, buildPrompt };
