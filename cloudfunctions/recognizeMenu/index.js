const cloud = require('wx-server-sdk');
const { runRecognition, runRecognitionViaVl } = require('./lib/recognizeOrchestrator');
const { createOcrClient } = require('./lib/ocrClient');
const { createLlmClient } = require('./lib/llmClient');
const { createVlClient } = require('./lib/vlClient');
const { getErrorMessage } = require('./lib/errorMessage');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing cloud env var: ${name}`);
  }
  return value;
}

/** @returns {'vl' | 'ocr'} */
function getRecognitionMode() {
  const raw = (process.env.RECOGNITION_MODE || 'vl').toLowerCase();
  return raw === 'ocr' ? 'ocr' : 'vl';
}

function createCloudStorageDeleter() {
  return {
    /** @param {string[]} fileIds */
    async deleteBatch(fileIds) {
      if (!fileIds.length) {
        return;
      }
      await cloud.deleteFile({ fileList: fileIds });
    },
  };
}

function createVlRecognitionDeps() {
  return {
    mode: /** @type {'vl'} */ ('vl'),
    vlClient: createVlClient({
      cloud,
      apiKey: requireEnv('DASHSCOPE_API_KEY'),
      model: process.env.VL_MODEL || undefined,
    }),
    cloudStorage: createCloudStorageDeleter(),
  };
}

function createOcrRecognitionDeps() {
  return {
    mode: /** @type {'ocr'} */ ('ocr'),
    ocrClient: createOcrClient({
      cloud,
      secretId: requireEnv('TENCENT_SECRET_ID'),
      secretKey: requireEnv('TENCENT_SECRET_KEY'),
    }),
    llmClient: createLlmClient({
      apiKey: requireEnv('DASHSCOPE_API_KEY'),
    }),
    cloudStorage: createCloudStorageDeleter(),
  };
}

function createRecognitionDeps() {
  if (getRecognitionMode() === 'ocr') {
    return createOcrRecognitionDeps();
  }
  return createVlRecognitionDeps();
}

/**
 * recognizeMenu: default Qwen-VL multimodal; set RECOGNITION_MODE=ocr for legacy path.
 * @param {{ fileIds?: string[], languageHint?: string }} event
 */
exports.main = async (event) => {
  const fileIds = Array.isArray(event?.fileIds) ? event.fileIds : [];
  const languageHint =
    typeof event?.languageHint === 'string' && event.languageHint.trim()
      ? event.languageHint.trim()
      : 'en';

  if (!fileIds.length) {
    return { ok: false, error: 'fileIds is required' };
  }

  try {
    const deps = createRecognitionDeps();
    if (deps.mode === 'vl') {
      return runRecognitionViaVl(fileIds, languageHint, deps);
    }
    return runRecognition(fileIds, languageHint, deps);
  } catch (err) {
    const message = getErrorMessage(err);
    console.error('recognizeMenu failed:', message);
    return { ok: false, error: message };
  }
};
