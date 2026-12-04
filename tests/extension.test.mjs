import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import '../extension/warnings.js';
import '../extension/checker.js';

const path = fileURLToPath(new URL('../extension', import.meta.url));
const domain = Object.keys(warningSnapshot.domains)[0];
const source = warningSnapshot.domains[domain];
const extensionId = createHash('sha256').update(path).digest('hex').slice(0, 32)
  .replace(/[0-9a-f]/g, char => String.fromCharCode(97 + parseInt(char, 16)));

test('domain comparison respects hostname boundaries and Meta link wrappers', () => {
  const check = url => FeedAdCheck.assess('', [url]);
  assert.deepEqual(check('https://l.instagram.com/?u=' + encodeURIComponent('https://www.' + domain)).matches, [domain]);
  for (const url of ['https://' + domain + '.example/', 'https://example.org/?u=' + domain, 'javascript:void(0)', 'https://' + domain + '@example.org']) {
    assert.equal(check(url).matches.length, 0);
  }
  assert.equal(FeedAdCheck.assess('pay a fee to claim your prize', []).level, 'caution');
  assert.equal(FeedAdCheck.assess('Join the trading group on Telegram', []).level, 'caution');
  assert.equal(FeedAdCheck.assess('Join us on Telegram', []).level, 'neutral');
});

test('installed extension handles changing feeds and toolbar input', async () => {
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium', headless: true, args: ['--disable-extensions-except=' + path, '--load-extension=' + path]
  });
  try {
    await context.route('https://www.facebook.com/**', route => route.fulfill({ contentType:'text/html', body:
      '<main role="feed"><div><div role="article"><a aria-labelledby="label">Brand</a><i hidden id="label">Sponsored</i><a id="offer">Shop now</a></div></div><article>Organic post</article></main>' }));
    await context.route('https://www.instagram.com/**', route => route.fulfill({ contentType:'text/html', body: '<main></main>' }));
    const page = context.pages()[0];
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('https://www.facebook.com/');
    await page.locator('#offer').evaluate((a, host) => a.href = 'https://l.facebook.com/l.php?u=' + encodeURIComponent('https://' + host), domain);
    const badge = page.locator('[data-feed-ad-check]');
    await badge.locator('summary').filter({ hasText:'Domain listed' }).click();
    assert.equal(await badge.locator('a').getAttribute('href'), source);
    assert.equal(await badge.count(), 1);
    await page.locator('#offer').evaluate(a => a.href = 'https://store.example/');
    await badge.locator('summary').filter({ hasText:'No warning signs' }).waitFor();
    await page.locator('#label').evaluate(el => el.textContent = 'Yesterday');
    await badge.waitFor({ state:'detached' });

    await page.goto('https://www.instagram.com/');
    await page.locator('main').evaluate(main => main.innerHTML = '<article><span>Sponsored</span><p>Guaranteed daily returns</p></article><article><span>Holiday photos</span></article>');
    await badge.locator('summary').filter({ hasText:'Possible scam' }).waitFor();
    assert.equal(await badge.count(), 1);
    await page.locator('p').first().evaluate(el => el.textContent = 'Summer sale');
    await badge.locator('summary').filter({ hasText:'Limited evidence' }).waitFor();

    await page.goto('chrome-extension://' + extensionId + '/popup.html');
    await page.getByLabel('Check an ad manually').fill(domain);
    await page.getByRole('button', {name:'Check ad'}).click();
    assert.equal(await page.locator('#result a').getAttribute('href'), source);
    await page.getByLabel('Check an ad manually').fill('https://example.org');
    await page.getByRole('button', {name:'Check ad'}).click();
    assert.equal(await page.locator('#result h2').innerText(), 'No warning signs found');
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});
