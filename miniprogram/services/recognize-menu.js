// @ts-nocheck
var { normalizeMenu } = require('./menu-normalizer.js');

var RECOGNIZE_FUNCTION_NAME = 'recognizeMenu';

function readCloudSettings() {
  var local = {};
  try {
    local = require('./cloud.local.js');
  } catch (e) {
    /* miniprogram/services/cloud.local.js */
  }
  return {
    useStubRecognition:
      local.useStubRecognition !== undefined ? !!local.useStubRecognition : true,
  };
}

function uploadImagesToCloud(localPaths, cloud) {
  var fileIds = [];
  var chain = Promise.resolve();
  localPaths.forEach(function (localPath, index) {
    chain = chain.then(function () {
      return cloud
        .uploadFile({
          cloudPath: 'menu-uploads/' + Date.now() + '_' + index + '.jpg',
          filePath: localPath,
        })
        .then(function (res) {
          fileIds.push(res.fileID);
        });
    });
  });
  return chain.then(function () {
    return fileIds;
  });
}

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

function canUseCloud(deps) {
  if (deps && deps.forceStub) {
    return false;
  }
  if (deps && deps.callFunction && deps.uploadBatch) {
    return true;
  }
  if (readCloudSettings().useStubRecognition) {
    return false;
  }
  if (typeof wx === 'undefined' || !wx.cloud) {
    return false;
  }
  return true;
}

/**
 * @param {string[]} imagePaths
 * @param {string} languageHint
 * @param {{
 *   callFunction?: (args: { name: string, data: object }) => Promise<{ result: object }>,
 *   uploadBatch?: (paths: string[]) => Promise<string[]>,
 * }} deps
 */
async function recognizeViaCloud(imagePaths, languageHint, deps) {
  var callFunction =
    deps.callFunction ||
    function (args) {
      return wx.cloud.callFunction(args);
    };
  var uploadBatch =
    deps.uploadBatch ||
    function (paths) {
      return uploadImagesToCloud(paths, wx.cloud);
    };

  var fileIds = await uploadBatch(imagePaths);
  var response = await callFunction({
    name: RECOGNIZE_FUNCTION_NAME,
    data: {
      fileIds: fileIds,
      languageHint: languageHint,
    },
  });
  var result = response && response.result;
  if (!result || !result.ok) {
    throw new Error(
      (result && (result.error || result.message)) || '识别失败，请稍后重试'
    );
  }
  return result.data;
}

/**
 * @param {{
 *   imagePaths: string[],
 *   languageHint: string,
 *   ocrFn?: (paths: string[]) => Promise<{ pages: Array<{ lines: string[] }> }>,
 *   llmFn?: (args: { pages: Array<{ lines: string[] }>, languageHint: string }) => Promise<{ restaurantName?: string, items: object[] }>,
 *   callFunction?: (args: { name: string, data: object }) => Promise<{ result: object }>,
 *   uploadBatch?: (paths: string[]) => Promise<string[]>,
 *   forceStub?: boolean,
 * }} options
 */
async function recognizeMenu(options) {
  var imagePaths = options.imagePaths || [];
  var languageHint = options.languageHint || 'en';
  var ocrFn = options.ocrFn;
  var llmFn = options.llmFn;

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
    var rawMenu;
    if (ocrFn && llmFn) {
      var ocrResult = await ocrFn(imagePaths);
      var llmResult = await llmFn({
        pages: ocrResult.pages || [],
        languageHint: languageHint,
      });
      rawMenu = {
        restaurantName: llmResult.restaurantName,
        items: llmResult.items || [],
      };
    } else if (canUseCloud(options)) {
      rawMenu = await recognizeViaCloud(imagePaths, languageHint, options);
    } else if (readCloudSettings().useStubRecognition || typeof wx === 'undefined') {
      var stubOcr = ocrFn || defaultOcr;
      var stubLlm = llmFn || defaultLlm;
      var stubOcrResult = await stubOcr(imagePaths);
      var stubLlmResult = await stubLlm({
        pages: stubOcrResult.pages || [],
        languageHint: languageHint,
      });
      rawMenu = {
        restaurantName: stubLlmResult.restaurantName,
        items: stubLlmResult.items || [],
      };
    } else {
      return {
        ok: false,
        code: 'cloud_not_configured',
        message: '识别服务未配置',
        suggestion:
          '请在 miniprogram/services/cloud.local.js 配置云环境，或开启 useStubRecognition 进行演示',
      };
    }

    var menu = normalizeMenu(rawMenu, languageHint);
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
  recognizeViaCloud: recognizeViaCloud,
  defaultOcr: defaultOcr,
  defaultLlm: defaultLlm,
  RECOGNIZE_FUNCTION_NAME: RECOGNIZE_FUNCTION_NAME,
};
