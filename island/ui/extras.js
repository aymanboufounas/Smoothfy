'use strict';
// The launcher lives inside the dock window. Closing it also removes the
// launcher's hit region, so the surrounding desktop stays clickable.
const groupNames=['Dev','Games','Browsers','Media','Social','Office','System','Other'];
let launchOpen=false,filter='All',searchText='',asTable=false,indexing=false,below=false;
let tasks=[],city=null,forecast=null,weatherError='',loadingWeather=false,autoLyrics=false,cityHits=[],cityStatus='';
let onlineText='',lyricsMessage='',lookupId='',lyricsGeneration=0,usingManual=false;
const two=n=>String(n).padStart(2,'0');
const dateKey=d=>[d.getFullYear(),two(d.getMonth()+1),two(d.getDate())].join('-');
const dayOf=k=>new Date(k+'T12:00:00');
let chosen=dateKey(new Date()),draftTask='',draftCity='';
function iconApp(a){
  return a.icon?.startsWith('data:image/png')?`<img src="${esc(a.icon)}" alt="">`:`<span class="letter">${esc(a.name.slice(0,1))}</span>`;
}
function filteredApps(){
  const q=searchText.toLowerCase().trim();
  return apps.filter(a=>(filter==='All'||a.category===filter)&&(a.name+' '+(a.category||'')).toLowerCase().includes(q))
    .sort((a,b)=>a.name.localeCompare(b.name,undefined,{sensitivity:'base'}));
}
function tile(a){
  return `<button class="tile" data-act="launch" data-value="${esc(a.id)}" title="${esc(a.name)}" ${a.error?'disabled':''}>${iconApp(a)}<span class="clamp">${esc(a.name)}</span></button>`;
}
function appResults(){
  const list=filteredApps();
  const q=searchText.trim().toLowerCase();
  const folders=q&&filter==='All'?pins.filter(p=>p.name.toLowerCase().includes(q)):[];
  const cats=['All',...groupNames.filter(k=>apps.some(a=>a.category===k))];
  const table=`<table><thead><tr><th>Application</th><th>Category</th><th>Source</th><th>Dock</th></tr></thead><tbody>${list.map(a=>`<tr>
    <td><button class="appRow" data-act="launch" data-value="${esc(a.id)}" ${a.error?'disabled':''}>${iconApp(a)}<span class="clamp">${esc(a.name)}</span></button></td>
    <td><select aria-label="Category of ${esc(a.name)}" data-group="${esc(a.id)}">${groupNames.map(c=>`<option ${a.category===c?'selected':''}>${c}</option>`).join('')}</select></td>
    <td>${!a.auto?'Pinned':a.menu?'Start menu':'Desktop'}</td>
    <td>${ib(a.auto?'first':'unpinApp',a.auto?'Pin to front':'Unpin',a.auto?'plus':'check',a.id)}</td></tr>`).join('')}</tbody></table>`;
  const showPinned=!q&&filter==='All'&&!asTable&&apps.length;
  return `${showPinned?`<div class="sectionHead"><b>Pinned</b>${btn('table','Edit pins','','link')}</div><div class="tiles">${apps.slice(0,6).map(tile).join('')}</div>`:''}
    <div class="sectionHead"><b>${q?'Results':'All apps'} <small>${list.length}</small></b><span class="order">A–Z</span>
    <div class="seg">${btn('grid','Grid','',''+(!asTable?'on':''))}${btn('table','Table','',asTable?'on':'')}</div></div>
    <div class="groupTabs">${cats.map(k=>btn('filter',k,'',k===filter?'on':'',k)).join('')}</div>
    <div id="appScroll">
    ${folders.length?`<div class="folderHits">${folders.map(p=>btn('revealPin',p.name,p.kind==='zip'?'zip':'files','soft',p.id)).join('')}</div>`:''}
    ${!list.length?(folders.length?'':`<p class="empty">${indexing?'Finding installed apps…':'No matching apps. Try a different name or category.'}</p>`):asTable?table:`<div class="tiles">${list.map(tile).join('')}</div>`}
    </div>`;
}
function launcher(){
  return `<section id="launcher" role="dialog" aria-label="App library" ${launchOpen?'':'hidden'}>
    <div class="searchBar">${icon('search')}<input id="appSearch" placeholder="Search apps and folders" autocomplete="off" maxlength="100" aria-label="Search apps and folders" value="${esc(searchText)}">${ib('library','Close app library','close')}</div>
    <div id="appResults">${launchOpen?appResults():''}</div>
    <div class="launchFoot">${btn('showPins','Manage shortcuts','files','link')}<small>${indexing?'Finding installed apps…':'Enter to launch · Esc to close'}</small>${ib('refreshPins','Refresh apps','refresh')}</div>
  </section>`;
}
function updateResults(keep=false){
  if(!launchOpen)return;
  const top=keep?$('#appScroll')?.scrollTop:0;
  $('#appResults').innerHTML=appResults();
  if($('#appScroll'))$('#appScroll').scrollTop=top||0;
  requestAnimationFrame(shape);
}
function closeLibrary(){
  if(!launchOpen)return;
  launchOpen=false;searchText='';filter='All';
  shelf.classList.remove('browsing');
  $('#launcher').hidden=true;shape();invoke('launcher',false).catch(fail);
}
function toggleLibrary(){
  if(launchOpen)return closeLibrary();
  launchOpen=true;shelf.classList.add('browsing');
  const menu=$('#launcher');
  menu.hidden=false;$('#appSearch').value='';
  updateResults();
  invoke('launcher',true).catch(fail);
  requestAnimationFrame(()=>$('#appSearch')?.focus?.());
}
function syncPlanner(p){
  if(!p)return;
  ({tasks=[],city=null,forecast=null,loadingWeather=false,weatherError='',autoLyrics=false}=p);
}
function condition(code,night){
  if(code==null)return ['cloud','Unavailable'];
  if(code===0)return night?['moon','Clear night']:['sun','Sunny'];
  if(code<=3)return ['cloud',code===3?'Overcast':'Partly cloudy'];
  if(code<=48)return ['cloud','Fog'];
  if(code>=95)return ['storm','Thunderstorms'];
  if((code>=71&&code<=77)||code>=85)return ['snow','Snow'];
  return ['rain',code<60?'Drizzle':'Rain'];
}
function weatherTile(){
  const [glyph,desc]=condition(forecast?.code,forecast?.night);
  const detail=weatherError?'Last update failed':forecast?desc:loadingWeather?'Updating…':'Choose your city';
  return `<button class="weatherTile" data-act="showTab" data-value="weather">
    <span class="weatherIcon">${icon(city?glyph:'sun')}</span><span class="grow"><b class="clamp">${esc(city?.name||'Weather')}</b><small class="clamp">${esc(detail)}</small></span>
    <strong>${forecast?forecast.temp+'°':city?'—':icon('plus')}</strong></button>`;
}
function reminders(){
  const today=dateKey(new Date());
  const due=tasks.filter(t=>t.day===today),todo=due.filter(t=>!t.done);
  return `<div class="glass toDo">
    <div class="between"><button data-act="showTab" data-value="planner">${icon('check')} Today <small>${due.length-todo.length}/${due.length}</small></button>${ib('showTab','Add a task','plus','planner')}</div>
    ${todo.slice(0,2).map(t=>`<button class="todoRow" data-act="toggleTask" data-value="${esc(t.id)}"><i></i><span class="clamp" dir="auto">${esc(t.text)}</span></button>`).join('')||`<button data-act="showTab" data-value="planner" class="small">${due.length?'All tasks complete':'Add a task for today'}</button>`}
    </div>`;
}
function planner(){
  const at=dayOf(chosen),year=at.getFullYear(),month=at.getMonth(),now=dateKey(new Date());
  const start=(new Date(year,month,1).getDay()+6)%7,count=new Date(year,month+1,0).getDate();
  const list=tasks.filter(t=>t.day===chosen).sort((a,b)=>Number(a.done)-Number(b.done));
  const title=at.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
  return `<section class="content"><div class="between"><h2>Calendar & tasks</h2>${btn('today','Today','calendar')}</div>
    <div class="planner grid2 padTop"><div class="card">
    <div class="between month">${ib('month','Previous month','left','-1')}<h3>${title}</h3>${ib('month','Next month','arrow','1')}</div>
    <div class="cal">${['M','T','W','T','F','S','S'].map(k=>`<small>${k}</small>`).join('')}${'<i></i>'.repeat(start)}
    ${Array.from({length:count},(_,i)=>{
      const key=dateKey(new Date(year,month,i+1));
      const cls=[chosen===key?'chosen':'',now===key?'today':'',tasks.some(t=>t.day===key&&!t.done)?'due':''].join(' ');
      return btn('day',String(i+1),'',cls,key);
    }).join('')}</div></div>
    <div class="card"><h3>${at.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'short'})}</h3>
    <div class="line padTop"><input id="newTask" aria-label="Task" dir="auto" class="grow" maxlength="120" placeholder="New task" value="${esc(draftTask)}">${ib('addTask','Add task','plus','','primary')}</div>
    <div class="taskScroll">${list.map(t=>`<div class="line pillrow">${ib('toggleTask',t.done?'Mark unfinished':'Complete task',t.done?'check':'circle',t.id,'taskCheck')}<span dir="auto" class="grow ${t.done?'complete':''}">${esc(t.text)}</span>${ib('deleteTask','Delete task','close',t.id)}</div>`).join('')||'<p class="hint">No tasks for this day.</p>'}</div>
    </div></div></section>`;
}
function weatherView(){
  const f=forecast,[glyph,desc]=condition(f?.code,f?.night);
  return `<section class="content"><div class="between"><h2>Weather</h2><small>Open-Meteo · °C</small></div>
    <div class="line padTop"><input id="cityName" class="grow" maxlength="80" aria-label="City" placeholder="Find a city" value="${esc(draftCity)}">${btn('searchCity','Find city','search','soft')}</div>
    <div class="toolbar padTop">${cityHits.map((c,i)=>btn('selectCity',c.name+' · '+c.area,'','soft',String(i))).join('')}</div>
    <p class="hint">${esc(cityStatus||weatherError||(!city?'Search sends the city name to Open-Meteo. Select a city for current weather and a five-day forecast.':' '))}</p>
    ${city?`<div class="card"><div class="between"><div class="line grow"><span class="weatherIcon">${icon(glyph)}</span><div><h2>${esc(city.name)} ${f?f.temp+'°':''}</h2>
    <small>${loadingWeather?'Updating…':esc(f?desc+' · '+f.wind+' km/h wind':'No current weather')}</small></div></div>
    ${ib('refreshWeather','Update weather','refresh','', 'icon',loadingWeather)}</div>
    ${f?`<div class="forecast">${f.days.map(d=>`<div><small>${dayOf(d.date).toLocaleDateString('en-GB',{weekday:'short'})}</small>${icon(condition(d.code,false)[0])}<b>${d.high}°</b><small>${d.low}°</small></div>`).join('')}</div>`:''}
    <div class="between padTop"><small>${f?'Updated '+new Date(f.updated).toLocaleString():''}</small>${btn('clearCity','Remove city','','link')}</div></div>`:''}</section>`;
}

