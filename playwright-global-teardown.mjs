/**
 * Playwright Global Teardown
 * Runs once after all tests
 * Closes browsers, cleans up resources
 */

exports.default = async function () {
  // Close all browsers launched in setup
  if (global.browsers) {
    for (const browserName of Object.keys(global.browsers)) {
      try {
        await global.browsers[browserName].close();
        console.log(`🔒 Closed ${browserName} browser`);
      } catch (err) {
        console.warn(`⚠️ Failed to close ${browserName}:`, err.message);
      }
    }
  }

  // Clean up any test artifacts
  const fs = require('node:fs');
  const path = require('node:path');
  const testResultsDir = path.join(process.cwd(), 'test-results');

  if (fs.existsSync(testResultsDir)) {
    // Keep the results, just log
    console.log('📊 Test results preserved in test-results/');
  }

  console.log('♻️ Global teardown: All resources cleaned up');
};

exports.file = "playwright-global-teardown.mjs";