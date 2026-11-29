// Проверка ветки Firefox без самого Firefox: подставные content, cloneInto и browser.
const assert=require('node:assert/strict');const test=require('node:test');const vm=require('node:vm');const fs=require('node:fs');
test('pageFetch uses content.fetch with cloned options and browser storage',async()=>{
  const seen=[];const sandbox={URL,location:{origin:'https://orioks.miet.ru'},fetch:()=>{throw new Error('plain fetch')},
    content:{fetch:(u,i)=>{seen.push([u,i]);return Promise.resolve('ok')}},cloneInto:(o)=>({...o,cloned:true}),
    browser:{storage:{local:{get:async(k)=>({[k]:'from-browser'}),set:async()=>{}}}},chrome:undefined,OrioksPlusTheme:{loaded:Promise.resolve({})}};
  vm.createContext(sandbox);vm.runInContext(fs.readFileSync(require.resolve('../orioks-plus/src/shared.js'),'utf8'),sandbox);
  assert.equal(await sandbox.OrioksPlus.pageFetch('/student/student',{credentials:'same-origin'}),'ok');
  assert.equal(seen[0][0],'https://orioks.miet.ru/student/student');assert.equal(seen[0][1].cloned,true);
  assert.equal(await sandbox.OrioksPlus.store.get('x'),'from-browser');
  delete sandbox.content;await assert.rejects(async()=>sandbox.OrioksPlus.pageFetch('/a'),/plain fetch/);
});
