import {afterEach,expect,test,vi} from 'vitest';
import {ui,message,translate,setLocale,localeFromPath,syncLocaleMetadata} from '../i18n.js';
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
test('English privacy, terms and downloads remove home alternates; returning restores five exact links',()=>{
  type Link={rel:string;hreflang:string;href:string;remove:()=>void};
  const links:Link[]=[];
  const createLink=():Link=>{const link={rel:'',hreflang:'',href:'',remove:()=>{links.splice(links.indexOf(link),1);}};return link;};
  const head={querySelectorAll:()=>[...links],querySelector:(selector:string)=>links.find(link=>selector.includes('hreflang="'+link.hreflang+'"'))??null,appendChild:(link:Link)=>links.push(link)};
  const attrs=new Map<string,string>();
  vi.stubGlobal('document',{head,createElement:createLink,title:'',documentElement:{setAttribute:()=>{}},querySelector:(selector:string)=>({setAttribute:(key:string,value:string)=>attrs.set(selector+key,value)})});
  setLocale('ru');syncLocaleMetadata(true);
  const expected={en:'https://regularcv.com/',ru:'https://regularcv.com/ru/','zh-Hans':'https://regularcv.com/zh-hans/',hi:'https://regularcv.com/hi/','x-default':'https://regularcv.com/'};
  expect(Object.fromEntries(links.map(link=>[link.hreflang,link.href]))).toEqual(expected);
  for(const path of ['/privacy','/terms','/download']){
    vi.stubGlobal('location',{pathname:path});syncLocaleMetadata(false);
    expect(links).toHaveLength(0);expect(attrs.get('link[rel="canonical"]href')).toBe('https://regularcv.com'+path);
    syncLocaleMetadata(true);syncLocaleMetadata(true);
    expect(links).toHaveLength(5);expect(Object.fromEntries(links.map(link=>[link.hreflang,link.href]))).toEqual(expected);
  }
});
test('native radio mount labels retain opaque valve and clean enum identifiers',()=>{
  for(const locale of ['ru','zh-Hans','hi'] as const){
    setLocale(locale);
    const html=ui`<button data-patefona-mount="valve">Valve</button><button data-patefona-mount="clean">Clean</button>`;
    expect(html).toContain('data-patefona-mount="valve"');expect(html).toContain('data-patefona-mount="clean"');
    expect(html).toContain('>'+translate('Valve')+'</button>');expect(html).toContain('>'+translate('Clean')+'</button>');
    expect(translate('Valve')).not.toBe('Valve');expect(translate('Clean')).not.toBe('Clean');expect(translate('1926 Valve')).not.toBe('1926 Valve');
  }
});
