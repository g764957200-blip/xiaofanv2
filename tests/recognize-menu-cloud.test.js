const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  recognizeMenu,
  RECOGNIZE_FUNCTION_NAME,
} = require('../miniprogram/services/recognize-menu.js');

describe('recognizeMenu cloud path', () => {
  it('uploads images and calls recognizeMenu cloud function', async () => {
    /** @type {string[] | null} */
    var uploaded = null;
    /** @type {{ name: string, data: { fileIds: string[], languageHint: string } } | null} */
    var called = null;

    const result = await recognizeMenu({
      imagePaths: ['/tmp/a.jpg', '/tmp/b.jpg'],
      languageHint: 'en',
      forceStub: false,
      callFunction: async (args) => {
        called = {
          name: args.name,
          data: /** @type {{ fileIds: string[], languageHint: string }} */ (args.data),
        };
        return {
          result: {
            ok: true,
            data: {
              restaurantName: 'Cloud Bistro',
              items: [
                {
                  nameOriginal: 'Soup',
                  nameZh: '汤',
                  price: '9',
                  category: 'Starters',
                },
              ],
            },
          },
        };
      },
      uploadBatch: async (paths) => {
        uploaded = paths;
        return ['cloud://a', 'cloud://b'];
      },
    });

    assert.deepEqual(uploaded, ['/tmp/a.jpg', '/tmp/b.jpg']);
    assert.deepEqual(called, {
      name: RECOGNIZE_FUNCTION_NAME,
      data: {
        fileIds: ['cloud://a', 'cloud://b'],
        languageHint: 'en',
      },
    });
    assert.equal(result.ok, true);
    assert.ok(result.menu);
    assert.equal(result.menu.restaurantName, 'Cloud Bistro');
    assert.equal(result.menu.items[0].nameOriginal, 'Soup');
  });

  it('maps cloud function errors to readable failure', async () => {
    const result = await recognizeMenu({
      imagePaths: ['x.jpg'],
      languageHint: 'en',
      forceStub: false,
      uploadBatch: async () => ['cloud://x'],
      callFunction: async () => ({
        result: { ok: false, error: 'Missing cloud env var: DASHSCOPE_API_KEY' },
      }),
    });

    assert.equal(result.ok, false);
    assert.ok(result.message);
    assert.match(result.message, /识别失败/);
  });
});
