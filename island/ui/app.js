'use strict';
const $=s=>document.querySelector(s);
const {esc,clock,time,widget,active,unit}=fmt;
const demo=!window.studio,role=demo?'demo':new URLSearchParams(location.search).get('role');
document.body.dataset.role=role;
const island=$('#island'), view=$('#view'), audio=$('#audio'), shelf=$('#shelf');
const paths={
 calendar:'M4 5h16v16H4zM4 10h16M8 3v5m8-5v5M8 14h2m4 0h2m-8 3h2',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM16 16l6 6',
 left:'M20 12H4m6-6-6 6 6 6',circle:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 moon:'M21 14A10 10 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z',
 cloud:'M6 19a5 5 0 0 1-1-10 7 7 0 0 1 14 1 4.5 4.5 0 1 1-1 9Z',
 rain:'M5 15a4 4 0 0 1 0-8 7 7 0 0 1 14 1 3.5 3.5 0 1 1 0 7M8 15l-2 5m7-5-2 5m7-5-2 5',
 storm:'M5 15a4 4 0 0 1 0-8 7 7 0 0 1 14 1 3.5 3.5 0 1 1 0 7M13 11l-4 6h6l-5 6',
 snow:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3',

 home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z',
 ai:'M10 3c.6 6 2.5 8.4 8 9-5.5.6-7.4 3-8 9-.6-6-2.5-8.4-8-9 5.5-.6 7.4-3 8-9ZM19 2v6m-3-3h6M20 16v4m-2-2h4',
 music:'M9 17.5V5l12-2v12M9 8l12-2M9 18a3.5 2.8 0 1 1-7 0 3.5 2.8 0 1 1 7 0ZM21 15.5a3.5 2.8 0 1 1-7 0 3.5 2.8 0 1 1 7 0Z',
 dev:'m7 7-5 5 5 5m10-10 5 5-5 5m-3-14-4 18',
 gpu:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
 files:'M2 7a3 3 0 0 1 3-3h5l3 3h6a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM2 10h20',
 widgets:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM17.5 14v7M14 17.5h7',
 settings:'M3 6h7m5 0h6M3 12h12m5 0h1M3 18h2m5 0h11M15 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm5 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm-10 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
 lock:'M8 3h8l-1 7 4 4H5l4-4zM12 14v7',min:'M5 12h14',
 play:'M7 4 20 12 7 20Z', pause:'M6 5h4v14H6zM14 5h4v14h-4z',
 prev:'M6 5v14M19 5 8 12l11 7Z',next:'M18 5v14M5 5l11 7-11 7Z',
 plus:'M12 4v16M4 12h16',arrow:'M4 12h16m-6-6 6 6-6 6',up:'M12 20V4m-6 6 6-6 6 6',
 refresh:'M20 10a8 8 0 0 0-15-2L3 11m0-6v6h6m-5 3a8 8 0 0 0 15 2l2-3m0 6v-6h-6',
 close:'m6 6 12 12M18 6 6 18',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
 metric:'M2 12h5l3-9 4 18 3-9h5',ram:'M2 7h20v10H2zM6 10v4m4-4v4m4-4v4m4-4v4M5 17v2m4-2v2m6-2v2m4-2v2',
 terminal:'M3 4h18v16H3ZM7 9l3 3-3 3m6 0h4',branch:'M6 6v11m0-1c0-6 12-1 12-10M8 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM20 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM8 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 zip:'M5 3h10l4 4v14H5ZM11 3v9m0 0h3v4h-3zM11 6h2m-2 3h2',
 check:'m4 12 5 5L20 6',file:'M5 3h9l5 5v13H5zm9 0v6h5M9 13h6m-6 4h4',
 down:'M12 4v16m-6-6 6 6 6-6',power:'M12 2v9M6 5a9 9 0 1 0 12 0',
 volume:'M3 9h4l5-4v14l-5-4H3Zm13-1q4 4 0 8m3-11q7 7 0 14'
};
const icon=n=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="${['play','pause','next','prev'].includes(n)?'currentColor':'none'}" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[n]||paths.widgets}"/></svg>`;
const btn=(a,t,i='',kind='soft',value='',disabled=false)=>`<button class="${kind}" data-act="${a}" data-value="${esc(value)}" ${disabled?'disabled':''}>${i?icon(i):''}${esc(t)}</button>`;
const ib=(a,t,i,v='',cls='icon',disabled=false)=>`<button aria-label="${esc(t)}" title="${esc(t)}" class="${cls}" data-act="${a}" data-value="${esc(v)}" ${disabled?'disabled':''}>${icon(i)}</button>`;
const toggle=(a,t,on,v='')=>`<button class="switch ${on?'on':''}" role="switch" aria-label="${esc(t)}" aria-checked="${!!on}" data-act="${a}" data-value="${esc(v)}"></button>`;
const eq=()=>[1,2,3,4,5].map(i=>`<i style="--i:${i}"></i>`).join('');
const tabs={home:'Home',ai:'Assistant',music:'Music',dev:'Workspace',gpu:'Performance',files:'Files',widgets:'Widgets',settings:'Settings'};
const preset={theme:'violet',motion:'soft',auto:!demo,pinned:false,enabled:['casablanca','graphics','memory']};
let pref={...preset};
try{Object.assign(pref,JSON.parse(localStorage.getItem('smooth-pref')||'{}'))}catch{}
let apps=[],filePage=0,appPage=0,discover=true,glance=true,excluded=0,listMode='files',media='connecting';
let offline=false,tab='home',closed=false,pins=[],visible=true,widgets=[],project=null,review=null,models=[],mode='chat',modelName='',promptText='',answer='',busy=false,hover=false,selected='',timer,noticeTimer,openTimer;
let stats={cpu:null,ram:null,ready:false,cards:[]}, histories=new Map(),historyCPU=[],historyRam=[];
let tracks=[],index=0,windowsTrack=null,source=demo?'sample':'windows',lrc=[],lyricName='',repeat=false,samplePlaying=false,sampleAt=67,stamp=Date.now(),lastLine=-2,imported=new Set();
const sampleFile='<main>\n  <h1>Find a space near you.</h1>\n</main>\n';
let demoFile=sampleFile,demoUndo=null,example=false;
const invoke=(name,data)=>demo?previewAction(name,data):window.studio.invoke(name,data);
const theme=()=>{
  document.documentElement.dataset.theme=pref.theme;document.documentElement.dataset.motion=pref.motion;
  $('#lock').innerHTML=icon('lock');$('#lock').classList.toggle('on',pref.pinned);
  $('#lock').setAttribute('aria-pressed',String(pref.pinned));
  try{localStorage.setItem('smooth-pref',JSON.stringify(pref))}catch{}
};
const mockWidgets=[
 {id:'casablanca',name:'Casablanca',kind:'clock',value:'Africa/Casablanca',accent:'#bfa5ff'},
 {id:'graphics',name:'GPU load',kind:'metric',value:'gpu',accent:'#ffacdf'},
 {id:'memory',name:'Memory',kind:'metric',value:'ram',accent:'#88e9dd'}
];
function demoData(){
  project={name:'GarageShare',path:'Demo / GarageShare',file:'homepage.html',branch:'main',files:['homepage.html','style.css','app.js']};
  pins=[['Holiday','folder',['Rabat.jpg','Agadir.jpg','Trip.md']],['Work','folder',['Prepanne','Hand2Ear','GarageShare']],['photos.zip','zip',['Coast.png','Dusk.png','Ocean.png']]].map(([name,kind,files],i)=>({id:String(i),name,kind,count:files.length,files:files.map(name=>({name}))}));
  widgets=mockWidgets.slice(); models=['Preview · no model'];modelName=models[0];
  historyRam=[45,45,46,45,43,41,42,41,40,42,42,43,41,42];
  histories.set('demo',[7,8,14,10,18,22,16,21,30,20,15,12,19,13,12,17,24,21,17,20,25,19,23,28,21,18]);
  stats={cpu:12,ram:42,ready:false,cards:[{id:'demo',name:'NVIDIA GeForce · Sample',load:18,temp:48,used:2384,total:8192,power:37,fan:30}]};
}
async function previewAction(name,arg){
  if(name==='shelf'){visible=arg;drawShelf();return}
  if(name==='showPins'){go('files');return}
  if(name==='revealPin'){go('files');return}
  if(name==='removePin'){pins=pins.filter(p=>p.id!==arg);drawShelf();return}
  if(name==='refreshPins'){const saved={widgets,project};demoData();({widgets,project}=saved);drawShelf();return}
  if(name==='resetPosition'){return notify('The shelf is centered in this preview.')}
  if(name==='replace'||name==='undo'){
    if(name==='replace'&&(!arg.find||demoFile.split(arg.find).length!==2))throw Error('Enter a unique piece of sample text.');
    const after=name==='undo'?demoUndo:demoFile.replace(arg.find,()=>arg.replacement);
    if(!after||after===demoFile)throw Error('No changes to review.');
    return {review:{id:'preview',path:project.path+'/homepage.html',before:demoFile,after,reason:'In-memory example · no disk access'}};
  }
  if(name==='decide'){
    if(arg.allow){demoUndo=review.after===demoUndo?null:demoFile;demoFile=review.after;project.undo=!!demoUndo}
    return {written:arg.allow,undo:!!demoUndo};
  }
  if(name==='models')return models;
  if(name==='info')return project;
  if(name==='importWidget'){$('#manifest').click();return}
  if(name==='removeWidget'){widgets=widgets.filter(w=>w.id!==arg);return {widgets}}
  if(name==='reloadWidgets')return {widgets:mockWidgets.slice()};
  if(name==='ask'&&arg.mode==='edit')return demoReview();
  if(name==='ask')return {answer:'This is a device-free preview. Open the Windows app with Ollama to chat. You can try a file approval here.'};
  if(name==='quit'){collapse();return}
  if(['active','shape'].includes(name))return;
  throw Error('This action needs the Windows app. Preview files stay in memory.');
}
function demoReview(){
  return {review:{id:'preview',path:'GarageShare / homepage.html',before:demoFile,after:demoFile===sampleFile?demoFile.replace('Find a space near you.','Park closer to home.'):sampleFile,reason:'Update the headline · preview only, no file is written'}};
}
function notify(text){
  if(role==='glance'){invoke('showTab','music');return}
  const el=role==='shelf'?$('#shelfStatus'):$('#status');
  if(!el)return;el.textContent=String(text).replace(/^Error invoking remote method.*?Error: /,'');el.hidden=false;
  clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{el.hidden=true;shape()},4000);size();shape();
}
function fail(e){notify(e.message||e)}
let lastShape='';
function shape(){
  if(demo)return;
  const nodes=role==='shelf'?[...shelf.children].filter(n=>!n.hidden&&(!launchOpen||n.id==='launcher'||n.classList.contains('dock')||n.id==='shelfStatus')):role==='glance'?[...$('#glance').children]:[island];
  const boxes=nodes.map(n=>{
    const r=n.getBoundingClientRect(),p=n.classList.contains('pin')?17:5;
    const high=n.matches(':hover,:focus-within')?(n.classList.contains('pin')?114:n.classList.contains('dock')?52:6):6;
    return {x:r.x-p,y:r.y-high,width:r.width+p*2,height:r.height+high+8};
  });
  const sig=JSON.stringify(boxes);
  if(sig!==lastShape){lastShape=sig;invoke('shape',boxes).catch(()=>{})}
}
function size(){
  if(role==='shelf'||role==='glance')return;
  if(!closed)island.style.height=Math.ceil($('#full').getBoundingClientRect().height+2)+'px';
  shape();
}
function hydrate(){
  theme();document.querySelectorAll('[data-icon]').forEach(n=>n.innerHTML=icon(n.dataset.icon));
  $('#mini .equalizer').innerHTML=eq();
  if(!demo)window.studio.listen(signal);
  if(role==='glance'||role==='shelf'){
    window.addEventListener('storage',event=>{
      if(event.key!=='smooth-pref')return;
      try{
        const {theme,motion}=JSON.parse(event.newValue);
        document.documentElement.dataset.theme=theme;
        document.documentElement.dataset.motion=motion;
      }catch{}
    });
  }
  if(role==='panel'||demo){
    new ResizeObserver(size).observe($('#full'));
    new ResizeObserver(shape).observe(island);
  }
  if(role==='shelf'){
    shelf.addEventListener('animationend',shape);
    for(const key of ['pointerover','pointerout','focusin','focusout'])shelf.addEventListener(key,()=>requestAnimationFrame(shape));
  }
  window.addEventListener('resize',()=>{size();shape()});
}
function dismissLater(delay=160){
  clearTimeout(timer);
  if(!pref.auto||pref.pinned||closed||hover)return;
  timer=setTimeout(()=>{if(!hover&&!pref.pinned&&pref.auto)collapse()},delay);
}
function leaveIsland(){
  hover=false;clearTimeout(openTimer);dismissLater();
}
function collapse(){
  clearTimeout(timer);clearTimeout(openTimer);
  closed=true;island.classList.add('closed');island.style.height='44px';
  $('#full').inert=true;$('#status').hidden=true;
  invoke('active',false);updateTime();shape();
}
function expand(){
  clearTimeout(openTimer);if(!closed)return;
  closed=false;island.classList.remove('closed');$('#full').inert=false;
  invoke('active',true);loadOnline();size();updateWidgets();updateTime();dismissLater(3200);
}
function go(next){
  if(!Object.hasOwn(tabs,next)&&!['planner','weather'].includes(next))return;
  if(next==='planner'&&tab!=='planner')chosen=dateKey(new Date());
  if(review&&next!=='ai')return notify('Review the pending change first.');
  expand();tab=next;draw();dismissLater(3200);
  if(tab==='ai'&&!offline&&!demo&&!review&&!models.length&&!busy)refreshModels();
}
island.addEventListener('mouseenter',()=>{hover=true;clearTimeout(timer);if(closed)openTimer=setTimeout(expand,110)});
island.addEventListener('mouseleave',leaveIsland);
window.addEventListener('blur',()=>{if(role==='shelf')closeLibrary()});
document.addEventListener('keydown',e=>{
  if(role==='shelf'&&launchOpen){
    if(e.key==='Escape')closeLibrary();
    if(e.key==='Enter'&&e.target.id==='appSearch')$('#appScroll button:not(:disabled)')?.click();
    return;
  }
  if(e.key==='Enter'&&!e.isComposing&&['newTask','cityName'].includes(e.target.id)){
    e.preventDefault();onAction(e.target.id==='newTask'?'addTask':'searchCity').catch(fail);return;
  }
  if(role!=='panel'&&!demo)return;
  if(e.key==='Escape')closed?expand():collapse();
  if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&document.activeElement?.id==='prompt'&&!busy&&!review)onAction('ask','').catch(fail);
});
function appGlyph(app){
  return app.icon?.startsWith('data:image/png')?'<img src="'+esc(app.icon)+'" alt="">':icon('widgets');
}
function appButtons(list){
  return list.map(a=>`<button class="shortcut" data-act="launch" data-value="${esc(a.id)}" aria-label="${esc(a.name)}" ${a.error?'disabled':''}>
    ${appGlyph(a)}<span class="bubble">${esc(a.name)}</span></button>`).join('');
}
function pageAction(list,n,action,page){
  return list.length<=n?'':ib(action,`Page ${page+1} of ${Math.ceil(list.length/n)} · Next`,'arrow','','cycle');
}
function drawShelf(){
  if(role!=='shelf'&&!demo)return;
  shelf.hidden=!visible;
  const tints=['#919bff','#56c2b2','#f49cc3','#fed491'];
  filePage%=Math.ceil(pins.length/4)||1;
  appPage%=Math.ceil(apps.length/8)||1;
  const start=filePage*4;
  const row=pins.slice(start,start+4).map((p,i)=>{
    const zip=p.kind==='zip',files=p.files.slice(0,3);
    const cards=files.map(({name,thumb},j)=>`<span class="sheet" style="--i:${j};--j:${j-(files.length-1)/2}">${thumb?.startsWith('data:image/')?`<img alt="" src="${esc(thumb)}">`:`<b>${esc(name)}</b>`}</span>`).join('');
    return `<button class="pin" data-act="revealPin" data-value="${esc(p.id)}" aria-label="${esc(p.name)}">
      <span class="tip">${files.map(f=>`<span>${esc(f.name)}</span>`).join('')||esc(p.error||'Empty')}</span>
      <span class="pouch ${zip?'zip':''}" style="--t:${zip?'#b3c6e6':tints[i%4]}"><span class="back"></span>${cards}<span class="front"></span>${zip?'<span class="fastener"></span>':''}</span>
      <span class="name">${esc(p.name)}</span></button>`;
  }).join('')||btn('showPins','Pin a folder or ZIP','plus','addpin');
  const dock=`<div class="dock" role="group" aria-label="Desktop apps">
    ${ib('library','App library','widgets','','dockManage')}
    ${apps.length?'<i class="divider"></i>':''}
    ${appButtons(apps.slice(appPage*8,appPage*8+8))}
    ${ib('library','Show all apps','arrow','','cycle allApps')}
    <i class="divider"></i>${ib('showTab','Music','music','music','dockMusic')}
    <button class="dockTime" data-act="showTab" data-value="home">${clock()}</button>
  </div><div class="handle" title="Drag shelf"></div><span id="shelfStatus" role="status" hidden></span>`;
  const refocus=launchOpen&&document.activeElement?.id==='appSearch';
  const top=launchOpen?$('#appScroll')?.scrollTop:0;
  shelf.innerHTML=row+pageAction(pins,4,'filePage',filePage)+(demo?'':dock+launcher());
  if(launchOpen){
    if(refocus)$('#appSearch')?.focus?.();
    if($('#appScroll'))$('#appScroll').scrollTop=top||0;
  }
  requestAnimationFrame(shape);
}
function desktopClock(){
  const now=new Date(),d=now.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'short'});
  if(role==='shelf'){const t=$('.dockTime');if(t)t.textContent=clock();return}
  $('#deskTime').textContent=clock();
  $('#deskDate').textContent=d;
}
function glanceView(){
  const t=current();
  const meters=['cpu','ram','gpu'].map(k=>{
    const n=metrics()[k];
    return `<span><b>${unit(k,n)}</b><i><u style="width:${Math.min(100,Math.max(0,n||0))}%"></u></i>${k.toUpperCase()}</span>`;
  }).join('');
  $('#glance').innerHTML=`<button class="glass deskClock" data-act="showTab" data-value="planner" title="Calendar"><b id="deskTime"></b><span id="deskDate"></span></button>
    <div class="glass deskWeather">${weatherTile()}</div>${reminders()}
    <div class="glass deskMedia">
      <button class="miniSong" data-act="showTab" data-value="music">${cover(t)}<span><b>${esc(t.title||'Your music')}</b><small>${esc(t.artist||'Open player')}</small></span></button>
      ${t.title?transport(true):''}
    </div>
    <button class="glass deskMeters" data-act="showTab" data-value="gpu">${meters}</button>`;
  document.body.classList.toggle('idle',!t.playing);
  desktopClock();requestAnimationFrame(shape);
}
function shelfData(m){
  indexing=!!m.indexing;below=!!m.below;
  if(m.pins)pins=m.pins;
  if(m.apps)apps=m.apps;
  visible=m.visible??visible;discover=m.discover??discover;glance=m.glance??glance;excluded=m.excluded??excluded;
}
function signal(m){
  if(m.away&&role==='shelf')closeLibrary();
  if(m.planner){
    syncPlanner(m.planner);
    if(role==='glance')glanceView();
    if(role==='panel'&&['home','weather','planner','music'].includes(tab))draw();
  }
  if(m.pins){shelfData(m);drawShelf();if(role==='panel'&&['files','home','settings'].includes(tab))draw()}
  if(role==='shelf')return;
  if(m.away){
    hover=false;clearTimeout(openTimer);
    if(!pref.pinned&&pref.auto&&!closed)collapse();
    return;
  }
  if(m.outside&&!closed)leaveIsland();
  if(m.open){expand();if(typeof m.open==='string'&&!review)go(m.open);dismissLater(3200)}
  if(m.stats){
    stats=m.stats;
    if(role==='glance'){glanceView();return}
    const add=(a,n)=>{if(n!=null){a.push(n);if(a.length>60)a.shift()}};
    add(historyCPU,stats.cpu);add(historyRam,stats.ram);
    for(const c of stats.cards){
      if(!histories.has(c.id))histories.set(c.id,[]);
      add(histories.get(c.id),c.load);
    }
    if(tab==='gpu'&&!closed&&!$('#cards')?.matches(':focus'))performancePanel(true);
    updateWidgets();
  }
  const changedStatus=m.media&&media!==m.media;
  if(m.media)media=m.media;
  if('track' in m){
    const prev=windowsTrack;
    windowsTrack=m.track?{...m.track,stamp:Date.now()}:null;
    const changed=['title','artist','index','spotify'].some(k=>prev?.[k]!==windowsTrack?.[k]);
    if(source==='windows'&&changed)clearLyrics();
    const redraw=changed||['playing','sources','art','seek','next','prev','duration'].some(k=>prev?.[k]!==windowsTrack?.[k]);
    if(role==='glance'){if(redraw)glanceView();return}
    if(source==='windows'&&['music','home'].includes(tab)){
      if(redraw||changedStatus)draw();else updateTime();
    }
  }else if(changedStatus&&role==='panel'&&tab==='music'&&source==='windows')draw();
  if(m.mediaError)notify(m.mediaError);
}
function graph(values,small=false){
  const a=values.slice(small?-15:-60);
  if(a.length<2)return '';
  const low=small?Math.min(...a)-3:0,high=small?Math.max(...a)+3:100;
  const points=a.map((v,i)=>`${(i*200/(a.length-1)).toFixed(1)},${(70-66*(v-low)/(high-low)).toFixed(2)}`).join(' ');
  return `<svg class="${small?'tiny':'graph'}" viewBox="0 0 200 74" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,74 ${points} 200,74" fill="currentColor" opacity=".09"/><polyline fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" vector-effect="non-scaling-stroke" points="${points}"/></svg>`;
}
function card(){return stats.cards.find(c=>c.id===selected)||stats.cards[0]||{}}
function metrics(){const g=card();return {cpu:stats.cpu,ram:stats.ram,gpu:g.load,temp:g.temp,vram:g.used,power:g.power,fan:g.fan}}
function performancePanel(refresh=false){
  const g=card(),keys=metrics();
  const options=stats.cards.map(c=>`<option value="${esc(c.id)}" ${c.id===g.id?'selected':''}>${esc(c.name)}</option>`).join('');
  const meter=(name,key,extra='')=>`<div class="meter"><small>${name}</small><b>${unit(key,keys[key])}</b>${extra}</div>`;
  view.innerHTML=`<section class="content"><div class="titleline"><div><div class="eyebrow">${demo?'Sample · GPU':stats.ready?'Smooth · Windows counters':'System monitor'}</div><h2>Performance</h2></div>
    ${options?`<select id="cards" aria-label="Graphics adapter">${options}</select>`:''}</div>
    <div class="stack"><div class="card"><div class="between"><span class="line accent">${icon('gpu')} GPU load</span><h2>${unit('gpu',keys.gpu)}</h2></div>
    ${g.name?graph(histories.get(g.id)||[])||'<p class="padTop">Collecting samples…</p>':'<p class="padTop">No GPU reading. Run Build.cmd for Windows counters, or use an NVIDIA driver with nvidia-smi.</p>'}
    </div>
    <div class="grid3">${meter('Temperature','temp')}${meter('VRAM used','vram',g.total?`<small>of ${g.total} MiB</small>`:'')}${meter('Power','power')}${meter('Fan speed','fan')}${meter('CPU','cpu')}${meter('Memory','ram')}</div></div>
    <p class="hint">Last 60 readings · A dash means the driver has no reading.</p></section>`;
  if(refresh && view.firstElementChild)view.firstElementChild.style.animation='none';
}
function updateWidgets(){
  if(closed||tab!=='home')return;
  document.querySelectorAll('[data-widget]').forEach(n=>{
    const w=widgets.find(w=>w.id===n.dataset.widget);if(!w)return;
    n.querySelector('strong').textContent=widget(w,metrics());
    const g=n.querySelector('.curve');
    if(g&&w.kind==='metric')g.innerHTML=graph(w.value==='gpu'?histories.get(card().id)||[]:w.value==='ram'?historyRam:w.value==='cpu'?historyCPU:[],true);
  });
}
function home(){
  const t=current();
  const chips=pref.enabled.map(id=>widgets.find(w=>w.id===id)).filter(Boolean).slice(0,3).map(w=>{
    const key=w.kind==='clock'?'clock':w.kind==='metric'?({gpu:'gpu',ram:'ram'}[w.value]||'metric'):'widgets';
    return `<button class="chip" data-act="tab" data-value="${w.kind==='metric'?'gpu':'widgets'}" data-widget="${esc(w.id)}" style="--tone:${w.accent}"><span class="stamp">${icon(key)}</span>
     <span class="descr"><small class="clamp">${esc(w.name)}</small><strong class="clamp"></strong></span><span class="curve"></span></button>`;
  });
  if(chips.length<3)chips.push(btn('tab','Add widget','plus','chip','widgets'));
  return `<section><div class="homegrid"><div><div class="time" id="clock">${clock()}</div><div class="date" id="date"></div>
   <div class="location">${demo?'Smooth AI · Preview':busy?'Thinking…':'Smooth AI'}</div></div>
   <button class="orbit" data-act="tab" data-value="ai" aria-label="Open assistant"><i class="spark"></i><span class="orb"><span class="eyes"></span></span><i class="spark"></i></button>
   <div class="now"><button data-act="tab" data-value="music" class="miniSong">${cover(t)}<span><b>${esc(t.title||'Your music')}</b><small>${esc(t.artist||'Choose audio')}</small></span></button>
   ${t.title?transport(true):btn('tab','Open player','music','soft padTop','music')}</div></div>
   <div class="widgets">${chips.join('')}</div>
    ${demo?'':`<div class="shortcuts">${weatherTile()}${btn('tab','Calendar','calendar','soft','planner')}${btn('tab','To-do · '+tasks.filter(t=>!t.done&&t.day===dateKey(new Date())).length,'check','soft','planner')}</div>`}
    ${demo?'':`<div class="homeApps">${appButtons(apps.slice(0,8))}${ib('tab','Manage apps','plus','files','dockManage')}</div>`}</section>`;
}
function current(){
  if(source==='sample')return {title:'Violet hour',artist:'Silent preview',duration:214,playing:samplePlaying,seek:true,at:sampleAt+(samplePlaying?(Date.now()-stamp)/1000:0)};
  if(source==='windows'){
    const t=windowsTrack;
    if(t)return {...t,at:Math.min(t.duration||Infinity,(t.at||0)+(t.playing?(Date.now()-t.stamp)/1000:0))};
    return {};
  }
  return tracks.length?{title:tracks[index].title,artist:`Local audio · ${index+1} / ${tracks.length}`,playing:!audio.paused,seek:true,at:audio.currentTime,duration:audio.duration}:{};
}
function cover(t){
  const art=customArt.get(songId(t))||t.art;
  return `<span class="cover">${art?.startsWith('data:image/')||art?.startsWith('blob:')?`<img src="${esc(art)}" alt="Album cover">`:icon('music')}</span>`;
}
function transport(compact=false){
  const t=current();
  return `<div class="transport">${compact?`<span class="equalizer">${eq()}</span>`:''}
    ${ib('transport','Previous','prev','previous','',!t.title||t.prev===false||source==='sample'||source==='local'&&tracks.length<2)}
    ${ib('transport',t.playing?'Pause':'Play',t.playing?'pause':'play','toggle','play',!t.title)}
    ${ib('transport','Next','next','next','',!t.title||t.next===false||source==='sample'||source==='local'&&tracks.length<2)}</div>`;
}
function player(){
  const t=current(),win=source==='windows';
  const status=media==='ready'||stats.ready?'Start a track in Spotify and return to the desktop':media==='unavailable'?'Windows media unavailable · try Local':'Connecting to Windows media…';
  return `<section class="content"><div class="between"><div class="seg">${['local','windows',...(demo?['sample']:[])].map(s=>btn('source',{local:'Local',windows:windowsTrack?.spotify?'Spotify':'Windows',sample:'Preview'}[s],'',s===source?'on':'',s)).join('')}</div>
    ${win?(t.sources>1?btn('session','Next app','next'):!t.spotify&&!demo?btn('spotify','Open Spotify','music'):btn('tracks','Add audio','plus')):btn('tracks','Add audio','plus')}</div>
    <div class="player"><div class="center"><button class="albumArt" data-act="artwork" aria-label="Choose album cover" title="Choose album cover" ${!t.title?'disabled':''}>${cover(t)}</button><h3 class="clamp padTop">${esc(t.title||'No track playing')}</h3><small class="clamp">${esc(t.artist||(win?(status):'Add local audio files'))}</small>
    <input type="range" class="padTop" id="seek" min="0" step=".1" aria-label="Position" max="${t.duration||1}" value="${t.at||0}" ${t.seek&&t.duration?'':'disabled'}>
    <div class="between times"><span id="elapsed">0:00</span><span id="length">${time(t.duration)}</span></div>${transport()}
    ${source==='local'?`<div class="line">${icon('volume')}<input type="range" id="volume" min="0" max="1" step=".02" value="${audio.volume}" aria-label="Volume">${ib('repeat','Repeat this track','refresh','',repeat?'icon accent':'icon')}</div>`:''}
    </div><div class="panel"><div class="between"><h3>Synced lyrics</h3>${btn('lyrics','Load .lrc','plus','link','',!t.title)}</div>
    <div id="lines" class="lyricbox"></div>${lyricTools(t)}</div></div>
    ${tracks.length&&source==='local'?`<div class="scroll">${tracks.map((f,i)=>`<button class="fileline ${i===index?'accent':''}" data-act="track" data-value="${i}"><span class="clamp">${esc(f.title)}</span>${icon(i===index?'music':'play')}</button>`).join('')}</div>`:''}
    </section>`;
}
function updateTime(){
  const t=current();
  if(source==='sample'&&samplePlaying&&t.at>=t.duration){sampleAt=0;stamp=Date.now()}
  $('#miniText').textContent=review?'Review edit':busy?'Thinking…':t.playing?t.title:clock();
  document.body.classList.toggle('idle',!t.playing);
  if(closed)return;
  if($('#clock')){
    $('#clock').textContent=clock();$('#date').textContent=new Date().toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'long'});
  }
  if(!$('#seek'))return;
  const pos=t.at||0;
  if(!$('#seek').matches(':active')){$('#seek').max=t.duration||1;$('#seek').value=pos}
  $('#elapsed').textContent=time(pos);$('#length').textContent=time(t.duration);
  const n=active(lrc,pos);
  if(lastLine===n)return;
  lastLine=n;
  if(lrc.length){
    const a=Math.max(0,n-2);
    $('#lines').innerHTML=lrc.slice(a,Math.max(3,n+3)).map((line,i)=>btn('line',line.text,'',a+i===n?'on':'',line.at,!t.seek)).join('');
  }else if(onlineText)$('#lines').innerHTML=`<p class="plainLyrics" dir="auto">${esc(onlineText)}</p>`;
  else $('#lines').innerHTML=`<p>${esc(lyricsMessage||(!t.title?'Select a track first.':t.spotify&&!autoLyrics?'Enable Auto for Spotify lyrics or load a local .lrc file.':'Load a timestamped LRC file to highlight each line as it plays.'))}</p>`;
}
function useLocal(i,play){
  if(!tracks.length)return;
  clearLyrics();source='local';index=(i+tracks.length)%tracks.length;const file=tracks[index];
  audio.src=file.url;audio.loop=repeat;lrc=file.lines||[];lyricName=file.lyrics||'';
  if(play)audio.play().catch(fail);
  if(['home','music'].includes(tab))draw();
}
function setSource(s){
  if(s===source)return;
  clearLyrics();samplePlaying=false;audio.pause();source=s;
  lrc=s==='local'?tracks[index]?.lines||[]:[];lyricName=s==='local'?tracks[index]?.lyrics||'':'';
  draw();
}
async function transportAction(op,at){
  if(source==='sample'){
    sampleAt=op==='seek'?at:current().at;stamp=Date.now();if(op==='toggle')samplePlaying=!samplePlaying;
  }else if(source==='windows'){
    const t=current();
    await invoke('media',{op,at,index:((t.index||0)+1)%Math.max(1,t.sources||1)});
    if(op==='seek'&&windowsTrack){windowsTrack.at=at;windowsTrack.stamp=Date.now()}
  }else{
    if(op==='seek')audio.currentTime=at;
    else if(op==='toggle'){if(audio.paused)await audio.play();else audio.pause()}
    else useLocal(index+(op==='next'?1:-1),true);
  }
  if(op!=='seek'&&['home','music'].includes(tab))draw();else updateTime();
}
audio.onended=()=>{if(tracks.length>1)useLocal(index+1,true);else if(['home','music'].includes(tab))draw()};
audio.onerror=()=>notify('This audio format cannot be played.');
async function readLrc(f){if(f.size>512000)throw Error('Use a smaller lyrics file.');const rows=fmt.lrc(await f.text());if(!rows.length)throw Error('No timestamps found.');return rows}
async function addAudio(files){
  const sounds=files.filter(f=>f.type.startsWith('audio/')||/\.(mp3|wav|ogg|flac|m4a|aac|opus)$/i.test(f.name)).slice(0,100);
  if(!sounds.length)throw Error('Choose audio files. Use Load .lrc for lyrics.');
  const start=tracks.length;
  for(const f of sounds){
    const title=f.name.replace(/\.[^.]+$/,'');
    const lyric=files.find(s=>s.name.toLowerCase()===(title+'.lrc').toLowerCase());
    const track={title,url:URL.createObjectURL(f)};
    if(lyric)try{track.lines=await readLrc(lyric);track.lyrics=lyric.name}catch(e){fail(e)}
    tracks.push(track);
  }
  samplePlaying=false;useLocal(start,false);
}
function developer(){
  const p=project;
  return `<section class="content"><div class="between"><div><div class="eyebrow">Developer workspace</div><h2>${esc(p?.name||'Choose a project')}</h2></div>
    ${btn('project',p?'Switch folder':'Choose folder','files')}</div>
    <div class="stack">${p?`<div class="card">
    <div class="line"><span class="code grow">${esc(p.path)}</span>${p.branch?`<span class="tag">${icon('branch')}${esc(p.branch)}</span>`:''}</div>
    <div class="row padTop">${btn('folder','Explorer','files')}${btn('code','VS Code','dev')}${btn('terminal','Terminal','terminal')}</div></div>
    <div class="panel"><div class="between"><h3>Source files</h3>${btn('file','Select file…','plus','link')}</div><p>Top level · up to 50 names. Use the picker for subfolders.</p>
    <div class="scroll padTop">${p.files.length?p.files.map(f=>`<div class="line pillrow">${icon('file')}<span class="clamp grow code">${esc(f)}</span>${p.file===f?icon('check'):''}</div>`).join(''):'<small>No supported files at this level.</small>'}</div></div>
    <div class="between"><span class="clamp small">${esc(p.file||'No file selected')}</span>${btn('edit','Review an edit','ai','primary','',!p.file)}</div>`:
    '<div class="card"><h3>Open a local folder</h3><p>See its branch and files, open a terminal, or choose one file for the assistant. No folder is sent to the model.</p></div>'}</div></section>`;
}
function filesView(){
  const showApps=listMode==='apps';
  const list=showApps?apps:pins;
  const options=demo?'':`<div class="seg">${btn('listMode','Apps · '+apps.length,'',showApps?'on':'','apps')}${btn('listMode','Folders & ZIPs · '+pins.length,'',showApps?'':'on','files')}</div>`;
  return `<section class="content"><div class="between"><div><div class="eyebrow">Desktop</div><h2>Apps & folders</h2></div>
    <div class="line">${ib('refreshPins','Refresh desktop','refresh')}${toggle('shelf','Show dock and folders',visible)}</div></div>
    <div class="toolbar padTop">${demo?'':btn('addPin','Pin app','plus','primary','app')}${btn('addPin','Pin folder','files','soft','folder')}${btn('addPin','Pin ZIP','zip','soft','zip')}${btn('resetPosition','Recenter','refresh','link')}</div>
    <div class="between padTop">${options}${excluded?btn('restore','Restore hidden items','','link'):''}</div>
    <div class="deskList">${list.map(p=>`<div class="line pillrow">
      <span class="stamp">${showApps?appGlyph(p):icon(p.kind==='zip'?'zip':'files')}</span>
      <div class="grow"><h3 class="clamp">${esc(p.name)}</h3><small class="clamp">${esc(showApps?p.error?'Unavailable':p.auto?'Desktop app':'Pinned app':p.error||p.files.map(x=>x.name).join(' · ')||'Empty')}</small></div>
      ${demo?'':ib('first','Move to front','up',p.id)}
      ${ib(showApps?'launch':'revealPin',showApps?'Launch':'Show in Explorer','arrow',p.id,'icon',showApps&&p.error)}
      ${ib('removePin','Hide from desktop dock','close',p.id)}</div>`).join('')||'<p class="hint">Pin a trusted app, folder or ZIP to show it here.</p>'}</div>
    <p class="hint">Use ↑ to put an item first. Hiding an item here keeps it on disk.</p></section>`;
}
function differences(original,updated){
  const old=original.split(/\r?\n/),next=updated.split(/\r?\n/);
  let a=0,b=0;
  while(a<old.length&&a<next.length&&old[a]===next[a])a++;
  while(b<old.length-a&&b<next.length-a&&old[old.length-b-1]===next[next.length-b-1])b++;
  const render=lines=>lines.map((line,i)=>{
    // Expose control characters that could disguise an edit and keep markup inert.
    const code=esc(line.replace(/[\u202a-\u202e\u2066-\u2069\u200b-\u200f]/g,ch=>'[U+'+ch.charCodeAt(0).toString(16).toUpperCase()+']'));
    return i>=a&&i<lines.length-b?'<mark>'+(code||' ')+'</mark>':code;
  }).join('\n');
  return {before:render(old),after:render(next),line:a+1};
}
function assistant(){
  const diff=review?differences(review.before,review.after):null;
  if(review)return `<section class="content"><div class="line"><span class="stamp" style="--tone:#ffdc94">${icon('ai')}</span><div><div class="eyebrow">Approval required</div><h2>Allow this edit?</h2></div></div>
     <p class="code padTop">${esc(review.path)}</p><p class="hint">${esc(review.reason)}</p>
     <div class="grid2"><div><h3>Current</h3><pre dir="ltr">${diff.before}</pre></div><div><h3 class="accent">Proposed</h3><pre dir="ltr">${diff.after}</pre></div></div>
     <div class="between padTop"><small>${demo?'Preview only · no disk access':'One file · one approval · expires in 10 min'}</small><div class="row">${btn('deny','Deny','close') }${btn('allow','Allow','check','warn')}</div></div></section>`;
  const edit=mode!=='chat',p=project;
  return `<section class="content"><div class="between"><h2>Assistant</h2><div class="seg">${Object.entries(offline?{replace:'Offline · Replace'}:{chat:'Ask',edit:'Edit file',replace:'Replace'}).map(([k,t])=>btn('mode',t,'',mode===k?'on':'',k,busy)).join('')}</div></div>
   <div class="stack">
    ${mode!=='replace'?`<div class="between"><div class="line"><span class="stamp">${icon('ai')}</span><div><h3>${demo?'Preview':models.length?'Ollama · local':'Ollama unavailable'}</h3>
     <small>${demo?'Try an approval below':models.length?'127.0.0.1 · 11434':'Start Ollama with a local model'}</small></div></div><div class="line">
     ${models.length?`<select id="model" aria-label="Model">${models.map(m=>`<option ${modelName===m?'selected':''}>${esc(m)}</option>`).join('')}</select>`:''}
     ${ib('models','Refresh models','refresh')}</div></div>`:''}
    ${edit?`<div class="card between"><div class="grow"><h3 class="clamp">${esc(p?.file||'Choose one UTF-8 file')}</h3><small class="clamp">${esc(p?.path||'Select a local project first')}</small></div>${btn(p?'file':'project',p?'Change file':'Choose folder','files','soft','',busy)}</div>`:''}
    ${answer?`<div class="answer" dir="auto">${esc(answer)}</div>`:''}
    ${mode==='replace'?`<div class="grid2"><input id="find" placeholder="Exact text to find" value="${demo||example?'Find a space near you.':''}" aria-label="Find"><input id="replacement" placeholder="Replacement" aria-label="Replacement" value="${demo||example?'Park closer to home.':''}"></div>`:
      `<textarea id="prompt" maxlength="4000" rows="3" dir="auto" placeholder="${edit?'Describe your change…':'Ask a question…'}" ${busy?'disabled':''}>${esc(promptText)}</textarea>`}
    <div class="between"><small>${mode==='chat'?'Only your question is sent.':mode==='edit'?'The selected file and request go to Ollama.':'Exact match · offline · no AI model'}</small>
    <div class="line">${p?.undo?btn('undo','Undo','','soft','',busy):''}${btn(mode==='replace'?'replace':'ask',busy?'Waiting…':edit?'Propose edit':'Send','arrow','primary','',busy||edit&&!p?.file||mode!=='replace'&&!models.length)}</div></div>
    ${demo?btn('demoEdit','Try a sample approval','ai','link'):!project?btn('example','Open the included homepage.html example','file','link','',busy):''}
   </div></section>`;
}
function widgetPanel(){
  const all=widgets.slice().sort((w,v)=>(pref.enabled.indexOf(w.id)+1||100)-(pref.enabled.indexOf(v.id)+1||100));
  return `<section class="content"><div class="between"><div><div class="eyebrow">Home layout</div><h2>Widgets & plugins</h2></div>
    <div class="row">${ib('reloadWidgets','Reload plugins','refresh')}${btn('importWidget','Import JSON','plus')}</div></div>
    <p class="hint">Show up to three. Plugins describe clocks, metrics, countdowns or text. They cannot execute code.</p>
    <div class="card" style="max-height:310px;overflow:auto">${all.map(w=>{
      const i=pref.enabled.indexOf(w.id);
      return `<div class="line pillrow"><span class="stamp" style="--tone:${w.accent}">${icon(w.kind)}</span><div class="grow"><h3 class="clamp">${esc(w.name)}</h3><small class="clamp">${esc(widget(w,metrics()))}</small></div>
      ${i>0?ib('move','Move left','up',w.id):''}${imported.has(w.id)?ib('removeWidget','Remove plugin','close',w.id):''}${toggle('widget',w.name,i!==-1,w.id)}</div>`;
    }).join('')}</div>
    <div class="row padTop"><input id="note" class="grow" maxlength="80" placeholder="Make a short note widget" aria-label="Note text">${btn('note','Save note','check')}</div></section>`;
}
function settings(){
  const segment=(a,o)=>`<div class="seg">${Object.entries(o).map(([v,t])=>btn(a,t,'',pref[a]===v?'on':'',v)).join('')}</div>`;
  return `<section class="content"><div class="between"><h2>Settings</h2><span class="tag">Smoothfy · 0.3</span></div>
    <div class="card padTop">
    <div class="between pillrow"><h3>Color</h3>${segment('theme',{violet:'Violet',ice:'Ice',rose:'Rose'})}</div>
    <div class="between pillrow"><h3>Motion</h3>${segment('motion',{soft:'Soft',spring:'Spring',off:'Off'})}</div>
    <div class="between pillrow"><div><h3>Auto-collapse</h3><small>When the pointer leaves, unless pinned</small></div>${toggle('auto','Auto-collapse',pref.auto)}</div>
    <div class="between pillrow"><div><h3>Dock & glass folders</h3><small>Drag the handle below the dock to move it</small></div>${toggle('shelf','Show shelf',visible)}</div>
    ${demo?'':`<div class="between pillrow"><div><h3>Desktop items</h3><small>Include local apps, folders and ZIPs from Desktop</small></div>${toggle('discover','Desktop items',discover)}</div>
    <div class="between pillrow"><div><h3>Below desktop icons</h3><small>Move the island down one row</small></div>${toggle('below','Below desktop icons',below)}</div>
    <div class="between pillrow"><div><h3>Desktop widgets</h3><small>Calendar, tasks, weather, music and system meters</small></div>${toggle('glance','Desktop widgets',glance)}</div>`}
    </div>${demo?'':'<p class="hint">Desktop only · Win + D to return. For a clean layout, right-click the desktop → View → uncheck Show desktop icons.</p>'}<div class="between padTop"><small>${demo?'This preview uses sample data and never edits files.':'Ctrl + Alt + Space to open · Esc to collapse'}</small>${btn('quit',demo?'Collapse':'Quit island','power')}</div></section>`;
}
function draw(){
  if(role==='shelf'||role==='glance')return;
  $('#nav').innerHTML=Object.entries(tabs).map(([id,t])=>`<button class="${id===tab?'selected':''}" data-act="tab" data-value="${id}" aria-label="${t}" aria-pressed="${tab===id}" title="${t}">${icon(id)}${id===tab?`<span>${t}</span>`:''}</button>`).join('');
  island.classList.toggle('review',!!review);$('#status').hidden=true;
  if(tab==='gpu')performancePanel();else view.innerHTML=({home,planner,weather:weatherView,dev:developer,ai:assistant,music:player,files:filesView,widgets:widgetPanel,settings})[tab]();
  loadOnline();lastLine=-2;$('#full').scrollTop=0;updateTime();updateWidgets();size();
  if(review)requestAnimationFrame(()=>{
    for(const p of document.querySelectorAll('#view pre')){
      const mark=p.querySelector('mark');
      if(mark)p.scrollTop=Math.max(0,mark.offsetTop-50);
    }
  });
}
function addNote(){
  widgets=widgets.filter(w=>w.id!=='my-note');
  if(pref.note)widgets.push({id:'my-note',kind:'text',name:'Note',value:pref.note,accent:'#ffcb9f'});
}
async function refreshModels(){
  try{models=await invoke('models')}catch{models=[]}
  if(!models.includes(modelName))modelName=models[0]||'';
  if(tab==='ai'&&!review&&!busy)draw();
}
function enable(id){
  if(pref.enabled.includes(id))return;
  pref.enabled=[id,...pref.enabled].slice(0,3);
}
function setReview(r){
  review=r;clearTimeout(timer);tab='ai';expand();draw();
}
async function onAction(a,v){
  if(review&&!['allow','deny','expand','collapse','lock'].includes(a))return notify('Review this change first.');
  switch(a){
    case 'expand':return expand();
    case 'collapse':return collapse();
    case 'tab':return go(v);
    case 'lock':pref.pinned=!pref.pinned;theme();dismissLater();notify(pref.pinned?'Island pinned open':'Island unpinned');return;
    case 'theme':case 'motion':pref[a]=v;theme();draw();return;
    case 'auto':pref.auto=!pref.auto;theme();draw();dismissLater();return;
    case 'appPage':appPage++;drawShelf();return;
    case 'filePage':filePage++;drawShelf();return;
    case 'listMode':listMode=v;draw();return;
    case 'spotify':case 'launch':case 'showTab':case 'showPins':case 'revealPin':
      if(role==='shelf')closeLibrary();
      if(role==='panel'&&a==='showTab')return go(v);
      return invoke(a,v);
    case 'quit':case 'resetPosition':case 'folder':case 'code':case 'terminal':return invoke(a,v);
    case 'glance':case 'discover':case 'shelf':{
      const result=await invoke(a,!({shelf:visible,glance,discover})[a]);
      if(result)shelfData(result);draw();return;
    }
    case 'addPin':case 'removePin':case 'refreshPins':case 'first':case 'restore':
      if(a==='addPin')listMode=v==='app'?'apps':'files';
      await invoke(a,v);draw();return;
    case 'example':{
      const p=await invoke('example');
      project=p;example=true;mode='replace';answer='';go('ai');return;
    }
    case 'project':case 'file':case 'info':project=await invoke(a);example=false;answer='';draw();return;
    case 'models':return refreshModels();
    case 'mode':mode=offline?'replace':v;answer='';draw();return;
    case 'edit':mode=offline?'replace':'edit';answer='';return go('ai');
    case 'demoEdit':if(demo)setReview(demoReview().review);return;
    case 'ask':{
      if(busy)return;
      if(!promptText.trim())return notify('Enter a request first.');
      busy=true;answer='';clearTimeout(timer);draw();
      let r,error;
      try{r=await invoke('ask',{prompt:promptText,model:modelName,mode})}catch(e){error=e}
      busy=false;
      if(r?.review){promptText='';setReview(r.review)}
      else{
        if(r?.answer){answer=r.answer;promptText=''}
        draw();if(error)fail(error);else if(tab!=='ai')notify('Your answer is in Assistant.');
      }
      dismissLater();return;
    }
    case 'undo':case 'replace':{
      const r=await invoke(a,a==='replace'?{find:$('#find').value,replacement:$('#replacement').value}:null);
      return setReview(r.review);
    }
    case 'allow':case 'deny':{
      if(!review||busy)return;
      busy=true;
      try{
        const r=await invoke('decide',{id:review.id,allow:a==='allow'});
        if(project)project.undo=!!(r.written?r.undo:project.undo);
        if(r.written)example=false;
        answer=r.written?(demo?'Done · Sample updated in memory.':'Done · Saved the reviewed file.'):'Denied · No file changed.';
      }catch(e){answer='Could not apply this review. '+e.message}
      finally{busy=false;review=null;draw();dismissLater()}
      return;
    }
    case 'source':return setSource(v);
    case 'track':return useLocal(+v,true);
    case 'tracks':case 'lyrics':$('#'+a).click();return;
    case 'transport':return transportAction(v);
    case 'line':return transportAction('seek',+v);
    case 'session':return transportAction('source');
    case 'repeat':audio.loop=repeat=!repeat;draw();return;
    case 'move':{
      const i=pref.enabled.indexOf(v);
      if(i>0)[pref.enabled[i],pref.enabled[i-1]]=[pref.enabled[i-1],pref.enabled[i]];
      break;
    }
    case 'note':{
      const s=$('#note').value.trim();if(!s)return notify('Enter a note.');
      pref.note=s;addNote();enable('my-note');break;
    }
    case 'widget':if(pref.enabled.includes(v))pref.enabled=pref.enabled.filter(id=>id!==v);else enable(v);break;
    case 'importWidget':case 'removeWidget':case 'reloadWidgets':{
      const result=await invoke(a,v);if(!result)return;
      widgets=result.widgets;addNote();
      if(result.id){imported.add(result.id);enable(result.id)}
      pref.enabled=pref.enabled.filter(id=>widgets.some(w=>w.id===id));break;
    }
    default:return extras(a,v);
  }
  theme();draw();
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-act]');if(b)onAction(b.dataset.act,b.dataset.value).catch(fail);
});
document.addEventListener('input',e=>{
  if(e.target.id==='appSearch'){searchText=e.target.value;updateResults()}
  if(e.target.id==='cityName')draftCity=e.target.value;
  if(e.target.id==='newTask')draftTask=e.target.value;
  if(e.target.id==='prompt')promptText=e.target.value;
  if(e.target.id==='volume')audio.volume=+e.target.value;
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.dataset?.group)invoke('category',{id:el.dataset.group,category:el.value}).catch(fail);
  if(el.id==='model')modelName=el.value;
  if(el.id==='cards'){selected=el.value;performancePanel()}
  if(el.id==='seek')transportAction('seek',+el.value).catch(fail);
  if(el.type!=='file')return;
  const files=Array.from(el.files);el.value='';if(!files.length)return;
  (async()=>{
    if(el.id==='tracks')return addAudio(files);
    const file=files[0];
    if(el.id==='artwork'){
      if(file.size>8000000||!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Choose a PNG, JPEG or WebP up to 8 MB.');
      const id=songId(current());if(!id)return;
      if(customArt.has(id))URL.revokeObjectURL(customArt.get(id));
      customArt.set(id,URL.createObjectURL(file));draw();return;
    }
    if(el.id==='lyrics'){
      clearLyrics();usingManual=true;
      lrc=await readLrc(file);lyricName=file.name;
      if(source==='local'&&tracks[index])Object.assign(tracks[index],{lines:lrc,lyrics:lyricName});
      draw();
    }
    if(el.id==='manifest'&&demo){
      if(file.size>8192)throw Error('Widget file too large.');
      const w=JSON.parse(await file.text());
      if(w.schema!==1||typeof w.name!=='string'||typeof w.value!=='string'||!['clock','text','countdown','metric'].includes(w.kind)||
        !/^[a-z][a-z0-9-]{1,30}$/.test(w.id)||!/^#[a-f0-9]{6}$/i.test(w.accent)||widgets.some(x=>w.id===x.id))throw Error('Invalid or duplicate widget.');
      widget(w,metrics());widgets.push(w);imported.add(w.id);enable(w.id);draw();
    }
  })().catch(fail);
});
async function start(){
  hydrate();
  if(demo)demoData();
  else{
    const initial=await invoke('init');
    offline=!!initial.offline;
    if(offline)mode='replace';
    shelfData(initial);syncPlanner(initial.planner);
    media=initial.media||media;
    ({project,widgets}=initial);imported=new Set(initial.imported||[]);
    if(initial.track)windowsTrack={...initial.track,stamp:Date.now()};
    if(initial.stats)stats=initial.stats;
  }
  addNote();pref.enabled=pref.enabled.filter(id=>widgets.some(w=>w.id===id));
  drawShelf();
  if(role==='shelf'){setInterval(desktopClock,10000);return}
  if(role==='glance'){glanceView();setInterval(desktopClock,10000);return}
  draw();
  if(!demo&&pref.auto&&!pref.pinned)collapse();
  else if(!demo)invoke('active',true);
  setInterval(updateTime,400);setInterval(updateWidgets,8000);
  if(demo){
    setInterval(()=>{
      const g=card();g.load=14+Math.round(10*Math.random());stats.ram=41+Math.round(2*Math.random());signal({stats});
    },2700);
  }
}
start().catch(fail);
