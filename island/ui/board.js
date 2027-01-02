'use strict';
// One shaped renderer hosts all the cards. Timers and system samples update
// their own faces so a keystroke or drag never loses its target.
const desk=(()=>{
  const {spec,ids,clean,limit,resolve,save,clamp}=BoardLayout;
  let root,places={},saved={},draft={},icons=true,editing=false,drag=null,writing=false;
  let today='',week=0,region='',errorTimer;
  const traffic=[];
  const symbols={
    wireless:'M2 8Q12 0 22 8M5.3 11.6Q12 6 18.7 11.6M8.5 15Q12 12 15.5 15M12 18.5v.1',
    battery:'M3 6h15q2 0 2 2v8q0 2-2 2H3q-2 0-2-2V8q0-2 2-2ZM23 10v4M5 10v4m3-4v4m3-4v4m3-4v4',
    note:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 8h18M8 13h8M8 17h5M8 2v3m8-3v3',
    checked:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2Zm3 9 3 3 6-6',
    screen:'M4 5h16v12H4zM2 20h20',
    back:'m15 5-7 7 7 7',forward:'m9 5 7 7-7 7',
    corner:'m5 19 14-14m-6 14 6-6',
    drag:'M4 4h.01M4 12h.01M4 20h.01M12 4h.01M12 12h.01M12 20h.01M20 4h.01M20 12h.01M20 20h.01',
    cpu:'M5 5h14v14H5zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
    card:'M2 6h20v12H2zM5 10v4m3-4v4m3-4v4m4-2a2 2 0 1 1 4 0 2 2 0 1 1-4 0'
  };
  const mark=n=>symbols[n]?`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${n==='drag'?3.6:1.8}" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[n]}"/></svg>`:icon(n);
  const command=(action,label,symbol,attr='')=>`<button type="button" data-do="${action}" aria-label="${label}" title="${label}" ${attr}>${mark(symbol)}</button>`;
  const local=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
  function store(key,value){
    try{localStorage.setItem(key,JSON.stringify(value))}
    catch{error('Could not save your changes on this device.')}
  }
  const scene=`<svg viewBox="0 0 320 100" preserveAspectRatio="none" class="vista" aria-hidden="true">
    <path d="M0 87 24 81 41 82 63 74 80 84 96 82 118 70 129 71 141 65 158 77 179 71 194 79 206 77 245 88 284 81 320 86V100H0Z" fill="#353154"/>
    <path d="M0 89 43 84 68 89 91 86 115 78 127 80 153 69 170 80 181 78 198 85 219 84 246 91 277 87 320 94V100H0Z" fill="#211e40"/>
    <path d="M0 94 58 88 93 92 129 84 154 89 173 86 224 95 267 91 320 89V100H0Z" fill="#15152d"/></svg>`;
  function calendar(){
    const start=new Date();
    start.setHours(12,0,0,0);start.setDate(start.getDate()-(start.getDay()+6)%7+week*14);
    const label=week?new Date(start):new Date();if(week)label.setDate(label.getDate()+6);
    return `<div class="miniMonth">${command('earlier','Earlier dates','back')}
      <button data-do="date" data-day="${dateKey(label)}">${label.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</button>
      ${command('later','Later dates','forward')}</div>
      <div class="fortnight">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(t=>'<span>'+t+'</span>').join('')}
      ${Array.from({length:14},(_,i)=>{
        const d=new Date(start);d.setDate(d.getDate()+i);
        const key=dateKey(d);
        return `<button data-do="date" data-day="${key}" aria-label="${key}" class="${key===today?'now':''} ${d.getMonth()!==label.getMonth()?'faint':''} ${tasks.some(t=>t.day===key&&!t.done)?'marked':''}">${d.getDate()}</button>`;
      }).join('')}</div>`;
  }
  function weather(){
    const f=forecast,[symbol,desc]=condition(f?.code,f?.night),day=f?.days?.[0];
    const detail=weatherError?'Update failed':f?desc:loadingWeather?'Updating…':'Choose your city';
    return `<button class="weatherTile ${f?.night?'night':'day'}" data-act="showTab" data-value="weather">
      ${scene}<span class="skySign ${f?symbol:'sun'}">${mark(f?symbol:'sun')}</span>
      <span class="place"><b class="clamp">${esc(city?.name||'Weather')}</b><small class="clamp">${esc(detail)}</small></span>
      <span class="temp">${f?esc(f.temp)+'°':city?'—':mark('plus')}
      ${day?`<small>H: ${esc(day.high)}° &nbsp; L: ${esc(day.low)}°</small>`:''}</span></button>`;
  }
  const modes=[['Work',25],['Deep work',50],['Break',5],['Rest',15]];
  const timerKey='smooth-focus-v1',noteKey='smooth-notes-v1';
  let focus={mode:0,remaining:1500,end:0};
  function readFocus(){
    const f=local(timerKey,null);
    if(f&&Number.isInteger(f.mode)&&modes[f.mode]&&Number.isFinite(f.end)&&Number.isFinite(f.remaining))
      focus={mode:f.mode,remaining:clamp(f.remaining,0,modes[f.mode][1]*60),end:clamp(f.end,0,Date.now()+3000000)};
  }
  function focusTime(){return focus.end?Math.max(0,Math.ceil((focus.end-Date.now())/1000)):focus.remaining}
  function focusMarkup(){
    const run=!!focus.end;
    return `<div class="timerDisc">${command('timer',run?'Pause focus':'Start focus',run?'pause':'play')}</div>
      <div class="timerText"><span id="focusLabel">Focus</span><b id="remaining"></b>
      <div><button data-do="mode" title="Change duration" aria-label="Change duration">${mark('screen')}${modes[focus.mode][0]}</button>
      ${command('resetTime','Reset timer','refresh')}</div></div>`;
  }
  function updateTimer(){
    const remaining=focusTime();
    if(focus.end&&!remaining){
      focus.remaining=focus.end=0;store(timerKey,focus);render('focus');
    }
    $('#remaining').textContent=two(Math.floor(remaining/60))+':'+two(remaining%60);
    $('#focusLabel').textContent=remaining?'Focus':'Finished';
    $('#face-focus').style.setProperty?.('--progress',remaining*100/(modes[focus.mode][1]*60)+'%');
  }
  function timerAction(action){
    if(action==='timer'){
      focus.remaining=focusTime()||modes[focus.mode][1]*60;
      focus.end=focus.end?0:Date.now()+focus.remaining*1000;
    }else{
      if(action==='mode')focus.mode=(focus.mode+1)%modes.length;
      focus.remaining=modes[focus.mode][1]*60;focus.end=0;
    }
    store(timerKey,focus);render('focus');updateTimer();
  }
  function taskRows(){
    const due=tasks.filter(t=>t.day===today),todo=due.filter(t=>!t.done);
    return {count:(due.length-todo.length)+'/'+due.length,items:todo.map(t=>
      `<button class="tickRow" data-act="toggleTask" data-value="${esc(t.id)}"><i></i><span dir="auto" class="clamp">${esc(t.text)}</span></button>`).join('')};
  }
  function music(){
    const t=current();
    return `<button class="listen" data-act="showTab" data-value="music" aria-label="Open music player">${cover(t)}
      <span><b class="clamp">${esc(t.title||'Your Music')}</b><small class="clamp">${esc(t.artist||'Not playing')}</small></span></button>
      ${transport()}
      <div class="positionBar"><input id="seek" type="range" step=".1" min="0" max="${Number(t.duration)||1}" aria-label="Track position" ${t.duration&&t.seek?'':'disabled'}>${mark('volume')}</div>`;
  }
  function meterTiles(){
    const m=metrics();
    return `<button class="metersRow" data-act="showTab" data-value="gpu">${[
      ['cpu','cpu',historyCPU],['ram','ram',historyRam],['gpu','card',histories.get(card().id)||[]]
    ].map(([key,glyph,history])=>`<span><span>${mark(glyph)} ${key.toUpperCase()}</span><b>${unit(key,m[key])}</b>
      ${graph(history,true)||'<i class="baseline"></i>'}</span>`).join('')}</button>`;
  }
  function speed(n){
    if(!Number.isFinite(n))return '—';
    const i=n>=1e9?3:n>=1e6?2:n>=1e3?1:0;
    return (n/1000**i).toFixed(i===0||n/1000**i>=100?0:1)+' '+['B','KB','MB','GB'][i]+'/s';
  }
  function network(){
    const n=stats.network;
    return `<b>${mark('wireless')}Network</b><div class="traffic">
      <div><span>${mark('down')}${speed(n?.down)}</span><span>${mark('up')}${speed(n?.up)}</span></div>
      ${graph(traffic,true)||'<i class="baseline"></i>'}</div>`;
  }
  function battery(){
    const b=stats.battery,mins=b?.minutes;
    const desc=!b?(stats.ready?'No battery':'Unavailable'):b.charging?'Charging':b.plugged?'Plugged in':
      Number.isFinite(mins)?'≈ '+Math.floor(mins/60)+'h '+mins%60+'m':'On battery';
    return `<b>${mark('battery')}Battery</b><div class="charge"><strong>${b?Math.round(b.percent)+'%':'—'}</strong><small>${desc}</small></div>
      <div class="chargeLine"><i style="width:${clamp(b?.percent||0,0,100)}%"></i></div>`;
  }
  const faces={
    clock:()=>`<button class="timeFace" data-act="showTab" data-value="planner" title="Calendar">
      <b id="deskTime">${clock()}</b><span id="deskDate"></span></button>`,
    calendar,weather,focus:focusMarkup,
    tasks:()=>{
      const rows=taskRows();
      return `<div class="noteHeading"><button data-act="showTab" data-value="planner">${mark('checked')}Today <small id="doneCount">${rows.count}</small></button>${command('addToday','Add a task','plus')}</div>
        <div id="taskRows">${rows.items}</div>
        <label id="quickEntry" ${rows.items?'hidden':''}><i></i><input aria-label="Add a task for today" id="quickTask" dir="auto" maxlength="120" placeholder="Add a task for today…"></label>`;
    },
    notes:()=>`<div class="noteHeading"><b>${mark('note')}Quick Notes</b>${command('note','New line','plus')}</div>
      <textarea id="scratch" spellcheck="false" aria-label="Quick Notes" dir="auto" maxlength="4000" placeholder="Write a note…"></textarea>`,
    music,network,meters:meterTiles,battery
  };
  function cardHTML(id){
    const title=spec[id][4];
    return `<section class="deskCard w-${id}" id="card-${id}" data-widget-id="${id}" aria-label="${title}">
      <div id="face-${id}" class="wFace ${id==='tasks'?'toDo':''}">${faces[id]()}</div>
      <div class="editVeil"><button class="moveCard" data-handle="move" aria-label="Move ${title}" title="Drag to move. Arrow keys to move, Shift + arrows to resize.">
      ${mark('drag')}${title}</button>${command('hide','Hide '+title,'close','class="hideCard"')}
      <button class="sizeCard" data-handle="resize" aria-label="Resize ${title}" title="Drag to resize">${mark('corner')}</button></div></section>`;
  }
  const toolbar=()=>`<div id="editBar" hidden role="toolbar" aria-label="Widget layout">
    <span>Drag to move · Pull a corner to resize</span>
    <button data-do="unhide">Show all</button><button data-do="reset">Reset</button>
    <button data-do="cancel">Cancel</button><button data-do="done">${mark('check')} Done</button></div>
    <div id="boardError" role="status" hidden></div>`;
  function render(id){if(root)$('#face-'+id).innerHTML=faces[id]()}
  function refreshPlanner(){
    if(!root)return;
    render('weather');render('calendar');
    const rows=taskRows(),input=$('#quickTask');
    $('#doneCount').textContent=rows.count;
    $('#taskRows').innerHTML=rows.items;
    if(!input.value&&document.activeElement!==input)$('#quickEntry').hidden=!!rows.items;
  }
  function sample(){
    const net=stats.network;
    if(net){traffic.push(net.down+net.up);if(traffic.length>15)traffic.shift()}
    render('network');render('battery');render('meters');
  }
  function progress(){
    const t=current(),slider=$('#seek');
    if(!slider||slider.matches(':active'))return;
    slider.value=t.at||0;
    slider.style.setProperty?.('--played',(t.duration?clamp((t.at||0)*100/t.duration,0,100):0)+'%');
  }
  function media(){if(root){render('music');progress()}}
  function tick(){
    if(!root)return;
    const now=new Date();
    if(today!==dateKey(now)){today=dateKey(now);week=0;refreshPlanner()}
    const stamp=clock();
    if($('#deskTime').textContent!==stamp)$('#deskTime').textContent=stamp;
    $('#deskDate').textContent=now.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
    updateTimer();progress();
  }
  function error(text){
    const el=$('#boardError');if(!el)return;
    el.textContent=String(text).replace(/^Error invoking remote method.*?Error: /,'');
    el.hidden=false;shape();clearTimeout(errorTimer);
    errorTimer=setTimeout(()=>{el.hidden=true;shape()},3500);
  }
  function shape(){
    if(!root)return;
    const boxes=Object.values(places).filter(p=>!p.hidden).map(p=>({x:p.x-4,y:p.y-4,width:p.w+8,height:p.h+8}));
    for(const id of ['editBar','boardError']){
      const el=$('#'+id);
      if(!el.hidden){
        const r=el.getBoundingClientRect();boxes.push({x:r.x-4,y:r.y-4,width:r.width+8,height:r.height+8});
      }
    }
    // While dragging the cursor must cross gaps without leaving the native region.
    const hit=drag?[{x:0,y:0,width:innerWidth,height:innerHeight}]:boxes;
    const key=JSON.stringify(hit);
    if(region!==key){region=key;invoke('shape',hit).catch(()=>{region=''})}
  }
  function place(id){
    const el=$('#card-'+id),p=places[id],[,,w,h]=spec[id];
    el.hidden=p.hidden;
    const scale=Math.min(p.w/w,p.h/h);
    Object.assign(el.style,{left:p.x+'px',top:p.y+'px',width:p.w+'px',height:p.h+'px',fontSize:(16*scale)+'px'});
  }
  function arrange(){
    if(!root)return;
    places=resolve(draft,innerWidth,innerHeight,icons);
    ids.forEach(place);shape();
  }
  function adjust(id,x,y,w,h){
    places[id]=limit(id,{x,y,w,h},innerWidth,innerHeight);
    draft[id]=save(places[id],innerWidth,innerHeight);
    place(id);shape();
  }
  function edit(on){
    editing=on;drag=null;
    root.classList.toggle('editing',on);
    $('#editBar').hidden=!on;
    for(const id of ids)$('#face-'+id).inert=on;
    arrange();
  }
  async function finish(commit){
    if(writing)return;
    writing=true;
    try{
      const previous=await invoke('finishBoard',commit?draft:null);
      saved=clean(previous);draft=clean(saved);edit(false);
    }finally{writing=false}
  }
  async function action(key,el){
    if(editing){
      if(key==='done'||key==='cancel')return finish(key==='done');
      if(key==='reset'){draft={};arrange()}
      if(key==='unhide'){for(const r of Object.values(draft))r.hidden=false;arrange()}
      if(key==='hide'){
        if(ids.filter(id=>!places[id].hidden).length===1)return error('Keep one card or turn off Desktop widgets in Settings.');
        const id=el.closest('[data-widget-id]').dataset.widgetId;
        draft[id]=save({...places[id],hidden:true},innerWidth,innerHeight);arrange();
      }
      return;
    }
    switch(key){
      case 'earlier':case 'later':
        week=clamp(week+(key==='earlier'?-1:1),-260,260);render('calendar');return;
      case 'date':return invoke('showDate',el.dataset.day);
      case 'timer':case 'mode':case 'resetTime':return timerAction(key);
      case 'note':{
        const notes=$('#scratch');
        if(notes.value&&!notes.value.endsWith('\n')&&notes.value.length<4000)notes.value+='\n';
        store(noteKey,notes.value);notes.focus();notes.setSelectionRange(notes.value.length,notes.value.length);
        notes.scrollTop=notes.scrollHeight;return;
      }
      case 'addToday':{
        const entry=$('#quickEntry'),input=$('#quickTask');
        const text=input.value.trim();
        if(entry.hidden||!text){entry.hidden=false;input.focus();return}
        if(input.disabled)return;
        input.disabled=true;
        try{
          await invoke('task',{op:'add',day:dateKey(new Date()),text});
          input.value='';entry.hidden=true;
        }finally{input.disabled=false}
      }
    }
  }
  function begin(e){
    if(!editing||e.button!==0||!e.target.closest('[data-handle]'))return;
    const handle=e.target.closest('[data-handle]'),box=handle.closest('[data-widget-id]');
    const id=box.dataset.widgetId;
    drag={id,pointer:e.pointerId,mode:handle.dataset.handle,x:e.clientX,y:e.clientY,base:{...places[id]}};
    box.classList.add('dragging');
    if(e.isTrusted)handle.setPointerCapture(e.pointerId);
    shape();e.preventDefault();
  }
  function move(e){
    if(!drag||e.pointerId!==drag.pointer)return;
    const {id,base:b,mode}=drag,dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(mode==='resize')adjust(id,b.x,b.y,Math.min(innerWidth-b.x-6,b.w+dx),Math.min(innerHeight-b.y-6,b.h+dy));
    else adjust(id,b.x+dx,b.y+dy,b.w,b.h);
  }
  function end(e){
    if(!drag||e&&e.pointerId!==drag.pointer)return;
    $('#card-'+drag.id).classList.remove('dragging');drag=null;shape();
  }
  function keys(e){
    if(e.isComposing)return;
    if(!editing){
      if(e.target.id==='quickTask'){
        if(e.key==='Enter')action('addToday').catch(fail);
        if(e.key==='Escape'){$('#quickTask').value='';$('#quickTask').blur();refreshPlanner()}
      }
      return;
    }
    if(e.key==='Escape'){end();finish(false).catch(fail);return}
    const key={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
    if(!e.target.dataset.handle||!key)return;
    e.preventDefault();
    const id=e.target.closest('[data-widget-id]').dataset.widgetId,p=places[id];
    const [dx,dy]=key.map(s=>s*(e.ctrlKey?1:8));
    if(e.shiftKey||e.target.dataset.handle==='resize')adjust(id,p.x,p.y,p.w+dx,p.h+dy);
    else adjust(id,p.x+dx,p.y+dy,p.w,p.h);
  }
  function receive(m){
    if(!root)return;
    if('desktopIcons' in m){icons=m.desktopIcons;arrange()}
    if(m.editBoard){edit(true);return}
    if(m.returned){end();tick();region='';shape()}
    if(m.away)end();
  }
  function start(initial){
    icons=initial.desktopIcons!==false;saved=clean(initial.board);draft=clean(saved);
    today=dateKey(new Date());readFocus();
    root=$('#glance');
    root.innerHTML=ids.map(cardHTML).join('')+toolbar();
    $('#scratch').value=String(local(noteKey,'')).slice(0,4000);
    $('#scratch').addEventListener('input',e=>store(noteKey,e.target.value));
    $('#quickTask').addEventListener('blur',()=>{if(!$('#quickTask').value&&$('#taskRows').children.length)$('#quickEntry').hidden=true});
    root.addEventListener('click',e=>{
      const el=e.target.closest('[data-do]');if(el)action(el.dataset.do,el).catch(fail);
    });
    root.addEventListener('contextmenu',e=>{
      if(editing||e.target.matches('textarea,input'))return;
      e.preventDefault();invoke('editBoard').catch(fail);
    });
    root.addEventListener('pointerdown',begin);root.addEventListener('pointermove',move);
    for(const type of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(type,end);
    document.addEventListener('keydown',keys);
    edit(!!initial.editBoard);tick();setInterval(tick,1000);
  }
  return {start,receive,shape,arrange,refreshPlanner,sample,media,error};
})();
