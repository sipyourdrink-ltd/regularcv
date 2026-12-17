import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import test from 'node:test';
import {localeDocument} from './locales-build.mjs';
const source=readFileSync(new URL('../apps/builder/index.html',import.meta.url),'utf8');
test('locale entries have native crawlable text, reciprocal languages and exact home canonicals',()=>{
  for(const [locale,path] of Object.entries({en:'/',ru:'/ru/','zh-Hans':'/zh-hans/',hi:'/hi/'})){
    const html=localeDocument(source,locale);
    assert(html.includes('<html lang="'+locale+'">'));
    assert(html.includes('<link rel="canonical" href="https://regularcv.com'+path+'">'));
    assert.equal((html.match(/<link rel="alternate" hreflang=/g)||[]).length,5);
    assert(html.includes('104'));assert(html.includes('lang="en"'));assert(html.includes('src="/src/main.ts"'));
    assert.equal((html.match(/<h1>/g)||[]).length,1);
    if(locale!=='en')assert(!html.includes('<title>regularcv.com — A builder'));
  }
  assert.throws(()=>localeDocument(source,'bad'));
});
