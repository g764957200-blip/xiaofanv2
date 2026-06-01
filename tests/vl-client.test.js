const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  buildVisionStructPrompt,
} = require('../cloudfunctions/recognizeMenu/lib/menuPrompt');
const {
  createVlClient,
  extractVlGenerationText,
} = require('../cloudfunctions/recognizeMenu/lib/vlClient');
const { parseMenuResult } = require('../cloudfunctions/recognizeMenu/lib/menuParser');

describe('Qwen-VL recognizeMenu client', () => {
  it('buildVisionStructPrompt includes language hint and page count', () => {
    const prompt = buildVisionStructPrompt('ja', 2);
    assert.match(prompt, /language hint: ja/);
    assert.match(prompt, /Japanese/);
    assert.match(prompt, /2 menu photos/);
  });

  it('extractVlGenerationText reads array content from VL response', () => {
    const text = extractVlGenerationText({
      output: {
        choices: [
          {
            message: {
              content: [{ text: '{"restaurantName":"","items":[]}' }],
            },
          },
        ],
      },
    });
    assert.match(text, /"items"/);
  });

  it('parseMenuFromImages posts multimodal request with base64 images', async () => {
    /** @type {unknown[]} */
    const bodies = [];
    const fakeBuffer = Buffer.from('fake-image');

    const vlClient = createVlClient({
      cloud: {
        downloadFile: async ({ fileID }) => {
          assert.equal(fileID, 'cloud://a.jpg');
          return { fileContent: fakeBuffer };
        },
      },
      apiKey: 'test-key',
      model: 'qwen-vl-plus',
      postJson: async (_url, _headers, body) => {
        bodies.push(body);
        return {
          ok: true,
          status: 200,
          text: async () => '',
          json: async () => ({
            output: {
              choices: [
                {
                  message: {
                    content: [
                      {
                        text: JSON.stringify({
                          restaurantName: 'Test Bistro',
                          items: [
                            {
                              nameOriginal: 'Ramen',
                              nameZh: '拉面',
                              price: '800',
                            },
                          ],
                        }),
                      },
                    ],
                  },
                },
              ],
            },
          }),
        };
      },
    });

    const raw = await vlClient.parseMenuFromImages(['cloud://a.jpg'], 'ja');
    const parsed = parseMenuResult(raw);

    assert.equal(parsed.ok, true);
    assert.equal(parsed.data.restaurantName, 'Test Bistro');
    assert.equal(parsed.data.items[0].nameZh, '拉面');

    const request = /** @type {{ model: string, input: { messages: { content: unknown[] }[] } }} */ (
      bodies[0]
    );
    assert.equal(request.model, 'qwen-vl-plus');
    const content = request.input.messages[0].content;
    assert.equal(content.length, 2);
    assert.match(/** @type {{ image: string }} */ (content[0]).image, /^data:image\/jpeg;base64,/);
    assert.match(/** @type {{ text: string }} */ (content[1]).text, /language hint: ja/);
  });
});