function songId(t){return t?.title?JSON.stringify([t.title,t.artist||'',Math.round(t.duration||0)]):''}
const customArt=new Map();
function clearLyrics(){
  lookupId='';usingManual=false;onlineText='';lyricsMessage='';lyricsGeneration++;lrc=[];lyricName='';lastLine=-2;
}
async function loadOnline(){
  const t=windowsTrack,key=songId(t);
  if(!autoLyrics||!key||source!=='windows'||!t.spotify||!t.artist||usingManual||key===lookupId||tab!=='music'||closed)return;
  const id=++lyricsGeneration;lookupId=key;lyricsMessage='Looking for synced lyrics…';lastLine=-2;
  try{
    const reply=await invoke('lyrics',key);
    if(id!==lyricsGeneration||songId(windowsTrack)!==key)return;
    lrc=fmt.lrc(reply?.sync||'');
    onlineText=lrc.length?'':reply?.plain||'';
    lyricName=lrc.length?'LRCLIB · Synced':onlineText?'LRCLIB · Plain text':'';
    lyricsMessage=reply?.instrumental?'Instrumental':lyricName?'':'No matching lyrics found. You can load a local .lrc file.';
  }catch{
    if(id!==lyricsGeneration)return;
    lyricsMessage='Could not reach LRCLIB. Retry or load a local .lrc file.';
  }
  if(tab==='music')draw();
}
function lyricTools(t){
  if(!t.spotify||source!=='windows')return `<small class="clamp">${esc(lyricName||'Local files only')}</small>`;
  return `<div class="between lyricSettings"><small>${esc(lyricName||'Auto lyrics sends title and artist to LRCLIB.')}</small>
    ${autoLyrics&&lyricsMessage&&lyricsMessage.indexOf('Could not')===0?ib('retryLyrics','Retry','refresh'):''}
    <span class="line"><small>Auto</small>${toggle('autoLyrics','Automatic Spotify lyrics',autoLyrics)}</span></div>`;
}
async function extras(a,v){
  switch(a){
    case 'library':return toggleLibrary();
    case 'grid':case 'table':asTable=a==='table';return updateResults();
    case 'filter':filter=v;return updateResults();
    case 'unpinApp':return invoke(a,v);
    case 'day':chosen=v;return draw();
    case 'today':chosen=dateKey(new Date());return draw();
    case 'month':{
      const at=dayOf(chosen);at.setDate(1);at.setMonth(at.getMonth()+Number(v));chosen=dateKey(at);return draw();
    }
    case 'addTask':{
      if(!draftTask.trim())return notify('Enter a task.');
      const text=draftTask;draftTask='';
      try{await invoke('task',{op:'add',day:chosen,text})}catch(e){draftTask=text;throw e}
      $('#newTask')?.focus?.();return;
    }
    case 'toggleTask':case 'deleteTask':return invoke('task',{op:a==='toggleTask'?'toggle':'remove',id:v});
    case 'searchCity':{
      cityHits=[];cityStatus='Searching…';draw();
      try{
        cityHits=await invoke('cities',draftCity);
        cityStatus=cityHits.length?'Choose your city.':'No matching city found.';
      }catch{cityStatus='Enter a city name and check your internet connection.'}
      if(tab==='weather')draw();return;
    }
    case 'selectCity':case 'clearCity':
      cityHits=[];draftCity='';cityStatus='';return invoke('city',a==='clearCity'?null:+v);
    case 'refreshWeather':return invoke('weather');
    case 'artwork':return $('#artwork').click();
    case 'autoLyrics':{
      const enabled=!autoLyrics;
      if(!usingManual)clearLyrics();
      await invoke('autoLyrics',enabled);autoLyrics=enabled;draw();return;
    }
    case 'retryLyrics':clearLyrics();draw();return;
    case 'below':return invoke('below',!below);
  }
}

