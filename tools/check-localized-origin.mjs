#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
const get = f => fs.readFileSync(f, 'utf8');
const catalog=JSON.parse(get('api/v1/catalog.json'));
const hosted='https://jackengineer.github.io/motion-prompt/';
const repo='https://github.com/JackEngineer/motion-prompt';
assert.equal(catalog.site,hosted);
assert.equal(catalog.repo,repo);
assert.deepEqual(catalog.upstream,{site:'https://showheyohtaki.github.io/motion-prompt/',repo:'https://github.com/showheyohtaki/motion-prompt'});
assert.ok(get('api/v1/zh-Hans/catalog.tsv').split('\n')[0].includes(hosted));
assert.match(get('api/v1/zh-Hans/e/264.txt').split('\n')[0],/MIT License \(c\) 2026 Shohei Ohtaki.*showheyohtaki/);
console.log('通过：汉化版发布地址、上游署名与 API 来源分开记录。');
