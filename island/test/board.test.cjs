'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {clean,save,resolve,limit,ids}=require('../ui/board-layout.js');

test('the ten independent cards fit in common Windows work areas and leave the island clear',()=>{
  for(const [W,H] of [[1024,600],[1280,680],[1366,720],[1478,862],[1536,815],[1920,1040],[2560,1392]]){
    for(const icons of [true,false]){
      const cards=resolve({},W,H,icons);
      assert.equal(Object.keys(cards).length,10);
      if(icons&&W>=1080)assert.ok(cards.clock.x>=105);
      for(const [i,id] of ids.entries()){
        const r=cards[id];
        assert.ok(r.x>=6&&r.y>=6&&r.x+r.w<=W-6&&r.y+r.h<=H-6);
        assert.ok(r.y>=64||r.x+r.w<=W/2-103,id+' covers the island on '+W);
        for(const other of ids.slice(i+1)){
          const b=cards[other];
          assert.ok(r.x+r.w<=b.x||b.x+b.w<=r.x||r.y+r.h<=b.y||b.y+b.h<=r.y,id+' overlaps '+other);
        }
      }
    }
  }
});
test('saved geometry survives restarts, clamps to a smaller screen and leaves untouched cards responsive',()=>{
  const w=1536,h=862;
  const defaults=resolve({},w,h,false);
  const clock={x:1080,y:465,w:382,h:176,hidden:false};
  const draft={clock:save(clock,w,h),battery:save({...defaults.battery,hidden:true},w,h)};
  const loaded=JSON.parse(JSON.stringify(draft)),restored=resolve(loaded,w,h,false);
  assert.deepEqual(restored.clock,clock);assert.ok(restored.battery.hidden);
  assert.deepEqual(restored.calendar,defaults.calendar);
  assert.deepEqual(resolve(loaded,w,h,true).clock,clock);
  const small=resolve(loaded,1024,600,false).clock;
  assert.ok(small.x+small.w<=1018&&small.y+small.h<=594);
  assert.equal(limit('clock',{x:-300,y:-880,w:4000,h:6000},800,540).x,6);
});
test('layout storage validates keys, recovers from hidden or invalid data and keeps only bounded numbers',()=>{
  assert.deepEqual(clean({clock:{x:1,y:1,w:NaN,h:10},bad:{}}),{});
  const malicious={x:-999,y:4,w:10000,h:42,hidden:true,extra:'ignored'};
  assert.deepEqual(clean({weather:malicious}),{weather:{x:0,y:1,w:4096,h:42,hidden:true}});
  assert.deepEqual(clean(Object.fromEntries(ids.map(id=>[id,malicious]))),{});
});

