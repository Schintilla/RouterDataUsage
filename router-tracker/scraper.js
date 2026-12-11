const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'login.env') });
const puppeteer = require('puppeteer');

// Optimized helper function for quick safety buffers
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

class RouterScrapeError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'RouterScrapeError';
    this.code = code;
  }
}

function toScrapeError(error, stage, routerUrl) {
  if (error instanceof RouterScrapeError) return error;
  if (stage === 'connect') {
    return new RouterScrapeError(
      'unreachable',
      `Could not reach the router at ${routerUrl}. Check ROUTER_IP and that this machine is on the router's network.`
    );
  }
  return new RouterScrapeError('unknown', error.message || 'Unexpected scrape failure.');
}

async function scrapeRouterData() {
  if (!process.env.ROUTER_PASSWORD) {
    throw new RouterScrapeError(
      'config_missing',
      'ROUTER_PASSWORD is not set. Copy login.env.example to login.env ' +
      'and fill in your router credentials (or run set-router-password.bat).'
    );
  }

  const routerUrl = `http://${process.env.ROUTER_IP || '192.168.0.1'}`;
  const passwordSelector = 'input[type="password"], #txtPwd, #password';
  const loginBtn = 'input[type="submit"], button#btnLogin, #loginBtn, .login-btn';
  const dataUsageLinkSelector = 'a[href="#traffic_alert"]';

  let stage = 'connect';
  let browser;
  let page;

  try {
    browser = await puppeteer.launch({
      headless: "new", // Run cleanly in the background without popping up windows
      args: [
        '--ignore-certificate-errors',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--window-size=1280,800'
      ]
    });
    page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 800 });

    console.log(`📡 Connecting to router dashboard at: ${routerUrl}`);
    await page.goto(routerUrl, { waitUntil: 'networkidle2' });

    // 1. Password Field Entry (this router uses password-only login)
    stage = 'login';
    await page.waitForSelector(passwordSelector, { visible: true, timeout: 5000 });
    await page.type(passwordSelector, process.env.ROUTER_PASSWORD);
    await page.click(loginBtn);

    console.log("🔑 Login submitted. Waiting briefly for interface elements...");
    await delay(3000); // Optimized down from 25 seconds

    // 2. Direct Navigation Click Injection
    stage = 'dashboard';
    try {
      await page.waitForSelector(dataUsageLinkSelector, { timeout: 5000 });
    } catch (navError) {
      // If the login form is still showing, the password was rejected.
      const stillOnLogin = await page.evaluate((selector) => {
        const field = document.querySelector(selector);
        if (!field) return false;
        const style = window.getComputedStyle(field);
        return field.offsetParent !== null && style.display !== 'none' && style.visibility !== 'hidden';
      }, passwordSelector).catch(() => false);

      if (stillOnLogin) {
        throw new RouterScrapeError(
          'auth_failed',
          'Router rejected the password. Update ROUTER_PASSWORD in router-tracker/login.env ' +
          '(or run router-tracker\\set-router-password.bat), then restart the tracker.'
        );
      }

      throw new RouterScrapeError(
        'parse_failed',
        'Logged in, but the Data Usage link was not found. The router UI may have changed.'
      );
    }

    console.log("🖱️ Sidebar active. Triggering Data Usage link...");
    await page.evaluate(() => {
      const targetAnchor = document.querySelector('a[href="#traffic_alert"]');
      if (targetAnchor) {
        targetAnchor.click();
        return true;
      }
      return false;
    });

    // Quick pause to let the network stats numbers settle on the canvas
    await delay(2500);

    // 3. Live Value Extraction
    stage = 'parse';
    console.log("📊 Scraping text nodes for data metrics...");
    const usageData = await page.evaluate(() => {
      const bodyText = document.body.innerText;

      function parseMetricToBytes(text, keyword) {
        const regex = new RegExp(keyword + '[\\s\\W]*([0-9.]+)\\s*(TB|GB|MB|KB)?', 'i');
        const match = text.match(regex);
        if (!match) return 0;

        const numericValue = parseFloat(match[1]);
        const unitToken = match[2] ? match[2].toUpperCase() : 'GB';

        if (unitToken === 'TB') return Math.round(numericValue * 1024 * 1024 * 1024 * 1024);
        if (unitToken === 'GB') return Math.round(numericValue * 1024 * 1024 * 1024);
        if (unitToken === 'MB') return Math.round(numericValue * 1024 * 1024);
        return Math.round(numericValue);
      }

      // Explicit target hook pulled directly from your working Cool Ideas firmware layout
      let totalBytes = parseMetricToBytes(bodyText, 'Monthly Usage');

      // Universal fallback scanner if the text is deeper in the document structure
      if (totalBytes === 0) {
        const structuralElements = Array.from(document.querySelectorAll('td, span, div, p, label'));
        const targetElement = structuralElements.find(el => el.innerText.includes('Monthly Usage') || el.innerText.includes('TB'));
        if (targetElement) {
          totalBytes = parseMetricToBytes(targetElement.innerText, '');
        }
      }

      return {
        download: totalBytes,
        upload: 0,
        total: totalBytes
      };
    });

    if (!usageData || usageData.total === 0) {
      throw new RouterScrapeError(
        'parse_failed',
        'Logged in, but no usage value could be read from the router page.'
      );
    }

    console.log(`💾 Scraper pulled live volume size metrics cleanly: ${(usageData.total / (1024*1024*1024)).toFixed(2)} GB`);
    return usageData;

  } catch (error) {
    const scrapeError = toScrapeError(error, stage, routerUrl);
    console.error(`❌ Router scrape failed [${scrapeError.code}]: ${scrapeError.message}`);
    // Silent backup screenshot in case of unexpected future failures
    if (page) await page.screenshot({ path: 'error_screenshot.png' }).catch(() => {});
    throw scrapeError;
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

module.exports = scrapeRouterData;
module.exports.RouterScrapeError = RouterScrapeError;
