const utils = require('./test.utils').utils;
const axios = require('axios');
const fs = require('fs');

describe(`Server Route Test's`, function() {
  // before(function(done) {
  //   // Waits for quickbooks to initialize
  //   done();
  // });

  // test the response status's
  // ---------------------------------
  describe('Get Base Routes', function() {
    it(' Post / Url is OK', async function() {
      this.timeout(30000);
      const response = await axios.post('http://localhost:8080/');
      expect(response.statusText).to.equal('OK');
      expect(response.status).to.equal(200);
    });

    it('Post /json Url without chartConfig returns 400', async function() {
      // axios rejects on non-2xx by default, so accept every status and assert on it
      const response = await axios.post('http://localhost:8080/json', null, {
        validateStatus: () => true
      });
      expect(response.status).to.equal(400);
      expect(response.statusText).to.equal('Bad Request');
      expect(response.data).to.equal('No chartConfig was supplied');
    });

    it('Post /json Url with valid chartConfig is OK', async function() {
      this.timeout(30000);
      const chartConfig = require('./configs/plain-chart.js');
      const response = await axios.post('http://localhost:8080/json', {
        chartConfig,
        t: 'png',
        height: '500px',
        width: '500px'
      });
      expect(response.statusText).to.equal('OK');
      expect(response.status).to.equal(200);
    });
  });

  // test the output for PNG creation
  // ---------------------------------
  describe('PNG Creation', function() {
    it(' Post / PNG output is OK', async function() {
      this.timeout(30000);
      const response = await axios.post('http://localhost:8080/');
      expect(response.statusText).to.equal('OK');
      expect(response.status).to.equal(200);
    });

    // Puppeteer launches Chrome per request, so allow more than mocha's 2s default
    it('Post /json PNG output is exact match', async function() {
      this.timeout(30000);
      let chartConfig = require('./configs/plain-chart.js');

      const response = await axios({
        method: 'post',
        url: 'http://localhost:8080/json',
        responseType: 'stream',
        data: {
          chartConfig,
          t: 'png',
          height: '500px',
          width: '500px'
        }
      });

      // pipe results into dist folder and wait until the file is fully written
      fs.mkdirSync(`${__dirname}/dist/diff`, { recursive: true });
      await new Promise((resolve, reject) => {
        const out = fs.createWriteStream(`${__dirname}/dist/test1.png`);
        response.data.pipe(out);
        out.on('finish', resolve);
        out.on('error', reject);
        response.data.on('error', reject);
      });

      // text renders differently per OS (fonts, anti-aliasing), so allow a per-platform reference,
      // e.g. test1-500x500.linux.png, and fall back to the default one
      const platformReference = `${__dirname}/references/test1-500x500.${process.platform}.png`;
      const referenceImage = fs.existsSync(platformReference)
        ? platformReference
        : `${__dirname}/references/test1-500x500.png`;

      // check results against reference image and write diff to dist/diff
      let diffResults = await utils.compareScreenshots(
        `${__dirname}/dist/test1.png`, // file 1
        referenceImage, // file 2
        `${__dirname}/dist/diff/test1.png`, // output image path
      );
      // verify pass's threshold and the the differences are zero (COULD Loosen this restriction)
      expect(diffResults.pass, `image comparison failed: ${JSON.stringify(diffResults)}`).to.equal(true);
      expect(diffResults.differences).to.equal(0);
    });
  });
});
