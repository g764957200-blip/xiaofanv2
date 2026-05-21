// @ts-nocheck
/** Cloud env + stub toggle. Local overrides: services/cloud.local.js (gitignored). */
var local = {};
try {
  local = require('./cloud.local.js');
} catch (e1) {
  try {
    local = require('../config/cloud.local.js');
  } catch (e2) {
    /* optional */
  }
}

module.exports = {
  envId: local.envId || '',
  useStubRecognition:
    local.useStubRecognition !== undefined ? !!local.useStubRecognition : true,
};
