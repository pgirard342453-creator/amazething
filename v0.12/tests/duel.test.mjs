import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {database} from '../scripts/sqlite.mjs';
const DB=database();
const config={width:4,height:4,wallTarget:1,monsterTarget:1,trapTarget:0,movingMonsters:false};
const maze={start:{x:0,y:0},goal:{x:1,y:0},monsters:[{x:2,y:2}],traps:[],walls:{'0,0,H':true}};
const key=i=>String(i).repeat(48);
async function send(action,seat,code,extra={},status=200){
  const res=await worker.fetch(new Request('https://local.test/api/duel',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,key:key(seat),code,round:1,...extra})}),{DB});
  const data=await res.json();assert.equal(res.status,status,JSON.stringify(data));return data;
}
async function pair(){
  const {code}=await send('create',0,null,{config,name:'Paul'});
  assert.match(code,/^[A-Z2-9]{6}$/);
  await send('join',1,code,{name:'Anne'});
  return code;
}
async function start(code){
  await Promise.all([0,1].map(p=>send('ready',p,code,{edit:0,maze})));
  return send('read',0,code);
}
test('Independent construction, access, simultaneous validation, hidden maps, duplicate moves',async()=>{
  const code=await pair();
  await send('join',2,code,{name:'Alex'},409);await send('read',2,code,{},403);
  await send('ready',0,code,{edit:0,maze:{...maze,goal:maze.start}},400);
  const a=await send('ready',0,code,{edit:0,maze});assert.equal(a.phase,'build');
  const b=await send('read',1,code);assert.deepEqual(b.ready,[true,false]);assert.equal(b.own.start,null);assert.ok(!JSON.stringify(b).includes('0,0,H'));
  await send('undo',0,code,{edit:1});
  await Promise.all([0,1].map(p=>send('ready',p,code,{edit:p?0:2,maze})));
  const v=await send('read',0,code);assert.equal(v.phase,'play');assert.ok(!v.mazes);assert.deepEqual(v.mobile,[]);assert.ok(!JSON.stringify(v).includes('0,0,H'));
  await send('undo',1,code,{edit:1},409);
  const p=v.active;
  await send('move',1-p,code,{turn:0,dir:'E'},409);
  const race=await Promise.allSettled([0,1].map(()=>send('move',p,code,{turn:0,dir:'S'})));
  assert.equal(race.filter(r=>r.status==='fulfilled').length,1);
  const after=await send('read',p,code);assert.equal(after.turns,1);assert.equal(after.result.kind,'wall');assert.equal(after.player.collisions,1);
  const win=await send('move',1-p,code,{turn:1,dir:'E'});
  assert.equal(win.phase,'end');assert.equal(win.winner,1-p);assert.equal(win.mazes.length,2);
  const offer=await send('offer',p,code,{kind:'same'});await send('accept',p,code,{offerId:offer.offer.id},409);
  const again=await send('accept',1-p,code,{offerId:offer.offer.id});
  assert.equal(again.round,2);assert.equal(again.turns,0);assert.equal(again.phase,'play');
  await send('move',again.active,code,{turn:0,dir:'E'},409);
  await send('move',again.active,code,{round:2,turn:0,dir:'E'});
  const o=await send('offer',0,code,{round:2,kind:'fresh'});
  const fresh=await send('accept',1,code,{round:2,offerId:o.offer.id});assert.equal(fresh.phase,'build');assert.equal(fresh.own.start,null);
});
test('Absolute setup and turn deadlines, invitation and storage expiry',async()=>{
  let t=Date.now();const orig=Date.now;Date.now=()=>t;
  try{
    const code=await pair();
    t+=599999;assert.equal((await send('ready',1,code,{edit:0,maze})).phase,'build');
    t+=1;assert.equal((await send('read',0,code)).phase,'expired');
    const lobby=await send('create',0,null,{config,name:'X'});t+=86400000;
    await send('join',1,lobby.code,{name:'Y'},409);
    const k=await pair();const v=await start(k);t+=48*3600000-1;
    const turn=await send('move',v.active,k,{dir:'S',turn:0});
    assert.equal(turn.deadline,t+48*3600000);t=turn.deadline;
    const f=await send('move',1-v.active,k,{dir:'E',turn:1});
    assert.equal(f.winner,v.active);assert.equal(f.reason,'timeout');
    t+=30*86400000;await send('read',0,k,{},404);
  }finally{Date.now=orig}
});
