import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeCourier,routes} from '../public/js/courier.js';
import {NPCS} from '../public/js/level.js';
import {WAYS} from '../public/js/far.js';
test('postal trials use real stops, track personal best and never touch the game save',()=>{
 const storage=new Map(), c=makeCourier(NPCS,WAYS,{get:k=>storage.get(k),set:(k,v)=>storage.set(k,v)},()=>{});
 routes.forEach(([, ,ids],i)=>{
  for(const seconds of [1,2]){
   c.begin(i);
   ids.forEach(id=>{const a=c.aim().at;assert.equal(a.id,id);c.tick(seconds,a,i>=2)});
   assert.equal(c.running,false);assert.equal(c.best(i),ids.length-1);
  }
 });
 assert.equal(storage.size,4);
 c.begin(0);c.tick(1,c.aim().at,true);assert.equal(c.aim(),null);
 c.begin(1);c.stop();assert.equal(c.running,false);
});