import en from "./locales/en.json";
import ru from "./locales/ru.json";
import zh from "./locales/zh-Hans.json";
import hi from "./locales/hi.json";
import { fillPattern, mapUiPattern, normalizeMessage, templatePattern } from "./i18n-core.js";
import pages from "./locales/pages.json";

export const languages = {
  en:{name:"English",path:"/",og:"en_US"}, ru:{name:"Русский",path:"/ru/",og:"ru_RU"},
  "zh-Hans":{name:"简体中文",path:"/zh-hans/",og:"zh_CN"}, hi:{name:"हिन्दी",path:"/hi/",og:"hi_IN"},
} as const;
export type Locale = keyof typeof languages;
export const localeCodes = Object.keys(languages) as Locale[];
const dictionaries: Record<Locale, Record<string,string>> = {en,ru,"zh-Hans":zh,hi};
export function localeFromPath(path: string): Locale {
  return localeCodes.find(code=>languages[code].path.replace(/\/$/,"") === path.replace(/\/$/,"")) ?? "en";
}
let locale: Locale = localeFromPath(typeof location === "undefined" ? "/" : location.pathname);
export const currentLocale = (): Locale => locale;
export function setLocale(next: Locale): void { locale=next; }
export function syncLocaleMetadata(home: boolean): void {
  if(typeof document === "undefined")return;
  document.documentElement?.setAttribute("lang",home?locale:"en");
  const pageLocale=home?locale:"en";
  const path=home?languages[locale].path:(typeof location==="undefined"?"/":location.pathname.replace(/\/+$/,"")||"/");
  document.title=pages[pageLocale].title;
  if(typeof document.querySelector!=="function")return;
  for(const selector of ['meta[name="description"]','meta[property="og:description"]','meta[name="twitter:description"]'])document.querySelector(selector)?.setAttribute("content",pages[pageLocale].description);
  for(const selector of ['meta[property="og:title"]','meta[name="twitter:title"]'])document.querySelector(selector)?.setAttribute("content",pages[pageLocale].title);
  document.querySelector('link[rel="canonical"]')?.setAttribute("href","https://regularcv.com"+path);
  document.querySelector('meta[property="og:url"]')?.setAttribute("content","https://regularcv.com"+path);
  document.querySelector('meta[property="og:locale"]')?.setAttribute("content",languages[pageLocale].og);
  if(document.head){
    const expected=new Map([...localeCodes.map(code=>[code,"https://regularcv.com"+languages[code].path] as const),["x-default","https://regularcv.com/"]]);
    document.head.querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]').forEach(link=>{
      if(!home||!expected.has(link.hreflang))link.remove();
    });
    if(home)for(const [code,url] of expected){
      let link=document.head.querySelector<HTMLLinkElement>('link[rel="alternate"][hreflang="'+code+'"]');
      if(!link){link=document.createElement('link');link.rel='alternate';link.hreflang=code;document.head.appendChild(link);}
      link.href=url;
    }
  }
}
export function translate(source: string): string {
  return locale === "en" ? source : dictionaries[locale][normalizeMessage(source)] ?? source;
}
export function message(parts: TemplateStringsArray,...values: unknown[]): string {
  return fillPattern(translate(templatePattern(parts)),values);
}
export function ui(parts: TemplateStringsArray|string,...values: unknown[]): string {
  const pattern=typeof parts === "string" ? parts : templatePattern(parts);
  // Translate literals before interpolation. CV values never enter the lookup or HTML scanner.
  return fillPattern(locale === "en" ? pattern : mapUiPattern(pattern,translate),values);
}
