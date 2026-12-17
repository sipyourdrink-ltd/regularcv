import {afterEach,expect,test,vi} from 'vitest';
import {ui,message,setLocale,localeFromPath,syncLocaleMetadata} from '../i18n.js';
afterEach(()=>{setLocale('en');vi.unstubAllGlobals();});
test('CV values remain opaque even when they match English interface copy or contain placeholders',()=>{
  setLocale('ru');
  const privateCV='<em>Choose layout {0} & 私密</em>';
  expect(ui`<h1>Paste your CV</h1><div>${privateCV}</div>`).toBe('<h1>Вставьте резюме</h1><div>'+privateCV+'</div>');
  expect(message`Parsing ${privateCV} locally…`).toContain(privateCV);
});
test('native UI preserves technical code and escapes translation output',()=>{
  setLocale('zh-Hans');
  const html=ui`<button aria-label="Next layout (Right arrow)">Choose layout</button><code>sandbox="allow-scripts" · watermarked preview</code>`;
  expect(html).toContain('下一个');expect(html).toContain('<code>sandbox="allow-scripts" · watermarked preview</code>');
  expect(html).not.toContain('aria-label="Next layout');
});
test('explicit locale routes use BCP47 language codes and default other routes to English',()=>{
  expect(localeFromPath('/zh-hans/')).toBe('zh-Hans');expect(localeFromPath('/ru')).toBe('ru');
  expect(localeFromPath('/hi/')).toBe('hi');expect(localeFromPath('/download')).toBe('en');
});
test('client navigation to English legal pages resets localized metadata and canonical',()=>{
  const attrs=new Map<string,string>();
  vi.stubGlobal('location',{pathname:'/privacy'});
  vi.stubGlobal('document',{title:'',documentElement:{setAttribute:(key:string,value:string)=>attrs.set(key,value)},querySelector:(selector:string)=>({setAttribute:(key:string,value:string)=>attrs.set(selector+key,value)})});
  setLocale('ru');syncLocaleMetadata(false);
  expect(attrs.get('lang')).toBe('en');expect(document.title).toContain('A builder');
  expect(attrs.get('link[rel="canonical"]href')).toBe('https://regularcv.com/privacy');
  expect(attrs.get('meta[property="og:locale"]content')).toBe('en_US');
});
