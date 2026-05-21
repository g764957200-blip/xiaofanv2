// @ts-nocheck
var local = {};
try {
  local = require('./cloud.local.js');
} catch (e) {
  /* optional: copy cloud.local.example.js → cloud.local.js */
}

module.exports = {
  /** Empty string = use the env selected in WeChat DevTools */
  envId: local.envId || '',
  /** false = call cloud function recognizeMenu (requires cloud deploy + API keys) */
  useStubRecognition:
    local.useStubRecognition !== undefined ? !!local.useStubRecognition : true,
};
