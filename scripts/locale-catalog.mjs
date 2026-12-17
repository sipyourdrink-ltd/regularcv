import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {parseSync} from 'rolldown/utils'

const root=fileURLToPath(new URL('..',import.meta.url))
const {normalizeMessage,templatePattern,uiPatternKeys}=await import(pathToFileURL(resolve(root,'apps/builder/src/i18n-core.ts')).href)
const files=['main','components/import-step','components/edit-step','components/gallery-step','components/export-step']
const found=new Set()
const add=value=>{value=normalizeMessage(value);if(/[A-Za-z]{2}/.test(value.replace(/\{(?:\d+|code\d+)\}/g,''))) found.add(value)}
for(const file of files){
  const name=resolve(root,'apps/builder/src/'+file+'.ts'),source=readFileSync(name,'utf8'),parsed=parseSync(name,source)
  assert.equal(parsed.errors.length,0,JSON.stringify(parsed.errors))
  function visit(node){
    if(!node||typeof node!=='object')return
    if(node.type==='TaggedTemplateExpression'&&['ui','message'].includes(node.tag.name)){
      const pattern=templatePattern(node.quasi.quasis.map(part=>part.value.cooked))
      if(node.tag.name==='ui')uiPatternKeys(pattern).forEach(add);else add(pattern)
    }
    if(node.type==='CallExpression'&&['ui','translate'].includes(node.callee.name)&&node.arguments[0]?.type==='Literal'){
      if(node.callee.name==='ui')uiPatternKeys(node.arguments[0].value).forEach(add);else add(node.arguments[0].value)
    }
    for(const value of Object.values(node)){if(Array.isArray(value))value.forEach(visit);else if(value&&typeof value==='object')visit(value)}
  }
  visit(parsed.program)
}
const keys=[...found].sort()
const directory=resolve(root,'apps/builder/src/locales')
if(process.argv.includes('--write-source')){
  writeFileSync(resolve(directory,'en.json'),JSON.stringify(Object.fromEntries(keys.map(key=>[key,key])),null,2)+'\n')
  console.log(keys.length+' source messages extracted')
}else{
  const en=JSON.parse(readFileSync(resolve(directory,'en.json'),'utf8'))
  assert.deepEqual(Object.keys(en).sort(),keys,'Review locale dictionaries after UI source changes')
  for(const locale of ['ru','zh-Hans','hi']){
    const data=JSON.parse(readFileSync(resolve(directory,locale+'.json'),'utf8'))
    assert.deepEqual(Object.keys(data).sort(),keys,'Incomplete locale '+locale)
    for(const key of keys){
      assert.equal(typeof data[key],'string',locale+' '+key)
      assert(data[key].trim(),locale+' '+key)
      const tokens=value=>(value.match(/\{(?:\d+|code\d+)\}/g)??[]).sort()
      assert.deepEqual(tokens(data[key]),tokens(key),'Changed protected message slots: '+locale+' '+key)
    }
  }
  console.log('Locale catalog verified: '+keys.length+' messages ×4 languages; opaque slots preserved.')
}
