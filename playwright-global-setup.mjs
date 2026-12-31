/**
 * Playwright Global Setup
 * Runs once before all tests
 * Configures test environment, initializes browsers, sets up web servers
 */

const { chromium } = require('playwright');

exports.default = async function () {
  // Launch browsers in background for test reuse
  global.browsers = {};

  // Launch Chromium
  global.browsers.chromium = await chromium.launch({
    headless: true,
    args: [
      '--disable-web-security',
      '--disable-features=IsolateOrigins,site-per-process',
      '--no-sandbox',
      '--disable-setuid-sandbox',
    ],
  });

  // Launch Firefox
  global.browsers.firefox = await require('playwright').firefox.launch({
    headless: true,
  });

  // Launch WebKit
  global.browsers.webkit = await require('playwright').webkit.launch({
    headless: true,
  });

  console.log('🌐 Global setup: All browsers launched for test reuse');
};

exports.file = "playwright-global-setup.mjs";