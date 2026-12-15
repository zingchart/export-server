// Dependencies
const fs = require('fs');
const { PNG } = require('pngjs');

// SETUP & INITIALIZE
// ---------------------------------
// Global rootRequire
global.rootRequire = function(name) {
  return require('../server' + name.slice(1));
};
global.Logger = console;

// Chai
global.expect = require('chai').expect;

// Start server
global.server = require('../server.js').app;


// CONSTS & HELPER FUNCTIONS
// ---------------------------------
let utils = {
  // Global variables

  // Helper Functions
  /**
   * @description To generate a comparison file and return the diff results
   * docs: https://github.com/mapbox/pixelmatch
   * @param {String} fileName1 - path to first image
   * @param {String} fileName2 - path to second image
   * @param {String} diffImage - output path of comparison image
   */
  compareScreenshots: async function(fileName1, fileName2, diffImage) {
    // pixelmatch is ESM-only, so load it dynamically from this CommonJS file
    const { default: pixelmatch } = await import('pixelmatch');

    const img1 = PNG.sync.read(fs.readFileSync(fileName1));
    const img2 = PNG.sync.read(fs.readFileSync(fileName2));
    const { width, height } = img1;

    // images of different sizes can't be compared pixel by pixel
    if (img2.width !== width || img2.height !== height) {
      return {
        pass: false,
        differences: Infinity,
        width,
        height,
        error: `Image size mismatch: ${width}x${height} vs ${img2.width}x${img2.height}`
      };
    }

    const diff = new PNG({ width, height });
    const differences = pixelmatch(img1.data, img2.data, diff.data, width, height, {
      threshold: 0.1, // color tolerance, 0 (strict) to 1 (lenient)
      diffColor: [255, 82, 82], // color of differences in output image
    });
    fs.writeFileSync(diffImage, PNG.sync.write(diff));

    // allow up to 0.05% of pixels to differ
    const pass = differences / (width * height) <= 0.0005;
    return { pass, differences, width, height };
  }
};

// default export
module.exports = {
  utils,
};
