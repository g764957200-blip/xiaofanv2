const { parseMenuResult } = require('./menuParser');
const { getErrorMessage } = require('./errorMessage');

/**
 * @typedef {{
 *   recognize(fileId: string): Promise<string>,
 * }} OcrClient
 * @typedef {{
 *   parseMenu(ocrTexts: string[], languageHint: string): Promise<unknown>,
 * }} LlmClient
 * @typedef {{
 *   deleteBatch(fileIds: string[]): Promise<void>,
 * }} CloudStorageDeleter
 */

const DEFAULT_MAX_ATTEMPTS = 2;

/**
 * @typedef {import('./menuParser').MenuPayloadV2} MenuPayloadV2
 * @typedef {{ ok: true, data: MenuPayloadV2 } | { ok: false, error: string }} RecognitionResult
 */

/**
 * @param {() => Promise<T>} fn
 * @param {number} maxAttempts
 * @param {string} fallbackError
 * @returns {Promise<{ ok: true, value: T } | { ok: false, error: string }>}
 * @template T
 */
async function retryAsync(fn, maxAttempts, fallbackError) {
  /** @type {string | undefined} */
  let lastError;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      return { ok: true, value: await fn() };
    } catch (err) {
      lastError = getErrorMessage(err);
    }
  }

  return { ok: false, error: lastError ?? fallbackError };
}

/**
 * @param {() => Promise<RecognitionResult>} fn
 * @param {number} maxAttempts
 * @returns {Promise<RecognitionResult>}
 */
async function runWithRetries(fn, maxAttempts) {
  const result = await retryAsync(fn, maxAttempts, 'Recognition failed');
  if (result.ok) {
    return result.value;
  }
  return { ok: false, error: result.error };
}

/**
 * @param {string[]} fileIds
 * @param {OcrClient} ocrClient
 * @returns {Promise<string[]>}
 */
async function recognizeAllOcr(fileIds, ocrClient) {
  return Promise.all(fileIds.map((fileId) => recognizeOneOcr(fileId, ocrClient)));
}

/**
 * @param {string} fileId
 * @param {OcrClient} ocrClient
 * @param {number} [maxAttempts]
 * @returns {Promise<string>}
 */
async function recognizeOneOcr(fileId, ocrClient, maxAttempts = DEFAULT_MAX_ATTEMPTS) {
  const result = await retryAsync(
    () => ocrClient.recognize(fileId),
    maxAttempts,
    'OCR failed'
  );
  if (result.ok) {
    return result.value;
  }
  throw new Error(result.error);
}

/**
 * @param {string[]} fileIds
 * @param {string[]} ocrTexts
 * @param {string} languageHint
 * @param {{
 *   llmClient: LlmClient,
 *   cloudStorage: CloudStorageDeleter,
 * }} deps
 * @returns {Promise<RecognitionResult>}
 */
async function attemptParseFromOcr(fileIds, ocrTexts, languageHint, deps) {
  const { llmClient, cloudStorage } = deps;
  const llmRaw = await llmClient.parseMenu(ocrTexts, languageHint);
  const parsed = parseMenuResult(llmRaw);
  if (!parsed.ok) {
    throw new Error(parsed.error);
  }

  await cloudStorage.deleteBatch(fileIds);
  return { ok: true, data: parsed.data };
}

/**
 * @param {string[]} fileIds
 * @param {string[]} ocrTexts
 * @param {string} languageHint
 * @param {{
 *   llmClient: LlmClient,
 *   cloudStorage: CloudStorageDeleter,
 *   maxAttempts?: number,
 * }} deps
 * @returns {Promise<RecognitionResult>}
 */
async function runParseFromOcr(fileIds, ocrTexts, languageHint, deps) {
  const maxAttempts = deps.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
  return runWithRetries(
    () => attemptParseFromOcr(fileIds, ocrTexts, languageHint, deps),
    maxAttempts
  );
}

/**
 * @param {string[]} fileIds
 * @param {string} languageHint
 * @param {{
 *   ocrClient: OcrClient,
 *   llmClient: LlmClient,
 *   cloudStorage: CloudStorageDeleter,
 *   maxAttempts?: number,
 * }} deps
 * @returns {Promise<RecognitionResult>}
 */
async function runRecognition(fileIds, languageHint, deps) {
  const { ocrClient } = deps;
  const maxAttempts = deps.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;

  return runWithRetries(async () => {
    const ocrTexts = await recognizeAllOcr(fileIds, ocrClient);
    return runParseFromOcr(fileIds, ocrTexts, languageHint, deps);
  }, maxAttempts);
}

module.exports = {
  recognizeAllOcr,
  recognizeOneOcr,
  runParseFromOcr,
  runRecognition,
};
