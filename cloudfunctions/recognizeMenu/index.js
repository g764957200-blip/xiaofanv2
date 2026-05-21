const cloud = require('wx-server-sdk');
const { runRecognition } = require('./lib/recognizeOrchestrator');
const { createOcrClient } = require('./lib/ocrClient');
const { createLlmClient } = require('./lib/llmClient');
const { getErrorMessage } = require('./lib/errorMessage');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing cloud env var: ${name}`);
  }
  return value;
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

function createRecognitionDeps() {
  return {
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

/**
 * One-shot recognizeMenu: OCR all images then LLM structure.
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
    return runRecognition(fileIds, languageHint, deps);
  } catch (err) {
    const message = getErrorMessage(err);
    console.error('recognizeMenu failed:', message);
    return { ok: false, error: message };
  }
};
