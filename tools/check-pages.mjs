#!/usr/bin/env node
// 在部署提交的仓库根目录运行 node tools/check-pages.mjs。使用 make-your-own 锁定的 Playwright。
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const site = 'https://jackengineer.github.io/motion-prompt/';
const { chromium, request } = createRequire(new URL('../make-your-own/package.json', import.meta.url))('playwright');
const digest = data => createHash('sha256').update(data).digest('hex');

async function checkFiles(base, catalog, network) {
  const paths = [
    '', 'found.html', 'assets/site.css', 'assets/site.js', 'assets/found.css',
    'assets/found.js', 'assets/runtime.js', 'assets/catalog.js', 'assets/locale-links.js',
    'examples/found.json', 'api/v1/catalog.json',
  ];
  // 每包抽查最后一个中文提示词和代码，包含以前发布的素材包。
  for (const { pack, last } of catalog.packs) {
    assert.match(pack, /^[a-z0-9_-]+$/i);
    assert.match(last, /^\d+$/);
    paths.push(`packs/${pack}/pack.js`, `api/v1/zh-Hans/p/${last}.txt`, `api/v1/zh-Hans/e/${last}.txt`);
  }
  const client = await request.newContext(network);
  try {
    for (const path of paths) {
      const url = new URL(path, base).href;
      const response = await client.get(url, { timeout: 20000, maxRedirects: 0 });
      assert.equal(response.status(), 200, `${url} 返回 HTTP ${response.status()}`);
      const expected = digest(await readFile(path || 'index.html'));
      assert.equal(digest(await response.body()), expected, `${url} 与部署提交内容不一致`);
    }
    console.log(`${base} 共 ${paths.length} 个资源与检出版本一致，目录版本 ${catalog.version}`);
  } finally {
    await client.dispose();
  }
}

async function checkGallery(page, base, catalog) {
  const latest = catalog.elements.at(-1);
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  assert.equal(page.url(), base);
  await page.locator('#grid .tile').first().waitFor();
  assert.equal(await page.getAttribute('html', 'lang'), 'zh-Hans');
  assert.equal(await page.evaluate(() => window.MP_CATALOG.version), catalog.version);
  assert.equal(await page.textContent('#fact-packs'), String(catalog.packs.length));
  assert.equal(await page.textContent('#fact-count'), String(catalog.elements.length));
  assert.equal(await page.locator('#grid .tile').count(), catalog.elements.length);
  assert.equal(await page.isVisible('#load-error'), false);

  // 卡片比各包的脚本和图片更早出现。等待注册、图片解码和实际绘制。
  await page.waitForFunction(async () => {
    const packs = window.MP_CATALOG.packs.map(p => window.MotionPrompt.packs[p.pack]);
    if (packs.some(p => !p)) return false;
    await Promise.all(packs.map(p => p.ready));
    await document.fonts.ready;
    return true;
  });
  await page.locator(`.tile[data-id="${latest.id}"]`).click();
  await page.locator('#detail[open]').waitFor();
  assert.equal(await page.textContent('#d-name'), latest.name['zh-Hans']);
  assert.deepEqual(await page.locator('#d-spec li').allTextContents(), latest.spec['zh-Hans']);
  assert.ok((await page.textContent('#d-prompt')).includes(latest.name['zh-Hans']));
  await page.waitForFunction(id => document.querySelector('#d-code')?.textContent.includes('Motion Prompt #' + id), latest.id);
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  assert.equal(await page.isVisible('#d-error'), false);
  assert.equal(await page.locator('.tile.is-broken').count(), 0);
  await page.click('#d-close');
  await page.locator('#detail').waitFor({ state: 'hidden' });
}

async function checkNavigation(page, base) {
  await page.click('button[data-lang="en"]');
  await page.click('nav [data-t="navFound"]');
  await page.locator('#themes .ex-intro').first().waitFor();
  assert.equal(page.url(), base + 'found.html?lang=en');
  assert.equal(await page.getAttribute('html', 'lang'), 'en');
  assert.equal(await page.isVisible('#f-empty'), false);
  await page.click('nav [data-t="navGallery"]');
  await page.locator('#grid .tile').first().waitFor();
  assert.equal(page.url(), base + '?lang=en');
  assert.equal(await page.getAttribute('html', 'lang'), 'en');
  await page.click('button[data-lang="zh-Hans"]');
  assert.equal(await page.getAttribute('html', 'lang'), 'zh-Hans');
}

export async function checkPages(base = site) {
  const catalog = JSON.parse(await readFile('api/v1/catalog.json', 'utf8'));
  assert.equal(catalog.site, site);
  const server = process.env.HTTPS_PROXY || process.env.https_proxy;
  const network = base === site && server ? { proxy: { server } } : {};
  await checkFiles(base, catalog, network);

  const browser = await chromium.launch({ ...network, executablePath: process.env.MP_CHROMIUM });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce', serviceWorkers: 'block' });
    page.setDefaultTimeout(30000);
    // 社区页的第三方嵌入不影响发布验收。站点请求均使用真实网络响应。
    await page.route('**/*', route => route.request().url().startsWith(base) ? route.continue() : route.abort());
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    page.on('console', msg => {
      if (msg.type() === 'error' && msg.location().url.startsWith(base)) errors.push(msg.text());
    });
    page.on('response', res => {
      if (res.url().startsWith(base) && res.status() >= 400) errors.push(res.url() + ' ' + res.status());
    });
    page.on('requestfailed', req => {
      if (req.url().startsWith(base) && req.failure()?.errorText !== 'net::ERR_ABORTED') {
        errors.push(req.url() + ' ' + req.failure()?.errorText);
      }
    });
    await checkGallery(page, base, catalog);
    await checkNavigation(page, base);
    assert.deepEqual(errors, []);
    console.log(`已核对 ${catalog.elements.length} 张卡片、#${catalog.elements.at(-1).id} 中文详情与提示词、社区页和中英文导航`);
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Pages 边缘缓存可能滞后。用访客的常规网址复查，不通过更改查询参数掩盖旧版本。
  const retries = [10, 30, 60, 120, 180, 210];
  for (;;) {
    try {
      await checkPages();
      break;
    } catch (err) {
      const seconds = retries.shift();
      if (!seconds || /tunnel failed|HTTP 403|ERR_TUNNEL_CONNECTION_FAILED/i.test(err.message)) throw err;
      console.warn(`${err.message}，${seconds} 秒后重试`);
      await delay(seconds * 1000);
    }
  }
}
