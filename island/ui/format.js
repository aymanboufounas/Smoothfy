'use strict';
const fmt=(()=>{
  function lrc(text){
    const offset=Number(text.match(/\[offset:([+-]?\d+)\]/i)?.[1]||0)/1000;
    const rows=[];
    for(const line of text.split(/\r?\n/)){
      const tags=[...line.matchAll(/\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g)];
      const value=line.replace(/\[[^\]]*\]/g,'').trim();
      if(!value)continue;
      for(const [,m,s,ms] of tags){
        if(rows.length>=5000)break;
        rows.push({at:Math.max(0,Number(m)*60+Number(s)+Number('0.'+(ms||'0'))-offset),text:value});
      }
    }
    return rows.sort((a,b)=>a.at-b.at);
  }
  const clock=()=>new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  const time=n=>Number.isFinite(n)?Math.floor(Math.max(0,n)/60)+':'+String(Math.max(0,Math.floor(n))%60).padStart(2,'0'):'–:––';
  const esc=x=>String(x??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  function active(rows,pos){let l=0,r=rows.length;while(l<r){let mid=(l+r)>>1;if(rows[mid].at<=pos)l=mid+1;else r=mid}return l-1}
  const units={temp:' °C',ram:'%',gpu:'%',cpu:'%',vram:' MiB',power:' W',fan:'%'};
  const unit=(k,v)=>v==null||!Number.isFinite(v)?'—':Math.round(v)+units[k];
  function widget(w,metrics){
    if(w.kind==='metric')return unit(w.value,metrics[w.value]);
    if(w.kind==='clock')return new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:w.value});
    if(w.kind==='countdown'){
      const min=Math.max(0,Math.ceil((Date.parse(w.value)-Date.now())/60000));
      return min>1440?Math.floor(min/1440)+'d '+Math.floor(min%1440/60)+'h':Math.floor(min/60)+'h '+min%60+'m';
    }
    return w.value;
  }
  return {lrc,time,clock,esc,active,widget,unit};
})();
if(typeof module!=='undefined')module.exports=fmt;
