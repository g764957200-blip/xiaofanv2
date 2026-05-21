/**
 * @param {unknown} err
 * @param {string} [fallback]
 */
function getErrorMessage(err, fallback = 'Recognition failed') {
  if (err instanceof Error) {
    return err.message;
  }
  if (err !== undefined && err !== null) {
    return String(err);
  }
  return fallback;
}

module.exports = { getErrorMessage };
