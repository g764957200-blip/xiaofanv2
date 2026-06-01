const { httpPostJson } = require('./httpPostJson');
const { buildVisionStructPrompt } = require('./menuPrompt');

const VL_ENDPOINT =
  'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation';

/**
 * @param {unknown} payload
 * @returns {string}
 */
function extractVlGenerationText(payload) {
  const body = /** @type {{ output?: { choices?: { message?: { content?: unknown } }[] } }} */ (
    payload
  );
  const content = body.output?.choices?.[0]?.message?.content;

  if (Array.isArray(content)) {
    for (let i = 0; i < content.length; i += 1) {
      const part = /** @type {{ text?: string }} */ (content[i]);
      if (part && typeof part.text === 'string' && part.text.trim()) {
        return part.text;
      }
    }
  }

  if (typeof content === 'string' && content.trim()) {
    return content;
  }

  throw new Error('VL model returned empty content');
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
 * @param {Buffer} buffer
 * @returns {string}
 */
function toDataImageUri(buffer) {
  return `data:image/jpeg;base64,${buffer.toString('base64')}`;
}

/**
 * @param {{
 *   cloud: { downloadFile(options: { fileID: string }): Promise<{ fileContent: Buffer }> },
 *   apiKey: string,
 *   model?: string,
 *   postJson?: typeof httpPostJson,
 * }} deps
 */
function createVlClient(deps) {
  const model = deps.model || 'qwen-vl-plus';
  const postJson = deps.postJson || httpPostJson;

  return {
    /**
     * One-shot menu struct from cloud file IDs (base64 images, no Tencent OCR).
     * @param {string[]} fileIds
     * @param {string} languageHint
     */
    async parseMenuFromImages(fileIds, languageHint) {
      const downloads = await Promise.all(
        fileIds.map((fileId) => deps.cloud.downloadFile({ fileID: fileId }))
      );

      /** @type {({ image: string } | { text: string })[]} */
      const content = downloads.map((item) => ({
        image: toDataImageUri(item.fileContent),
      }));
      content.push({ text: buildVisionStructPrompt(languageHint, fileIds.length) });

      const response = await postJson(
        VL_ENDPOINT,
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
                content,
              },
            ],
          },
        }
      );

      if (!response.ok) {
        const body = await response.text();
        throw new Error(`VL request failed (${response.status}): ${body}`);
      }

      const payload = await response.json();
      return unwrapJsonFence(extractVlGenerationText(payload));
    },
  };
}

module.exports = {
  createVlClient,
  extractVlGenerationText,
  unwrapJsonFence,
  buildVisionStructPrompt,
  VL_ENDPOINT,
};
