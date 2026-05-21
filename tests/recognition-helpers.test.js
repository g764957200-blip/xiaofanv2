const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  getCostGate,
  buildCacheKey,
  isCacheFresh,
  shouldAutoRetry,
  CACHE_TTL_MS,
} = require('../miniprogram/pages/index/recognition-helpers.js');

describe('recognition cost gate', () => {
  it('allows low image count', () => {
    const gate = getCostGate(1);
    assert.equal(gate.level, 'ok');
  });

  it('warns above 0.03 yuan', () => {
    const gate = getCostGate(2);
    assert.equal(gate.level, 'warn');
  });

  it('blocks above 0.05 yuan', () => {
    const gate = getCostGate(4);
    assert.equal(gate.level, 'block');
    assert.ok(gate.message);
    assert.match(gate.message, /0\.05/);
  });
});

describe('recognition cache', () => {
  it('builds stable cache keys', () => {
    assert.equal(
      buildCacheKey(['a.jpg', 'b.jpg'], 'en'),
      buildCacheKey(['a.jpg', 'b.jpg'], 'en')
    );
  });

  it('expires after 12 hours', () => {
    const now = Date.now();
    assert.equal(
      isCacheFresh({ savedAt: now - CACHE_TTL_MS + 1000, menu: { items: [] } }, now),
      true
    );
    assert.equal(
      isCacheFresh({ savedAt: now - CACHE_TTL_MS - 1, menu: { items: [] } }, now),
      false
    );
  });
});

describe('recognition retry', () => {
  it('retries on timeout-like errors', () => {
    assert.equal(shouldAutoRetry('network timeout'), true);
    assert.equal(shouldAutoRetry('识别失败：权限不足'), false);
  });
});
