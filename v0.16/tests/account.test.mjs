import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {database} from '../scripts/sqlite.mjs';

const env={DB:database()};
async function request(path,user,body,status=200,origin='https://test.site'){
  const headers={'content-type':'application/json',origin};
  // This trusted header is supplied by the gateway. The dev server strips it.
  if(user)headers['oai-authenticated-user-id']=user;
  const res=await worker.fetch(new Request('https://test.site/api/'+path,{
    method:body?'POST':'GET',headers,body:JSON.stringify(body)
  }),env);
  assert.match(res.headers.get('cache-control'),/no-store/);
  const data=await res.json();
  assert.equal(res.status,status,JSON.stringify(data));
  return data;
}
const who=async user=>(await request('account',user)).profile;
const config={width:4,height:4,wallTarget:0,monsterTarget:0,trapTarget:0,movingMonsters:false};

test('Protected saves always require the current Sites identity and same origin',async()=>{
  assert.equal(await who(null),null);
  const profile=await who('one');
  assert.match(profile,/^[a-f0-9]{64}$/);assert.notEqual(profile,await who('two'));
  const list={action:'list',profile};
  await request('saves',null,list,401);
  await request('saves','two',list,401);
  await request('saves','one',list,403,'https://other.example');
  await request('saves','one',{...list,action:'save',rev:0,id:'local-'+'f'.repeat(20),state:{}},400);
  assert.deepEqual((await request('saves','one',list)).saves,[]);
});
test('Online seats belong to verified owners, with no transfer of the rival’s map or keys',async()=>{
  const profile=await who('red'),other=await who('blue'),outsider=await who('grey');
  const {code}=await request('duel','red',{config,action:'create',profile,name:'Red'});
  const join=await request('duel','blue',{code,action:'join',profile:other,name:'Blue'});
  assert.equal(join.seat,1);
  await request('duel','grey',{code,action:'read',profile:outsider},403);
  await request('duel','grey',{code,action:'read',profile},401);
  await request('duel',null,{code,action:'read',key:'7'.repeat(48)},403);
  const maze={start:{x:1,y:1},goal:{x:2,y:1},walls:{},monsters:[],traps:[]};
  await request('duel','red',{code,action:'ready',round:1,edit:0,profile,maze});
  const list=await request('saves','blue',{action:'list',profile:other});
  const opponent=list.saves[0];
  assert.ok(!opponent.key&&!opponent.view.mazes);assert.equal(opponent.view.own.start,null);
  assert.ok(!JSON.stringify(list).includes(profile));
  await request('saves','grey',{action:'remove',profile:outsider,id:code},404);
  await request('saves','blue',{action:'remove',profile:other,id:code});
  assert.equal((await request('saves','blue',{action:'list',profile:other})).saves.length,0);
  assert.equal((await request('saves','red',{action:'list',profile})).saves.length,1);
});
test('Import needs the local key, cannot claim an existing owner, and preserves guest access',async()=>{
  const key='1'.repeat(48),profile=await who('importer');
  const {code}=await request('duel',null,{action:'create',name:'A',config,key});
  await request('duel','importer',{action:'link',profile,code,key:'2'.repeat(48)},403);
  await request('duel','importer',{action:'link',profile,code,key});
  await request('duel','another',{action:'link',profile:await who('another'),code,key},409);
  assert.equal((await request('duel',null,{action:'read',code,key})).seat,0);
  assert.equal((await request('duel','importer',{action:'read',code,profile})).seat,0);
});

test('The server checks all rooms, rejects skips and preserves high scores and recent checkpoints',async()=>{
  const user='solo-verified',profile=await who(user);
  const save=(level,steps,stamp,status)=>request('saves',user,{action:'solo',profile,level,steps,stamp,stars:3},status);
  const paths=JSON.parse((await import('node:fs')).readFileSync('tests/solutions.json','utf8'));
  await save(1,paths[1],1,409);
  await save(21,paths[21],1,409);
  await save(49,paths[49],1,409);
  await save(50,'',1,400);
  assert.equal((await save(20,'EEEEEE',2)).row.attempt,'EEEEEE');
  await save(21,paths[21],3,409);
  await save(0,'EEX',2,400);
  assert.equal((await save(0,'EE',3)).row.stars,0);
  for(const [i,path] of paths.entries()){
    const {row}=await save(i,path,4+i);
    assert.equal(row.stars,3);
  }
  await save(0,'EEN',500);
  await save(0,'E',400);
  assert.equal((await save(0,'WEENEENNN',300)).row.stars,3);
  const {campaign}=await request('saves',user,{profile,action:'list'});
  assert.equal(campaign.length,50);
  assert.equal(campaign[0].attempt,'EEN');
  assert.equal(campaign[0].record,8);
});
