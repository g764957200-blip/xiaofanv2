// @ts-nocheck
var { normalizeMenu } = require('./menu-normalizer.js');

function mapError(err) {
  var msg = err && err.message ? String(err.message) : '未知错误';
  if (/timeout|network|ECONN/i.test(msg)) {
    return {
      message: '识别失败：网络不稳定，请稍后重试',
      suggestion: '请检查网络后重新拍摄菜单，或稍少几张图片再试',
    };
  }
  return {
    message: '识别失败：' + msg,
    suggestion: '请确保菜单清晰、光线充足后重新拍摄',
  };
}

async function defaultOcr(imagePaths) {
  return {
    pages: imagePaths.map(function (path, i) {
      return { lines: ['[stub] page ' + (i + 1) + ' from ' + path] };
    }),
  };
}

async function defaultLlm({ pages, languageHint }) {
  var items = [];
  pages.forEach(function (page, pi) {
    page.lines.forEach(function (line, li) {
      var suffix = pi + '-' + li;
      if (languageHint === 'zh') {
        items.push({
          nameOriginal: '示例菜' + suffix,
          nameZh: '示例菜' + suffix,
          price: '38',
          category: pi === 0 ? '热菜' : '',
        });
      } else {
        items.push({
          nameOriginal: 'Sample dish ' + suffix,
          nameZh: '示例菜' + suffix,
          price: String(10 + pi + li),
          category: pi === 0 ? 'Main' : '',
        });
      }
    });
  });
  return {
    restaurantName: languageHint === 'zh' ? '演示餐厅' : 'Demo Bistro',
    items: items,
  };
}

/**
 * @param {{
 *   imagePaths: string[],
 *   languageHint: string,
 *   ocrFn?: (paths: string[]) => Promise<{ pages: Array<{ lines: string[] }> }>,
 *   llmFn?: (args: { pages: Array<{ lines: string[] }>, languageHint: string }) => Promise<{ restaurantName?: string, items: object[] }>,
 * }} options
 */
async function recognizeMenu(options) {
  var imagePaths = options.imagePaths || [];
  var languageHint = options.languageHint || 'en';
  var ocrFn = options.ocrFn || defaultOcr;
  var llmFn = options.llmFn || defaultLlm;

  if (!imagePaths.length) {
    return {
      ok: false,
      code: 'no_images',
      message: '请先添加菜单照片',
      suggestion: '返回首页添加至少一张菜单图片',
    };
  }

  if (!languageHint) {
    return {
      ok: false,
      code: 'no_language',
      message: '请先选择菜单语言',
      suggestion: '返回首页选择菜单主要书写语言',
    };
  }

  try {
    var ocrResult = await ocrFn(imagePaths);
    var llmResult = await llmFn({
      pages: ocrResult.pages || [],
      languageHint: languageHint,
    });
    var menu = normalizeMenu(
      {
        restaurantName: llmResult.restaurantName,
        items: llmResult.items || [],
      },
      languageHint
    );
    return { ok: true, menu: menu };
  } catch (err) {
    var mapped = mapError(err);
    return {
      ok: false,
      code: 'recognition_failed',
      message: mapped.message,
      suggestion: mapped.suggestion,
    };
  }
}

module.exports = {
  recognizeMenu: recognizeMenu,
  defaultOcr: defaultOcr,
  defaultLlm: defaultLlm,
};
