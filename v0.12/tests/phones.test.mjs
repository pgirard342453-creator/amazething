import {test} from 'node:test';
import {JSDOM} from 'jsdom';
import {runInContext} from 'node:vm';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {database} from '../scripts/sqlite.mjs';
const DB=database();
const sleep=()=>new Promise(resolve=>setTimeout(resolve,1));
function phone(t,opts={}){
  const read=p=>fs.readFileSync(p,'utf8');
  const html=read(opts.local?'.local/labyrinthe-duel-v0-12.html':'client/index.html');
  const dom=new JSDOM(html,{url:'https://test.site/'+(opts.url||''),runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window,d=w.document;
  t.after(()=>w.close());
  w.scrollTo=()=>{};w.HTMLMediaElement.prototype.play=()=>Promise.resolve();w.HTMLMediaElement.prototype.pause=()=>{};
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
  w.HTMLDialogElement.prototype.close=function(){this.open=false};
  w.AbortController=AbortController;w.setInterval=()=>{};
  w.fetch=(url,req)=>worker.fetch(new Request('https://test.site'+url,req),{DB});
  if(opts.saved)Object.assign(w.localStorage,opts.saved);
  const run=js=>runInContext(js,dom.getInternalVMContext());
  for(const s of d.scripts)run(s.src?read('client/'+s.getAttribute('src')):s.textContent);
  const get=sel=>d.querySelector(sel);
  const phase=s=>assert.equal(d.body.dataset.phase,s,get('#toast')?.textContent);
  const click=async sel=>{
    const el=get(sel);assert.ok(el,sel+' missing in '+run('S.phase'));assert.ok(!el.disabled,'Disabled '+sel);
    el.click();for(let i=0;i<100&&run('pending');i++)await sleep();
    assert.equal(run('pending'),false);
  };
  return {run,get,phase,click,cell:(x,y)=>click('[data-cell="'+x+','+y+'"]'),saved:()=>({...w.localStorage}),
    refresh:()=>run("sync(current,'read')")};
}
test('Two devices, lobby and link, draft sync, undo, multiple saves, resume, victory and rematch',async t=>{
  let a=phone(t);const create=async user=>{
    await user.click('#create');user.run('Object.assign(config,{wallTarget:0,monsterTarget:0})');
    await user.click('#startBtn');user.phase('lobby');assert.ok(user.get('.qr svg'));
    return user.run('current.id');
  };
  const id=await create(a);
  const b=phone(t,{url:'?join='+id});b.phase('join');assert.equal(b.get('#joinCode').value,id);await b.click('#joinNow');
  await a.refresh();a.phase('build');b.phase('build');
  await a.cell(0,0);await a.run("sync(current,'draft',{maze:current.draft})");
  a=phone(t,{saved:a.saved()});
  await a.click('#list');await a.click('[data-open="'+id+'"]');a.phase('build');assert.equal(a.run('S.buildStep'),'goal');
  await a.cell(1,0);await a.click('#validate');a.phase('waiting');await a.click('#undo');a.phase('build');
  await a.click('#menu');await a.click('#home');const id2=await create(a);assert.notEqual(id,id2);
  await a.click('#home');await a.click('#list');assert.equal(a.run('sessions.size'),2);
  await a.click('[data-open="'+id+'"]');
  await b.cell(0,0);await b.cell(1,0);await b.click('#validate');await a.click('#validate');await b.refresh();
  a.phase('play');b.phase('play');
  const [first,other]=a.run('myTurn()')?[a,b]:[b,a];
  assert.ok(other.get('[data-dir="N"]').disabled);await first.click('[data-dir="S"]');await other.refresh();
  assert.ok(first.get('[data-dir="N"]').disabled);await other.click('[data-dir="E"]');
  await first.refresh();first.phase('end');other.phase('end');await first.click('#maps');await first.click('[data-map="1"]');await first.click('#close');
  await first.click('#fresh');await other.refresh();await other.click('#accept');other.phase('build');await first.refresh();first.phase('build');
});
test('Hot Seat restored in the standalone file',async t=>{
  const a=phone(t,{local:true});await a.click('#playBtn');await a.click('#startBtn');await a.click('#ready');await a.cell(1,2);
  const b=phone(t,{local:true,saved:a.saved()});await b.click('#list');await b.click('[data-open]');b.phase('build');assert.equal(b.run('S.mazes[0].start.y'),2);
});
