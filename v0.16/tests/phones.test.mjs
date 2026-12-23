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
  const html=read(opts.local?'.local/labyrinthe-duel-v0-16.html':'client/index.html');
  const dom=new JSDOM(html,{url:'https://test.site/'+(opts.url||''),runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window,d=w.document;
  t.after(()=>w.close());
  w.scrollTo=()=>{};w.HTMLMediaElement.prototype.play=()=>Promise.resolve();w.HTMLMediaElement.prototype.pause=()=>{};
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
  w.HTMLDialogElement.prototype.close=function(){this.open=false};
  w.AbortController=AbortController;w.setInterval=()=>{};
  w.fetch=(url,req)=>{
    if(opts.offline)throw Error('offline');
    const request=new Request('https://test.site'+url,req);
    if(opts.user)request.headers.set('oai-authenticated-user-id',opts.user);
    return worker.fetch(request,{DB});
  };
  if(opts.journal)Object.assign(w.sessionStorage,opts.journal);
  if(opts.saved)Object.assign(w.localStorage,opts.saved);
  const run=js=>runInContext(js,dom.getInternalVMContext());
  for(const s of d.scripts)run(s.src?read('client/'+s.getAttribute('src')):s.textContent);
  const get=sel=>d.querySelector(sel);
  const phase=s=>assert.equal(d.body.dataset.phase,s,get('#toast')?.textContent);
  const click=async sel=>{
    await run('accountReady');
    const el=get(sel);assert.ok(el,sel+' missing in '+run('S.phase'));assert.ok(!el.disabled,'Disabled '+sel);
    el.click();for(let i=0;i<100&&run('pending');i++)await sleep();
    assert.equal(run('pending'),false);
  };
  const settle=async()=>{
    await run('accountReady');await run('refreshing');
    for(let i=0;i<200&&run('waitingForCloud()||inFlight.size');i++)await sleep();
    assert.ok(!run('waitingForCloud()'),run('current?.error')||get('#toast')?.textContent);
  };
  return {run,get,phase,click,settle,cell:(x,y)=>click('[data-cell="'+x+','+y+'"]'),saved:()=>({...w.localStorage}),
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
  assert.ok(other.get('[data-dir="N"]').disabled);
  await other.click('[data-view="rival"]');
  assert.ok(other.get('.pawn .hero'+first.run('S.active')));
  assert.equal(other.get('.pawn').style.top,'0%');
  assert.ok(!other.get('[data-dir]'));
  await first.click('[data-dir="S"]');await other.refresh();
  assert.equal(other.get('.pawn').style.top,'12.5%');
  assert.equal(other.get('[data-view=rival]').getAttribute('aria-pressed'),'true');
  assert.ok(!other.get('.trail'));assert.ok(!other.get('[data-dir]'));
  other.run("window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}))");
  assert.equal(other.run('pending'),false);assert.equal(other.run('S.turns'),1);
  await other.click('#backToMe');
  assert.equal(other.get('.pawn').style.top,'0%');
  assert.ok(other.get('.pawn .hero'+other.run('S.active')));
  first.run('delete current.view.watch; storeGame(current)');
  const legacy=phone(t,{saved:first.saved()});
  await legacy.click('#list');await legacy.click('[data-open="'+id+'"]');await legacy.refresh();
  assert.ok(legacy.get('[data-view=rival]'));
  assert.ok(first.get('[data-dir="N"]').disabled);await other.click('[data-dir="E"]');
  await first.refresh();first.phase('end');other.phase('end');await first.click('#maps');await first.click('[data-map="1"]');await first.click('#close');
  await first.click('#fresh');await other.refresh();await other.click('#accept');other.phase('build');await first.refresh();first.phase('build');
});
test('Hot Seat restored in the standalone file',async t=>{
  const a=phone(t,{local:true});await a.click('#playBtn');await a.click('#startBtn');await a.click('#ready');await a.cell(1,2);
  const b=phone(t,{local:true,saved:a.saved()});await b.click('#list');await b.click('[data-open]');b.phase('build');assert.equal(b.run('S.mazes[0].start.y'),2);
});
test('Monster help opens independently by touch or keyboard and closes on Escape or outside click',async t=>{
  for(const local of [true,false]){
    const user=phone(t,{local});await user.click(local?'#playBtn':'#create');
    const tip=()=>user.get('#monsterTip'),toggle=()=>user.get('#mmToggle');
    assert.ok(tip().hidden);
    await user.click('#monsterHelp');
    assert.ok(!tip().hidden);assert.match(tip().textContent,/au hasard/);assert.match(tip().textContent,/Cachés/);
    assert.equal(toggle().getAttribute('aria-checked'),'false');
    user.run("window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))");
    user.phase('config');assert.ok(tip().hidden);
    user.get('#monsterHelp').focus();assert.ok(!tip().hidden);
    user.get('.setup h1').click();assert.ok(tip().hidden);
    await user.click('#mmToggle');assert.equal(toggle().getAttribute('aria-checked'),'true');
    await user.click('[data-step="monsterTarget"][data-d="-1"]');
    assert.ok(toggle().disabled);await user.click('#monsterHelp');assert.ok(!tip().hidden);
    await user.click('#monsterHelp');assert.ok(tip().hidden);
  }
});

test('Guest mode, explicit import, second device, authenticated changes and account isolation',async t=>{
  const guest=phone(t);await guest.click('#account');
  assert.equal(guest.get('#signin').getAttribute('target'),'_top');
  assert.match(guest.get('#signin').href,/signin-with-chatgpt\?return_to=/);
  await guest.click('#home');await guest.click('#playBtn');await guest.click('#startBtn');
  await guest.click('#ready');await guest.cell(0,0);
  const local=guest.saved(),id=guest.run('current.id');
  const a=phone(t,{user:'test-1',url:'?account=1',saved:local});
  await a.settle();a.phase('account');assert.equal(a.run('sessions.size'),0);
  assert.match(a.get('#logout').href,/signout-with-chatgpt/);
  await a.click('[data-import]');assert.equal(a.run('sessions.size'),1);
  await a.click('#list');await a.click('[data-open]');a.phase('build');
  await a.cell(2,2);await a.settle();assert.deepEqual(a.saved(),local);
  const b=phone(t,{user:'test-1'});await b.settle();await b.click('#list');
  await b.click('[data-open="'+id+'"]');b.phase('build');
  assert.equal(b.run('S.mazes[0].goal.y'),2);assert.deepEqual(b.saved(),{});
  const stranger=phone(t,{user:'test-2'});await stranger.settle();
  assert.equal(stranger.run('sessions.size'),0);
  await b.click('#menu');await b.click('#home');await b.click('#list');
  await b.click('[data-forget]');await b.click('[data-remove]');await b.settle();
  assert.equal(b.run('sessions.size'),0);
  const guest2=phone(t,{saved:local});await guest2.click('#list');await guest2.click('[data-open]');
  assert.equal(guest2.run('S.mazes[0].goal'),null);
});
test('Hot Seat sync preserves two conflicting versions and resumes the turn on another device',async t=>{
  const user='two-writers',a=phone(t,{user});
  await a.click('#playBtn');a.run('Object.assign(config,{wallTarget:0,monsterTarget:0})');
  await a.click('#startBtn');await a.click('#ready');await a.cell(0,0);await a.settle();
  const b=phone(t,{user});await b.click('#list');await b.click('[data-open]');await b.settle();
  await a.cell(1,0);await a.click('#validate');await a.click('#ready');await a.cell(0,0);
  await a.cell(1,0);await a.click('#validate');await a.click('#ready');
  await a.click('[data-dir="S"]');await a.settle();
  await b.cell(4,4);await b.settle();
  const c=phone(t,{user});await c.settle();
  assert.equal(c.run('sessions.size'),2);
  assert.equal(c.run("ordered().find(s=>s.state.phase==='build').state.mazes[0].goal.x"),4);
  await c.click('#list');await c.click('[data-open="'+a.run('current.id')+'"]');
  c.phase('moveResult');assert.equal(c.run('S.turns'),1);
  await c.click('#ack');await c.click('#ready');await c.click('[data-dir="E"]');await c.click('#ack');
  c.phase('end');await c.settle();
});
test('Account duel is playable across devices without a browser key and can face a guest',async t=>{
  const user='host',host=phone(t,{user});await host.click('#create');
  host.run('Object.assign(config,{wallTarget:0,monsterTarget:0})');
  await host.click('#startBtn');host.phase('lobby');
  const id=host.run('current.id');assert.deepEqual(host.saved(),{});
  const other=phone(t,{url:'?join='+id});await other.click('#joinNow');
  await host.refresh();host.phase('build');await host.cell(0,0);
  await host.run("sync(current,'draft',{maze:current.draft})");
  const second=phone(t,{user});await second.click('#list');await second.click('[data-open]');
  second.phase('build');assert.equal(second.run('S.buildStep'),'goal');
  assert.equal(second.run('current.key'),undefined);await second.cell(1,0);await second.click('#validate');
  await other.cell(0,0);await other.cell(1,0);await other.click('#validate');
  await second.refresh();second.phase('play');other.phase('play');
  const remote=phone(t,{user:'invited',saved:other.saved()});await remote.click('#account');await remote.settle();
  await remote.click('[data-import]');await remote.click('#list');await remote.click('[data-open]');
  assert.equal(remote.run('remote().seat'),1);
  const move=second.run('myTurn()')?second:remote;
  await move.click('[data-dir="E"]');move.phase('end');await host.refresh();host.phase('end');
  const restored=phone(t,{user:'invited'});await restored.click('#list');await restored.click('[data-open]');restored.phase('end');
  assert.equal(restored.run('S.winner'),host.run('S.winner'));
  await Promise.all([host,second,other,remote,restored].map(device=>device.settle()));
});
test('Account journal retries after network failure and stays separate from guest storage',async t=>{
  const opts={user:'offline-login'},a=phone(t,opts);await a.click('#playBtn');opts.offline=true;
  await a.click('#startBtn');await a.click('#ready');await a.cell(3,3);
  assert.deepEqual(a.saved(),{});assert.ok(a.run('waitingForCloud()'));
  const journal=JSON.parse(a.run('JSON.stringify(sessionStorage)'));
  const b=phone(t,{user:opts.user,journal});await b.settle();await b.click('#list');await b.click('[data-open]');
  assert.equal(b.run('S.mazes[0].start.x'),3);
  const anonymous=phone(t,{journal});await anonymous.settle();assert.equal(anonymous.run('sessions.size'),0);
  const offline=phone(t,{offline:true});await offline.click('#playBtn');await offline.click('#startBtn');
  assert.equal(Object.keys(offline.saved()).length,1);
});

const soloPaths=JSON.parse(fs.readFileSync('tests/solutions.json','utf8'));
async function walk(user,path){
  for(const c of path)await user.click(c==='X'?'#makeEcho':c==='.'?'#waitTurn':'[data-dir="'+c+'"]');
}
test('Standalone solo campaign, controls, memory, all world transitions, final boss, saved stars',async t=>{
  let a=phone(t,{local:true});
  await a.click('#solo');a.phase('atlas');
  await a.click('[data-level="1"]');assert.ok(a.get('#enterSolo').disabled);
  await a.click('[data-level="0"]');await a.click('#enterSolo');
  for(const [i,path] of soloPaths.entries()){
    if(i){
      await a.click('#nextSolo');
      if(a.get('#enterSolo'))await a.click('#enterSolo');
    }
    a.phase('solo');
    if([2,12,21,29,36].includes(i))await a.click('#skipLook');
    await a.click('#soloHelp');await a.click('#dismiss');
    if(i===3){
      await walk(a,path.slice(0,6));
      a=phone(t,{local:true,saved:a.saved()});
      await a.click('#solo');
      assert.match(a.get('#enterSolo').textContent,/Reprendre · tour 5/);
      await a.click('#enterSolo');await walk(a,path.slice(6));
    }else await walk(a,path);
    a.phase('soloResult');
    assert.equal(a.get('.star-row').getAttribute('aria-label'),'3 étoiles sur 3');
  }
  assert.match(a.get('.finish').textContent,/Azhur est vaincu/);
  assert.match(a.get('.finish').textContent,/150 \/ 150/);
  await a.click('#home');a.phase('home');
  const b=phone(t,{local:true,saved:a.saved()});
  await b.click('#solo');assert.match(b.get('.chapter-count').textContent,/150 \/ 150/);
});
test('Guest solo stars import by choice, cross-device checkpoint and account isolation',async t=>{
  const guest=phone(t);
  await guest.click('#solo');await guest.click('#enterSolo');
  await walk(guest,soloPaths[0]);guest.phase('soloResult');
  const a=phone(t,{user:'solo1',saved:guest.saved()});
  await a.click('#account');await a.settle();
  await a.click('#importSolo');await a.settle();
  await a.click('#solo');assert.match(a.get('.chapter-count').textContent,/3 \/ 150/);
  await a.click('#enterSolo');await walk(a,'NN');
  await a.click('#toMap');await a.settle();
  const b=phone(t,{user:'solo1'});await b.settle();await b.click('#solo');
  assert.match(b.get('#enterSolo').textContent,/Reprendre · tour 2/);
  await b.click('#enterSolo');await walk(b,soloPaths[1].slice(2));await b.settle();b.phase('soloResult');
  assert.match(b.get('.finish').textContent,/6 \/ 150/);
  const c=phone(t,{user:'solo2'});await c.settle();await c.click('#solo');
  assert.match(c.get('.chapter-count').textContent,/0 \/ 150/);
});

test('Swipe, keyboard, menu, retry and recovery of queued solo actions',async t=>{
  const a=phone(t,{user:'player-queue'});await a.settle();
  await a.click('#solo');await a.click('#enterSolo');
  a.run(`{
    const board=document.querySelector('.solo-board');
    for(const [type,clientX] of [['pointerdown',30],['pointerup',100]]){
      board.dispatchEvent(new PointerEvent(type,{bubbles:true,isPrimary:true,pointerId:1,clientX,clientY:75}));
    }
    window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));
  }`);
  assert.match(a.get('.solo-score').textContent,/2 \/ 10/);
  const journal=a.run('({...sessionStorage})');
  const b=phone(t,{user:'player-queue',journal});await b.settle();await b.click('#solo');
  assert.match(b.get('#enterSolo').textContent,/Reprendre · tour 2/);
  await b.click('#enterSolo');await b.click('#menu');await b.click('#toMap');b.phase('atlas');
  await b.click('#enterSolo');await b.click('#retrySolo');await b.click('#againSolo');
  assert.match(b.get('.solo-score').textContent,/0 \/ 10/);
  await b.click('#toMap');await b.settle();
  const c=phone(t,{user:'player-queue'});await c.settle();await c.click('#solo');
  assert.match(c.get('#enterSolo').textContent,/Jouer le niveau 1/);
});

test('The challenge tab is immediately accessible and keeps a separate checkpoint from the original adventure',async t=>{
  const saved={'amaze:solo:v1':JSON.stringify({outbox:[],rows:{
    0:{level:0,stamp:1,record:8,stars:3,attempt:'',proof:soloPaths[0],fastest:soloPaths[0]},
    1:{level:1,stamp:2,record:null,stars:0,attempt:'NN'}
  }})};
  const a=phone(t,{saved});await a.click('#solo');
  assert.match(a.get('#enterSolo').textContent,/Reprendre · tour 2/);
  await a.click('[data-route="1"]');
  assert.match(a.get('#enterSolo').textContent,/Jouer le niveau 21/);
  await a.click('[data-world="7"]');assert.ok(a.get('[data-level="49"]'));
  assert.ok(a.get('#enterSolo').disabled);
  await a.click('#followSolo');await a.click('#enterSolo');
  assert.equal(a.get('.lit-crystal .order-mark').textContent,'1');
  await walk(a,'EEEEEE');assert.equal(a.get('.lit-crystal .order-mark').textContent,'2');
  const b=phone(t,{saved:a.saved()});await b.click('#solo');
  assert.match(b.get('#enterSolo').textContent,/Reprendre · tour 6/);
  await b.click('[data-route="0"]');assert.match(b.get('#enterSolo').textContent,/Reprendre · tour 2/);
  await b.click('[data-level="0"]');assert.match(b.get('.quest').textContent,/Record · 8/);
  await b.click('[data-route="1"]');await b.click('#enterSolo');
  await walk(b,soloPaths[20].slice(6));b.phase('soloResult');
  await b.click('#nextSolo');assert.ok(b.get('#skipLook'));
  const c=phone(t,{user:'challenge-import',saved:b.saved()});await c.settle();
  await c.click('#account');await c.settle();await c.click('#importSolo');await c.settle();
  const next=phone(t,{user:'challenge-import'});await next.settle();await next.click('#solo');
  await next.click('[data-route="1"]');
  assert.match(next.get('#enterSolo').textContent,/Jouer le niveau 22/);
  assert.match(next.get('.route-bar').textContent,/6 \/ 150/);
});
test('A complete v0.15 save resumes at the first new challenge and keeps the original scores',async t=>{
  const rows=soloPaths.slice(0,20).map((proof,level)=>({proof,level,stars:3,record:proof.replace(/X/g,'').length,stamp:level+1,attempt:''}));
  const a=phone(t,{saved:{'amaze:solo:v1':JSON.stringify({rows,outbox:[]})}});
  await a.click('#solo');assert.match(a.get('#enterSolo').textContent,/Jouer le niveau 21/);
  assert.match(a.get('.route-bar').textContent,/60 \/ 150/);
  await a.click('[data-route="0"]');assert.ok(a.get('[data-level="19"][aria-pressed=true]'));
  assert.match(a.get('#enterSolo').textContent,/Rejouer le niveau/);
});
