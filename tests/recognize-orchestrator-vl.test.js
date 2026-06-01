const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { runRecognitionViaVl } = require('../cloudfunctions/recognizeMenu/lib/recognizeOrchestrator');

describe('runRecognitionViaVl', () => {
  it('returns parsed menu and deletes cloud files on success', async () => {
    /** @type {string[]} */
    const deleted = [];

    const result = await runRecognitionViaVl(
      ['f1', 'f2'],
      'en',
      {
        vlClient: {
          parseMenuFromImages: async (fileIds, languageHint) => {
            assert.deepEqual(fileIds, ['f1', 'f2']);
            assert.equal(languageHint, 'en');
            return JSON.stringify({
              restaurantName: 'Cafe',
              items: [{ nameOriginal: 'Tea', nameZh: '茶' }],
            });
          },
        },
        cloudStorage: {
          deleteBatch: async (fileIds) => {
            deleted.push(...fileIds);
          },
        },
      }
    );

    assert.equal(result.ok, true);
    assert.equal(result.data.restaurantName, 'Cafe');
    assert.deepEqual(deleted, ['f1', 'f2']);
  });
});
