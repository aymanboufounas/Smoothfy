'use strict';
// The renderer and main process share the same card IDs and bounds. Positions
// are fractions of the available travel, sizes are Windows logical pixels.
const BoardLayout=(()=>{
  const spec={
    clock:    [0,   0,304,134,'Clock'],
    calendar: [316, 0,232,134,'Calendar'],
    weather:  [0, 146,304,102,'Weather'],
    focus:    [316,146,232,102,'Focus'],
    tasks:    [0, 260,304, 88,'Today'],
    notes:    [316,260,232, 88,'Quick Notes'],
    music:    [0, 360,348,102,'Music'],
    network:  [360,360,188,102,'Network'],
    meters:   [0, 474,348,106,'Performance'],
    battery:  [360,474,188,106,'Battery']
  };
  const ids=Object.keys(spec);
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  function clean(raw){
    const out={};
    for(const id of ids){
      const r=raw?.[id];
      if(!r||![r.x,r.y,r.w,r.h].every(Number.isFinite)||r.w<=0||r.h<=0)continue;
      out[id]={x:clamp(r.x,0,1),y:clamp(r.y,0,1),w:clamp(Math.round(r.w),1,4096),h:clamp(Math.round(r.h),1,4096),hidden:r.hidden===true};
    }
    if(ids.every(id=>out[id]?.hidden))return {};
    return out;
  }
  function limit(id,r,W,H){
    const [,,bw,bh]=spec[id];
    const w=clamp(Math.round(r.w),Math.ceil(bw*.68),Math.min(W-12,bw*3));
    const h=clamp(Math.round(r.h),Math.ceil(bh*.68),Math.min(H-12,bh*3));
    return {x:clamp(Math.round(r.x),6,W-w-6),y:clamp(Math.round(r.y),6,H-h-6),w,h,hidden:!!r.hidden};
  }
  function save(r,W,H){
    return {x:r.x/Math.max(1,W-r.w),y:r.y/Math.max(1,H-r.h),w:r.w,h:r.h,hidden:r.hidden};
  }
  function defaults(W,H,icons){
    const x=icons&&W>=1080?108:Math.round(clamp(W*.019,12,38));
    const y=icons&&H>=670?96:Math.round(clamp(H*.027,12,34));
    // Reserve the island at the top and the folders at the bottom. The dock
    // can sit to the right on shorter displays.
    const sx=clamp((W*.5-x-115)/548,.71,1.35);
    const sy=clamp((H-y-266)/580,.70,1.35);
    const scaleX=Math.min(sx,sy*1.15),scaleY=Math.min(sy,sx*1.1);
    const result={};
    for(const id of ids){
      const [left,top,w,h]=spec[id];
      result[id]=limit(id,{x:x+left*scaleX,y:y+top*scaleY,w:w*scaleX,h:h*scaleY},W,H);
    }
    return result;
  }
  function resolve(raw,W,H,icons){
    const result=defaults(W,H,icons);
    for(const [id,r] of Object.entries(clean(raw))){
      const {w,h}=limit(id,r,W,H);
      result[id]=limit(id,{...r,x:r.x*(W-w),y:r.y*(H-h),w,h},W,H);
    }
    return result;
  }
  return {spec,ids,clean,limit,save,resolve,defaults,clamp};
})();
if(typeof module!=='undefined')module.exports=BoardLayout;
