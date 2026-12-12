import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { checkPages } from './check-pages.mjs';

async function preview(t, override) {
  const server = createServer(async (req, res) => {
    const file = req.url.split('?')[0].slice('/motion-prompt/'.length) || 'index.html';
    if (!req.url.startsWith('/motion-prompt/') || file.includes('..') || file.startsWith('/')) {
      return res.writeHead(400).end();
    }
    try {
      const data = await readFile(file);
      if (override?.(file, res, data)) return;
      const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml' };
      res.setHeader('Content-Type', mime[file.split('.').pop()] || 'application/octet-stream');
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return 'http://127.0.0.1:' + server.address().port + '/motion-prompt/';
}

test('拒绝返回 200 的旧目录', async t => {
  const site = await preview(t, (file, res) => file === 'api/v1/catalog.json' && res.end('{"version":"old"}'));
  await assert.rejects(checkPages(site), /catalog.json.*不一致/);
});
test('拒绝被重定向到首页的社区页', async t => {
  const site = await preview(t, (file, res) => file === 'found.html' && res.writeHead(302, { Location: '/motion-prompt/' }).end());
  await assert.rejects(checkPages(site), /found.html.*302/);
});
test('验证本地静态副本中的页面、中文详情和中英文导航', async t => {
  const site = await preview(t);
  await checkPages(site);
});

test('旧素材包与部署提交不一致时失败', async t => {
  const site = await preview(t, (file, res) => file === 'packs/motion/pack.js' && res.end('// stale'));
  await assert.rejects(checkPages(site), /packs\/motion\/pack.js.*不一致/);
});

test('第一辑的中文提示词未刷新时失败', async t => {
  const site = await preview(t, (file, res) => file === 'api/v1/zh-Hans/p/024.txt' && res.end('stale'));
  await assert.rejects(checkPages(site), /024.txt.*不一致/);
});

test('图片加载失败时拒绝通过页面验收', async t => {
  const site = await preview(t, (file, res) => file.endsWith('style-01.webp') && res.writeHead(404).end());
  await assert.rejects(checkPages(site), /style-01.webp|图片|加载失败/);
});
