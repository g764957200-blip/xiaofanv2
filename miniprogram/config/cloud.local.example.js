/**
 * Copy to cloud.local.js (gitignored) or set cloudbaseEnv in project.private.config.json.
 */
module.exports = {
  /** CloudBase env id; leave empty to use DevTools selected env */
  envId: '',
  /** true = use local stub OCR/LLM without calling cloud function */
  useStubRecognition: true,
};
