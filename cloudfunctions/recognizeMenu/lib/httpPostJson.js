const https = require('https');

/**
 * Minimal fetch-like POST for WeChat cloud Node (no global fetch).
 * @param {string} url
 * @param {{ Authorization: string, 'Content-Type': string }} headers
 * @param {object} body
 * @returns {Promise<{ ok: boolean, status: number, text: () => Promise<string>, json: () => Promise<unknown> }>}
 */
function httpPostJson(url, headers, body) {
  return new Promise(function (resolve, reject) {
    var parsed = new URL(url);
    var payload = JSON.stringify(body);
    var req = https.request(
      {
        hostname: parsed.hostname,
        path: parsed.pathname + parsed.search,
        method: 'POST',
        headers: Object.assign({}, headers, {
          'Content-Length': Buffer.byteLength(payload),
        }),
      },
      function (res) {
        var chunks = '';
        res.setEncoding('utf8');
        res.on('data', function (chunk) {
          chunks += chunk;
        });
        res.on('end', function () {
          var status = res.statusCode || 0;
          resolve({
            ok: status >= 200 && status < 300,
            status: status,
            text: function () {
              return Promise.resolve(chunks);
            },
            json: function () {
              return Promise.resolve(JSON.parse(chunks));
            },
          });
        });
      }
    );
    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

module.exports = { httpPostJson };
