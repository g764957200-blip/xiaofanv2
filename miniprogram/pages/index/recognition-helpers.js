// @ts-nocheck
/** Shared recognition rules (Node-testable; index page requires same directory). */

var COST_WARN_YUAN = 0.03;
var COST_BLOCK_YUAN = 0.05;
var CACHE_TTL_MS = 12 * 60 * 60 * 1000;
var RECOGNITION_CACHE_KEY = 'recognitionResultCache';

/** ~1.2 分/张 + 1.5 分基础（对齐 PRD 3/5 分档） */
function estimateRecognitionCostYuan(imageCount) {
  var n = Math.max(0, Number(imageCount) || 0);
  return Math.round((0.015 + n * 0.012) * 1000) / 1000;
}

/**
 * @param {number} imageCount
 * @returns {{ level: 'ok'|'warn'|'block', estimatedYuan: number, message?: string, suggestion?: string }}
 */
function getCostGate(imageCount) {
  var estimatedYuan = estimateRecognitionCostYuan(imageCount);
  if (estimatedYuan > COST_BLOCK_YUAN) {
    return {
      level: 'block',
      estimatedYuan: estimatedYuan,
      message:
        '预计识别费用约 ¥' +
        estimatedYuan.toFixed(2) +
        '，已超过 ¥' +
        COST_BLOCK_YUAN.toFixed(2) + ' 上限',
      suggestion: '请删除部分菜单照片后再试（不会自动删图）',
    };
  }
  if (estimatedYuan > COST_WARN_YUAN) {
    return {
      level: 'warn',
      estimatedYuan: estimatedYuan,
      message:
        '预计识别费用约 ¥' +
        estimatedYuan.toFixed(2) +
        '，已超过 ¥' +
        COST_WARN_YUAN.toFixed(2) + ' 提示线',
      suggestion: '可继续识别，或自行减少图片张数以降低费用',
    };
  }
  return { level: 'ok', estimatedYuan: estimatedYuan };
}

/**
 * @param {string[]} imagePaths
 * @param {string} languageHint
 */
function buildCacheKey(imagePaths, languageHint) {
  return (languageHint || '') + '::' + (imagePaths || []).join('|');
}

/**
 * @param {{ savedAt: number, menu: object } | null} entry
 * @param {number} [nowMs]
 */
function isCacheFresh(entry, nowMs) {
  if (!entry || !entry.savedAt || !entry.menu) {
    return false;
  }
  var now = nowMs != null ? nowMs : Date.now();
  return now - entry.savedAt < CACHE_TTL_MS;
}

/**
 * @param {string} message
 */
function shouldAutoRetry(message) {
  var msg = message || '';
  return /timeout|network|ECONN|不稳定|重试/i.test(msg);
}

module.exports = {
  COST_WARN_YUAN: COST_WARN_YUAN,
  COST_BLOCK_YUAN: COST_BLOCK_YUAN,
  CACHE_TTL_MS: CACHE_TTL_MS,
  RECOGNITION_CACHE_KEY: RECOGNITION_CACHE_KEY,
  estimateRecognitionCostYuan: estimateRecognitionCostYuan,
  getCostGate: getCostGate,
  buildCacheKey: buildCacheKey,
  isCacheFresh: isCacheFresh,
  shouldAutoRetry: shouldAutoRetry,
};
