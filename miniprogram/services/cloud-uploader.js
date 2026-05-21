// @ts-nocheck
/**
 * @param {{
 *   cloud?: { uploadFile(options: { cloudPath: string, filePath: string }): Promise<{ fileID: string }> },
 *   buildCloudPath?: (index: number) => string,
 * }} [options]
 */
function createCloudUploader(options) {
  options = options || {};
  var cloud = options.cloud;
  var buildCloudPath =
    options.buildCloudPath ||
    function (index) {
      return 'menu-uploads/' + Date.now() + '_' + index + '.jpg';
    };

  return {
    /** @param {string[]} localPaths */
    uploadBatch: function (localPaths) {
      var fileIds = [];
      var chain = Promise.resolve();

      localPaths.forEach(function (localPath, index) {
        chain = chain.then(function () {
          return cloud.uploadFile({
            cloudPath: buildCloudPath(index),
            filePath: localPath,
          }).then(function (res) {
            fileIds.push(res.fileID);
          });
        });
      });
      return chain.then(function () {
        return fileIds;
      });
    },
  };
}

module.exports = {
  createCloudUploader: createCloudUploader,
};
