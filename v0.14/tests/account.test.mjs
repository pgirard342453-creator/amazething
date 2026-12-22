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
