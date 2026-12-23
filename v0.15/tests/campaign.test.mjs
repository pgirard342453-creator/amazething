import test from 'node:test';
import fs from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';

const C=runInNewContext(fs.readFileSync('client/campaign.js','utf8')+'\nCampaign');
const paths=JSON.parse(fs.readFileSync('tests/solutions.json','utf8'));
const play=(n,path)=>C.replay(C.levels[n-1],path);

test('20 authored rooms across 8 worlds, with 60 reachable stars',()=>{
  assert.equal(C.worlds.length,8);
  assert.equal(C.levels.length,20);
  assert.equal(paths.length,C.levels.length);
  assert.equal(new Set(C.levels.map(l=>l.name)).size,20);
  for(let i=0;i<8;i++)assert.ok(C.levels.filter(l=>l.world===i).length>=2);
  for(const l of C.levels){
    assert.equal(l.h*l.w,l.tiles.length);
    assert.ok(l.start>=0&&l.exit>=0);
    for(const [a,b] of l.walls)assert.equal(C.manhattan(l,a,b),1,l.name);
    for(const r of l.patrols)for(const p of r)assert.notEqual(l.tiles[p],'#');
    assert.equal(l.portals.length%2,0);
    const s=C.replay(l,paths[l.index]);
    assert.ok(s?.won&&!s.lost,l.name);
    assert.equal(s.taken.length,l.loot.length);
    assert.equal(C.stars(l,s).filter(Boolean).length,3,l.name);
    assert.equal(C.replay(l,paths[l.index]+'S'),null);
  }
});
test('Walls, locked exits, invalid actions and the collapse timer',()=>{
  assert.equal(play(1,'X'),null);
  assert.equal(play(1,'.'),null);
  assert.equal(play(1,'ES!'),null);
  assert.equal(play(1,'N'.repeat(5001)),null);
  const s=play(1,'NN');
  assert.equal(s.revealed.length,1);assert.equal(s.crashes,1);
  assert.ok(play(3,'NNNNESEEENE').event==='locked');
  const end=play(6,'.'.repeat(31));
  assert.ok(end.lost&&!end.won);
  assert.equal(play(6,'.'.repeat(32)),null);
});
test('Echo replays the route, holds the plate, and can be replaced',()=>{
  const l=C.levels[3],s=play(4,'NWWWX');
  assert.equal(s.pos,l.start);assert.equal(s.turn,4);
  for(let i=0;i<4;i++){assert.ok(!C.open(l,s));C.tick(l,s,'.')}
  assert.ok(C.open(l,s));
  C.tick(l,s,'E');assert.ok(C.open(l,s));
  C.tick(l,s,'X');assert.ok(!C.open(l,s));
  assert.equal(play(4,'EE').event,'gate');
});
test('Ice, moving patrols, lures, clockwork gates, fog and dragon attacks',()=>{
  const ice=play(12,'N');assert.equal(ice.turn,1);assert.equal(ice.taken.length,1);
  assert.equal(play(9,'........NN').hits,1);
  assert.equal(play(10,'EE').hits,1);assert.equal(play(10,'EXEE').hits,0);
  assert.equal(play(14,'E.E').event,'shutter');
  assert.equal(C.lit(C.levels[16],play(17,''),C.levels[16].exit),false);
  assert.ok(play(20,'NN').beam.row);
  assert.equal(play(20,'NN.').hits,1);
});
