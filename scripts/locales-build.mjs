import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const root=fileURLToPath(new URL('../apps/builder/',import.meta.url));
const pages=JSON.parse(readFileSync(resolve(root,'src/locales/pages.json'),'utf8'));
const paths={en:'/',ru:'/ru/','zh-Hans':'/zh-hans/',hi:'/hi/'};
const og={en:'en_US',ru:'ru_RU','zh-Hans':'zh_CN',hi:'hi_IN'};
const escape=value=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export function localeDocument(source,locale){
  assert(Object.hasOwn(paths,locale),'Unknown locale');
  const copy=pages[locale],url='https://regularcv.com'+paths[locale];
  let html=source.replace('<html lang="en">','<html lang="'+locale+'">');
  html=html.replace(/<title>[^]*?<\/title>/,'<title>'+escape(copy.title)+'</title>');
  html=html.replace(/(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*/g,'$1'+escape(copy.description));
  html=html.replace(/(<meta (?:name|property)="(?:og:title|twitter:title)" content=")[^"]*/g,'$1'+escape(copy.title));
  html=html.replace(/(<link rel="canonical" href=")[^"]*/, '$1'+url).replace(/(<meta property="og:url" content=")[^"]*/, '$1'+url);
  html=html.replace(/(<meta property="og:locale" content=")[^"]*/,'$1'+og[locale]);
  const links=Object.entries(paths).map(([code,path])=>'<a href="'+path+'" lang="'+code+'" hreflang="'+code+'"'+(code===locale?' aria-current="page"':'')+'>'+({en:'English',ru:'Русский','zh-Hans':'简体中文',hi:'हिन्दी'})[code]+'</a>').join(' · ');
  html=html.replace(/<noscript>[^]*?<\/noscript>/,`<noscript><main style="max-width:44rem;margin:3rem auto;padding:0 1.25rem;font-family:system-ui,sans-serif;line-height:1.7"><nav aria-label="${escape(({en:'Language',ru:'Язык','zh-Hans':'语言',hi:'भाषा'})[locale])}">${links}</nav><h1>${escape(copy.heading)}</h1><p>${escape(copy.noscript)}</p><p><a href="https://github.com/sipyourdrink-ltd/regularcv">${escape(copy.source)}</a> · <a href="/privacy" lang="en">${escape(copy.privacy)} (EN)</a> · <a href="/terms" lang="en">${escape(copy.terms)} (EN)</a></p></main></noscript>`);
  return html;
}
export function buildLocales(){
  const source=readFileSync(resolve(root,'index.html'),'utf8');
  for(const locale of ['ru','zh-Hans','hi']){
    const directory=resolve(root,paths[locale].slice(1));mkdirSync(directory,{recursive:true});
    writeFileSync(resolve(directory,'index.html'),localeDocument(source,locale));
  }
  console.log('Three localized static entry documents generated from the pinned SEO source.');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))buildLocales();
