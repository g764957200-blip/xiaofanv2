const { httpPostJson } = require('./httpPostJson');
const { buildOcrStructPrompt } = require('./menuPrompt');

/** @type {typeof buildOcrStructPrompt} */
const buildPrompt = buildOcrStructPrompt;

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
 * @param {{ apiKey: string, model?: string, postJson?: typeof httpPostJson }} deps
 */
function createLlmClient(deps) {
  const model = deps.model || 'qwen-turbo';
  const postJson = deps.postJson || httpPostJson;

  return {
    /**
     * @param {string[]} ocrTexts
     * @param {string} languageHint
     */
    async parseMenu(ocrTexts, languageHint) {
      const response = await postJson(
        'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation',
        {
          Authorization: `Bearer ${deps.apiKey}`,
          'Content-Type': 'application/json',
        },
        {
          model,
          input: {
            messages: [
              {
                role: 'user',
                content: buildOcrStructPrompt(ocrTexts, languageHint),
              },
            ],
          },
          parameters: {
            result_format: 'message',
          },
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
