import {expect,test} from 'vitest';
import {handleRequest} from '../index.js';
import {CSP_SPA} from '../security.js';
import type {Env} from '../env.js';

test('localized static homes pass through the Worker with their own language and canonical',async()=>{
  for(const [locale,path] of Object.entries({en:'/',ru:'/ru/','zh-Hans':'/zh-hans/',hi:'/hi/'})){
    const url='https://regularcv.com'+path;
    const html=`<!doctype html><html lang="${locale}"><head><link rel="canonical" href="${url}"></head><body>Native static entry</body></html>`;
    const env={ASSETS:{fetch:async(request:Request)=>{
      expect(request.url).toBe(url);
      return new Response(request.method==='HEAD'?null:html,{headers:{'content-type':'text/html; charset=utf-8'}});
    }}} as unknown as Env;
    for(const method of ['GET','HEAD']){
      const response=await handleRequest(new Request(url,{method}),env);
      expect(response.status).toBe(200);expect(response.headers.get('content-security-policy')).toBe(CSP_SPA);
      expect(response.headers.has('set-cookie')).toBe(false);expect(response.headers.has('x-robots-tag')).toBe(false);
      expect(await response.text()).toBe(method==='HEAD'?'':html);
    }
  }
});
