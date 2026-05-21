const tencentcloud = require('tencentcloud-sdk-nodejs-ocr');
const OcrClient = tencentcloud.ocr.v20181119.Client;

/**
 * @param {{ cloud: { downloadFile(options: { fileID: string }): Promise<{ fileContent: Buffer }> }, secretId: string, secretKey: string, region?: string }} deps
 */
function createOcrClient(deps) {
  const client = new OcrClient({
    credential: {
      secretId: deps.secretId,
      secretKey: deps.secretKey,
    },
    region: deps.region || 'ap-guangzhou',
    profile: {
      httpProfile: {
        endpoint: 'ocr.tencentcloudapi.com',
      },
    },
  });

  return {
    /** @param {string} fileId */
    async recognize(fileId) {
      const download = await deps.cloud.downloadFile({ fileID: fileId });
      const imageBase64 = download.fileContent.toString('base64');
      const response = await client.GeneralBasicOCR({
        ImageBase64: imageBase64,
      });

      const lines = (response.TextDetections || [])
        .map((item) => item.DetectedText)
        .filter(Boolean);
      return lines.join('\n');
    },
  };
}

module.exports = { createOcrClient };
