#!/usr/bin/env node
// Verifies production and offline link behavior in real Chromium without external requests.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const modulePath = process.env.MP_PLAYWRIGHT;
const {chromium}=await import(modulePath ? pathToFileURL(path.resolve(modulePath)).href : 'playwright');
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2'};
const hosted='https://jackengineer.github.io';
const repo='https://github.com/JackEngineer/motion-prompt/blob/main/';
const offline='http://127.0.0.1:43199';
const failures=[];
async function check(name, fn){try{await fn();console.log('通过：'+name);}catch(e){failures.push(name);console.error('失败：'+name+' '+e.message);}}
const browser=await chromium.launch(process.env.MP_CHANNEL ? {channel:process.env.MP_CHANNEL} : {});
try{
  const context=await browser.newContext({reducedMotion:'reduce'});
  await context.route('**/*', async route=>{
    const url=new URL(route.request().url());
    if(url.origin!==hosted&&url.origin!==offline) return route.abort();
    const rel=url.origin===hosted? url.pathname.replace(/^\/motion-prompt\//,'') : url.pathname.slice(1);
    const requested=rel||'index.html';
    if(requested.split('/').includes('..')) return route.abort();
    try{const body=await fs.readFile(requested);return route.fulfill({body,contentType:types[path.extname(requested)]||'application/octet-stream'});}
    catch{return route.fulfill({status:404,body:'Not found'});}
  });
  const page=await context.newPage();
  await check('英文深链接保持语言，社区页返回示例库不丢失语言',async()=>{
    await page.goto(hosted+'/motion-prompt/?lang=en');
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    await page.locator('nav [data-t="navFound"]').click();
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    assert.equal(new URL(page.url()).search,'?lang=en');
    await page.locator('nav [data-t="navGallery"]').click();
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
  });
  await check('强制简中深链接优先于旧英文选择，跨页且不带回传参数',async()=>{
    await page.goto(hosted+'/motion-prompt/?lang=en');
    await page.locator('button[data-lang="zh-Hans"]').click();
    await page.locator('button[data-lang="en"]').click();
    await page.goto(hosted+'/motion-prompt/?lang=zh-Hans&cb=ignored-for-navigation');
    await page.locator('nav [data-t="navFound"]').click();
    assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hans');
    assert.equal(new URL(page.url()).search,'?lang=zh-Hans');
  });
  await check('线上中文文档链接指向渲染后的指南、术语表和贡献说明',async()=>{
    await page.goto(hosted+'/motion-prompt/?lang=zh-Hans');
    assert.equal(await page.locator('[data-t="ownLink"]').getAttribute('href'),repo+'make-your-own/README.zh-Hans.md');
    assert.equal(await page.locator('[data-t="langsLink"]').getAttribute('href'),repo+'packs/README.zh-Hans.md');
    assert.equal(await page.locator('[data-t="addLink"]').getAttribute('href'),repo+'CONTRIBUTING.zh-Hans.md');
    const origin=await page.locator('[data-t="whyLink"]').getAttribute('href');
    assert.equal(decodeURI(origin),repo+'README.zh-Hans.md#原作者的创作缘由');
    await page.locator('nav [data-t="navFound"]').click();
    assert.equal(await page.locator('[data-t="makeLink"]').getAttribute('href'),repo+'make-your-own/README.zh-Hans.md');
  });
  await check('离线文档仍用相对地址，切换语言不依赖浏览器存储',async()=>{
    const noStorage=await browser.newContext({reducedMotion:'reduce'});
    await noStorage.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw Error('测试禁用存储');}});});
    await noStorage.route('**/*',async route=>{
      const url=new URL(route.request().url());if(url.origin!==offline)return route.abort();
      const rel=url.pathname.slice(1)||'index.html';
      try{return route.fulfill({body:await fs.readFile(rel),contentType:types[path.extname(rel)]||'application/octet-stream'});}
      catch{return route.fulfill({status:404,body:'Not found'});}
    });
    try{
      const p=await noStorage.newPage();await p.goto(offline+'/');
      assert.equal(await p.locator('[data-t="ownLink"]').getAttribute('href'),'make-your-own/README.zh-Hans.md');
      await p.locator('button[data-lang="en"]').click();
      await p.locator('nav [data-t="navFound"]').click();
      assert.equal(await p.locator('html').getAttribute('lang'),'en');
    } finally{await noStorage.close();}
  });
} finally{await browser.close();}
if(failures.length)process.exitCode=1;
