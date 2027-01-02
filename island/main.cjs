'use strict';
const {app, BrowserWindow, dialog, ipcMain, nativeImage, screen, shell, session, Menu, Tray, powerMonitor, globalShortcut}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {spawn}=require('node:child_process');
const {randomUUID,createHash}=require('node:crypto');
const {Workspace}=require('./lib/workspace.cjs');
const offline=process.env.SMOOTHFY_OFFLINE==='1'||process.argv.includes('--offline');
const model=offline?null:require('./lib/model.cjs'), plugins=require('./lib/plugins.cjs');
const {describe}=require('./lib/shelf.cjs');
const {Sensors}=require('./lib/sensors.cjs');
const {WindowsBridge,syncVisibility,layout}=require('./lib/windows.cjs');
const {collect,appInfo,checkedApp}=require('./lib/desktop.cjs');
const {categories,updateTasks}=require('./lib/organizer.cjs');
const {classified,packagePath,installedApps,menuItems,steamInfo}=require('./lib/catalog.cjs');
const services=require('./lib/services.cjs');
const board=require('./ui/board-layout.js');
app.setName('Smooth AI Island');
if(!app.requestSingleInstanceLock()||process.argv.includes('--quit')) app.quit();
else {
  app.on('second-instance',(_event,args)=>args.includes('--quit')?app.quit():open());
  app.whenReady().then(init).catch(e=>{dialog.showErrorBox('Smooth AI',e.message);app.quit()});
}
const ui=path.join(__dirname,'ui','index.html');
// In a packaged build the JavaScript lives in resources/app, two levels below the executables.
const repo=app.isPackaged?path.dirname(process.execPath):path.dirname(__dirname);
const space=new Workspace();
const icon=app.isPackaged?path.join(process.resourcesPath,'smooth.ico'):path.join(repo,'crates','shell','res','smooth.ico');
const webURL=pathToFileURL(ui).href;
let panel,shelf,glance,bridge,sensors,tray,config,state,widgets,waiting=false,shelfCache=[],asking=false;
const roles=new Map(),ready=new Set();
const accelerator='CommandOrControl+Alt+Space';
let desktop=false,icons=true,expanded=false,positions,media='connecting',nativeTrack=null;
let items=[],appCache=[],generation=0,bridgeError=false;
let editing=false,boardShaped=false,settle;
const allWindows=()=>[glance,shelf,panel];
function raiseDesktop(){
  if(!desktop||quitting)return;
  visible();
  // Explorer can finish its own Show Desktop animation after the focus event.
  // Preserve the expanded panel or launcher above the cards without taking focus.
  for(const w of (editing?[shelf,panel,glance]:allWindows()))
    if(ready.has(w)&&w.isVisible())w.moveTop();
}
function editWidgets(){
  if(!state.glance){state.glance=true;save();sendShelf();arrange()}
  editing=true;
  if(sensors)sensors.active=desktop;
  tell(panel,{fold:true});tell(shelf,{away:true});tell(glance,{editBoard:true});
  raiseDesktop();
}
function visible(){
  syncVisibility(shelf,ready.has(shelf),desktop&&state.showShelf);
  syncVisibility(glance,ready.has(glance),desktop&&state.glance&&boardShaped);
  syncVisibility(panel,ready.has(panel),desktop);
}
function onWindows(m){
  if('desktop' in m){
    const changed=desktop!==m.desktop;
    desktop=m.desktop;
    if(desktop&&icons!==m.icons){icons=m.icons;arrange()}
    if(sensors)sensors.active=desktop&&(expanded||state.glance);
    if(changed){
      clearTimeout(settle);
      if(desktop)globalShortcut.register(accelerator,()=>open());
      else {
        globalShortcut.unregister(accelerator);
        tell(panel,{away:true});tell(shelf,{away:true});tell(glance,{away:true});
      }
      watchPointer();
      sensors?.setDesktop(desktop);
    }
    visible();
    if(desktop&&m.covered&&!changed)raiseDesktop();
    if(changed&&desktop){
      if(bridgeError){bridgeError=false;tray?.setToolTip('Smoothfy · Win+D for desktop')}
      raiseDesktop();settle=setTimeout(raiseDesktop,350);
      tell(glance,{returned:true});
      if(state.city&&Date.now()-(state.forecast?.updated||0)>1200000)refreshWeather();
    }
    if(m.failed&&!quitting){
      tray?.setToolTip('Smoothfy · Reconnecting to desktop');
      retry=setTimeout(startBridge,bridgeError?15000:1300);
      bridgeError=true;
    }
    return;
  }
  if(m.media)media=m.media;
  if(media==='unavailable'&&nativeTrack)m.track=nativeTrack;
  if('track' in m)lastTrack=m.track;
  tell(panel,m);tell(glance,m);
}

// A fast move can skip Chromium's mouseleave on a shaped, transparent window.
let panelBox,cursorWatch,lastStats=null,lastTrack=null;
function watchPointer(){
  clearInterval(cursorWatch);
  if(!desktop||!expanded)return;
  let wasInside=false;
  cursorWatch=setInterval(()=>{
    if(!panelBox||panel.isDestroyed())return;
    const c=screen.getCursorScreenPoint(),b=panel.getBounds();
    const x=c.x-b.x-panelBox.x,y=c.y-b.y-panelBox.y;
    const inside=x>=0&&y>=0&&x<panelBox.width&&y<panelBox.height;
    if(!inside&&wasInside)tell(panel,{outside:true});
    wasInside=inside;
  },100);
}
const tell=(w,msg)=>{if(w&&!w.isDestroyed()&&!w.webContents.isLoadingMainFrame())w.webContents.send('signal',msg)};
function open(tab){
  if(!desktop||!ready.has(panel))return;
  visible();panel.moveTop();tell(panel,{open:tab||true});
}
function save(){
  const tmp=config+'.new';
  fs.writeFileSync(tmp,JSON.stringify(state,null,2),{mode:0o600});
  fs.renameSync(tmp,config);
}
function make(role,w,h,x,y) {
  const win=new BrowserWindow({x,y,width:w,height:h,frame:false,transparent:true,backgroundColor:'#00000000',
    show:false,resizable:false,skipTaskbar:true,alwaysOnTop:false,minimizable:false,maximizable:false,hasShadow:false,icon,title:'Smooth AI · '+role,
    webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,
      webSecurity:true,allowRunningInsecureContent:false,webviewTag:false,devTools:false,spellcheck:false}});
  roles.set(win.webContents.id,role);
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',e=>e.preventDefault());
  if(role==='panel')win.webContents.on('did-start-loading',()=>{space.cancel();waiting=false});
  win.webContents.on('will-attach-webview',e=>e.preventDefault());
  const wcId=win.webContents.id;
  win.on('closed',()=>{ready.delete(win);roles.delete(wcId);if(role==='panel')app.quit()});
  // Native icons and the first media update can arrive after renderer init
  // but before did-finish-load, while normal signals are intentionally muted.
  win.webContents.on('did-finish-load',()=>{
    if(role!=='glance')sendShelf();
    if(role!=='shelf'){
      tell(win,{track:lastTrack,media});
      if(lastStats)tell(win,{stats:lastStats});
      tell(win,{planner:plannerData()});
    }
  });
  win.once('ready-to-show',()=>{ready.add(win);visible()});
  win.loadFile(ui,{query:{role}});
  return win;
}
function thumbnail(b){
  const im=nativeImage.createFromBuffer(b);
  if(im.isEmpty())return '';
  const {width,height}=im.getSize();
  return im.resize(width>=height?{width:144}:{height:144}).toDataURL();
}
function sendShelf(){
  const msg={pins:shelfCache,apps:appCache,visible:state.showShelf,discover:state.discover,glance:state.glance,excluded:state.excluded.length,below:state.below,indexing};
  tell(panel,msg);tell(shelf,msg);return msg;
}
const stableId=file=>createHash('sha256').update(file.toLowerCase()).digest('hex').slice(0,26);
let catalog=[],indexing=false,indexed=false;
async function loadMenu(force=false){
  if(indexing||(!force&&indexed)||!state.discover)return;
  indexing=true;sendShelf();
  const roots=[app.getPath('appData'),process.env.ProgramData].filter(Boolean).map(p=>path.join(p,'Microsoft','Windows','Start Menu','Programs'));
  const shortcuts=menuItems(roots);
  catalog=shortcuts;
  await refreshDesktop();
  const packaged=await installedApps().catch(()=>[]);
  catalog=shortcuts.concat(packaged);
  indexing=false;indexed=true;
  return refreshDesktop();
}
async function refreshDesktop(){
  const current=++generation;
  const roots=[app.getPath('desktop')];
  if(process.env.PUBLIC)roots.push(path.join(process.env.PUBLIC,'Desktop'));
  const defaults=[path.join(app.getPath('appData'),'Spotify','Spotify.exe'),path.join(process.env.SystemRoot||'C:\\Windows','explorer.exe')]
    .filter(f=>fs.existsSync(f)).map(file=>({kind:'app',file}));
  const next=collect(state,roots,defaults);
  if(state.discover){
    const known=new Set([...next.map(x=>x.file),...state.excluded].map(f=>f.toLowerCase()));
    for(const x of catalog)if(!known.has(x.file.toLowerCase()))next.push({...x,auto:true});
  }
  for(const x of next)if(x.auto)x.id=stableId(x.file);
  const files=next.filter(x=>x.kind!=='app').slice(0,24);
  const previews=files.map(x=>({...describe(x,thumbnail),auto:x.auto}));
  const seen=new Set(),names=new Set(),apps=[];
  for(const x of next.filter(x=>x.kind==='app').slice(0,520)){
    try{
      let info;
      if(packagePath(x.file)){
        const installed=catalog.find(p=>p.file===x.file);
        if(!installed)continue;
        info={name:installed.name,key:x.file,logo:installed.logo};
      }else if(/\.url$/i.test(x.file)){
        info=steamInfo(x.file);if(!info)continue;
        x.uri=info.uri;
      }else{
        info=appInfo(x.file,f=>shell.readShortcutLink(f));
        x.stamp=info.stamp;
      }
      const {target,key,logo}=info;
      const name=info.name==='explorer'?'File Explorer':info.name;
      if(x.auto&&(seen.has(key)||(x.menu&&names.has(name.toLowerCase()))))continue;
      seen.add(key);names.add(name.toLowerCase());
      apps.push({id:x.id,name,auto:x.auto,menu:!!x.menu,target,logo,file:x.file,steam:!!x.uri});
    }catch{
      if(!x.auto)apps.push({id:x.id,name:path.parse(x.file).name,error:true});
    }
  }
  const results=[];
  for(let i=0;i<apps.length;i+=8){
    if(current!==generation)return;
    results.push(...await Promise.all(apps.slice(i,i+8).map(async({target,logo,file,...a})=>{
      let icon=logo||'';
      if(!icon&&target)try{
        if(a.steam&&fs.existsSync(target))icon=nativeImage.createFromPath(target).toDataURL();
        if(!icon)icon=(await app.getFileIcon(target,{size:'large'})).toDataURL();
      }catch{}
      if(!icon&&a.steam)try{icon=(await app.getFileIcon(file,{size:'normal'})).toDataURL()}catch{}
      return {...a,icon};
    })));
  }
  if(current!==generation)return;
  items=next;shelfCache=previews;appCache=classified(results,state.groups);
  return sendShelf();
}
async function launch(id){
  if(!appCache.some(x=>x.id===id&&!x.error))throw Error('Choose an available shortcut.');
  const x=items.find(p=>p.id===id);
  if(packagePath(x.file)&&catalog.some(p=>p.file===x.file)){
    const exe=path.join(process.env.SystemRoot||'C:\\Windows','explorer.exe');
    return new Promise((resolve,reject)=>{
      const p=spawn(exe,[x.file],{stdio:'ignore',shell:false,detached:true});
      p.once('error',reject);p.once('spawn',()=>{p.unref();resolve(true)});
    });
  }
  if(x.uri&&steamInfo(x.file)?.uri===x.uri)return shell.openExternal(x.uri);
  const f=checkedApp(x,p=>shell.readShortcutLink(p));
  const error=await shell.openPath(f);
  if(error)throw Error(error);
}
let retry,timerWeather,loadingWeather=false,weatherError='',choices=[],quitting=false;
function startBridge(){
  clearTimeout(retry);
  if(quitting)return;
  bridge?.close();
  media='connecting';
  bridge=new WindowsBridge(onWindows,thumbnail);
}
function plannerData(){
  return {tasks:state.tasks,city:state.city,forecast:state.forecast,weatherError,loadingWeather,autoLyrics:state.autoLyrics};
}
function sendPlanner(){
  const planner=plannerData();tell(panel,{planner});tell(glance,{planner});return planner;
}
async function refreshWeather(){
  if(loadingWeather||!state.city)return;
  const city=state.city;
  loadingWeather=true;weatherError='';sendPlanner();
  try{
    const data=await services.weather(city);
    if(city===state.city){state.forecast=data;save()}
  }catch{weatherError='Could not update weather. Check your connection.'}
  finally{
    loadingWeather=false;
    sendPlanner();
    if(city!==state.city)refreshWeather();
  }
}
const lyricCache=new Map();
async function getLyrics(key){
  if(!state.autoLyrics||!key||key!==services.trackKey(lastTrack)||!lastTrack.spotify)return;
  if(!lyricCache.has(key)){
    const response=services.lyrics(lastTrack).catch(e=>{lyricCache.delete(key);throw e});
    lyricCache.set(key,response);
    if(lyricCache.size>24)lyricCache.delete(lyricCache.keys().next().value);
  }
  return lyricCache.get(key);
}
function listWidgets(){
  const list=plugins.load(path.join(__dirname,'plugins'));
  for(const w of state.imported)if(!list.some(x=>w.id===x.id))list.push(w);
  return list;
}
async function pick(title,folder,filters,defaultPath){
  const r=await dialog.showOpenDialog(panel,{title,defaultPath,properties:[folder?'openDirectory':'openFile'],filters});
  if(!r.canceled)return r.filePaths[0];
}
function arrange(){
  const area=screen.getPrimaryDisplay().workArea;
  positions=layout(area,icons,state.below);
  const dock=positions.shelf;
  const maxX=area.x+area.width-dock.width,maxY=area.y+area.height-dock.height;
  if(state.dock){
    dock.x=area.x+Math.round((maxX-area.x)*state.dock.x);
    dock.y=area.y+Math.round((maxY-area.y)*state.dock.y);
  }else if(state.glance){
    const base=board.defaults(area.width,area.height-1,icons);
    if(base.battery.y+base.battery.h>dock.y+dock.height-area.y-216){
      dock.x=Math.min(maxX,Math.max(dock.x,area.x+base.battery.x+base.battery.w+302-dock.width/2));
    }
  }
  tell(glance,{desktopIcons:icons});
  for(const w of allWindows())if(w&&!w.isDestroyed())w.setBounds(positions[roles.get(w.webContents.id)]);
}
function rememberDock(){
  if(!desktop||!positions)return;
  const b=shelf.getBounds(),a=screen.getPrimaryDisplay().workArea;
  if(b.x===positions.shelf.x&&b.y===positions.shelf.y)return;
  state.dock={x:board.clamp((b.x-a.x)/Math.max(1,a.width-b.width),0,1),
              y:board.clamp((b.y-a.y)/Math.max(1,a.height-b.height),0,1)};
  save();arrange();
}
function recenter(){state.dock=null;save();arrange()}
function setShape(win,boxes){
  if(!Array.isArray(boxes)||!boxes.length||boxes.length>20)return;
  const b=boxes.map(({x,y,width,height})=>({x:Math.floor(x),y:Math.floor(y),width:Math.ceil(width),height:Math.ceil(height)}));
  if(b.every(r=>r.width>0&&r.height>0&&Object.values(r).every(n=>Number.isSafeInteger(n)&&Math.abs(n)<32768))){
    if(win===panel)panelBox=b[0];
    win.setShape(b);
    if(win===glance&&!boardShaped){boardShaped=true;visible()}
  }
}
function tool(name){
  if(!space.root||!fs.statSync(space.root).isDirectory())throw Error('Choose a project first.');
  const win=process.env.SystemRoot||'C:\\Windows',programs=process.env.ProgramFiles||'C:\\Program Files';
  const local=process.env.LOCALAPPDATA||app.getPath('appData');
  const files=name==='code'?[path.join(local,'Programs','Microsoft VS Code','Code.exe'),path.join(programs,'Microsoft VS Code','Code.exe')]:
    [path.join(win,'System32','WindowsPowerShell','v1.0','powershell.exe')];
  const binary=files.find(f=>fs.existsSync(f));
  if(!binary)throw Error('The app was not found in its standard Windows folder.');
  return new Promise((resolve,reject)=>{
    const p=spawn(binary,name==='code'?[space.root]:['-NoLogo','-NoProfile','-NoExit'],{cwd:space.root,detached:true,stdio:'ignore',shell:false});
    p.once('error',reject);p.once('spawn',()=>{p.unref();resolve(true)});
  });
}
async function handle(event,name,arg){
  const role=roles.get(event.sender.id);
  if(!role||!event.senderFrame || event.senderFrame!==event.sender.mainFrame||event.senderFrame.url!==webURL+'?role='+role)throw Error('Invalid sender.');
  const win=role==='panel'?panel:role==='glance'?glance:shelf;
  if(name==='shape'){setShape(win,arg);return true}
  if(asking && ['ask','project','file','replace','undo','decide','example'].includes(name))throw Error('Wait for the current request.');
  if(name==='init'){
    const data={offline,pins:shelfCache,apps:appCache,visible:state.showShelf,discover:state.discover,glance:state.glance,excluded:state.excluded.length,widgets:[],project:null,track:lastTrack,stats:lastStats,media,planner:plannerData(),below:state.below,indexing};
    if(role==='glance')Object.assign(data,{board:state.board,desktopIcons:icons,editBoard:editing});
    if(role==='panel')Object.assign(data,{widgets,imported:state.imported.map(w=>w.id),project:space.info(),track:lastTrack,stats:lastStats});
    return data;
  }
  if(name==='editBoard'&&(role==='panel'||role==='glance')){editWidgets();return true}
  if(name==='finishBoard'&&role==='glance'&&editing){
    if(arg!==null){state.board=board.clean(arg);save()}
    editing=false;raiseDesktop();return state.board;
  }
  if(name==='showDate'&&role==='glance'&&typeof arg==='string'&&/^\d{4}-\d\d-\d\d$/.test(arg)&&Number.isFinite(Date.parse(arg))){
    open('planner');tell(panel,{chooseDay:arg});return true;
  }
  if(name==='launcher'&&role==='shelf'){
    if(arg&&desktop){
      shelf.moveTop();
      loadMenu().catch(()=>{indexing=false;sendShelf()});
    }
    return true;
  }
  if(name==='category'&&role==='shelf'){
    const a=appCache.find(x=>x.id===arg.id);
    if(!a||!categories.includes(arg.category))throw Error('Select a category.');
    state.groups[a.id]=a.category=arg.category;save();sendShelf();return true;
  }
  if(name==='task'&&(role==='panel'||role==='glance')){
    state.tasks=updateTasks(state.tasks,arg);save();sendPlanner();return true;
  }
  if(name==='showPins'){open('files');return true}
  if(name==='showTab'&&['home','gpu','music','files','planner','weather'].includes(arg)){open(arg);return true}
  if(name==='media'&&role!=='shelf'){
    if(media==='ready')bridge.command(arg);else sensors.command(arg);
    return true;
  }
  if(role==='glance')throw Error('Use the island for this action.');
  if(name==='launch')return launch(arg);
  if(name==='refreshPins'){if(indexed&&state.discover)return loadMenu(true);return refreshDesktop()}
  if(name==='revealPin'){
    const pin=items.find(p=>p.id===arg&&p.kind!=='app');
    if(!pin||fs.realpathSync.native(pin.file)!==pin.file)throw Error('Re-pin this item.');
    if(pin.kind==='zip')shell.showItemInFolder(pin.file);
    else {if(!fs.statSync(pin.file).isDirectory())throw Error('Folder unavailable.'); const err=await shell.openPath(pin.file);if(err)throw Error(err)}
    return true;
  }
  if(role!=='panel'&&!['first','unpinApp'].includes(name))throw Error('Use the island for this action.');
  if(['project','file','undo','replace','ask','decide','example'].includes(name)&&waiting&&name!=='decide')throw Error('Finish reviewing the proposed edit.');
  switch(name){
    case 'below':state.below=!!arg;save();arrange();return sendShelf();
    case 'cities':choices=await services.cities(arg);return choices;
    case 'city':{
      if(arg!==null&&(!Number.isInteger(arg)||!choices[arg]))throw Error('Select a city from the list.');
      state.city=arg===null?null:choices[arg];state.forecast=null;weatherError='';
      save();sendPlanner();refreshWeather();return true;
    }
    case 'weather':await refreshWeather();return true;
    case 'autoLyrics':state.autoLyrics=!!arg;if(!state.autoLyrics)lyricCache.clear();save();sendPlanner();return true;
    case 'lyrics':return getLyrics(arg);
    case 'quit':app.quit();return true;
    case 'spotify':
      await shell.openExternal('spotify:');return true;
    case 'active':
      expanded=!!arg;watchPointer();
      if(sensors)sensors.active=desktop&&(expanded||state.glance);
      visible();
      if(desktop&&expanded)panel.moveTop();
      return true;
    case 'shelf':case 'glance':
      state[name==='shelf'?'showShelf':'glance']=!!arg;
      save();arrange();visible();sensors.active=desktop&&(state.glance||expanded);return sendShelf();
    case 'discover':state.discover=!!arg;save();return refreshDesktop();
    case 'restore':state.excluded=[];save();return refreshDesktop();
    case 'resetPosition':recenter();return true;
    case 'addPin':{
      const isApp=arg==='app',folder=arg==='folder';
      const list=isApp?state.apps:state.pins;
      if(list.length>=(isApp?24:12))throw Error('Unpin an item first.');
      const p=await pick(isApp?'Pin a trusted app':folder?'Pin folder':'Pin ZIP',folder,folder?undefined:
        isApp?[{name:'Windows application or shortcut',extensions:['exe','lnk']}]:[{name:'ZIP archive',extensions:['zip']}]);
      if(!p)return;
      const file=fs.realpathSync.native(p);
      if(isApp)appInfo(file,f=>shell.readShortcutLink(f));
      else if(!folder&&!file.toLowerCase().endsWith('.zip'))throw Error('Select a .zip archive.');
      const different=v=>v.toLowerCase()!==file.toLowerCase();
      state.excluded=state.excluded.filter(different);
      if(!list.some(v=>!different(v.file)))list.unshift({id:randomUUID(),file,kind:isApp?'app':folder?'folder':'zip'});
      state.showShelf=true;save();visible();return refreshDesktop();
    }
    case 'unpinApp':
      state.apps=state.apps.filter(p=>p.id!==arg);save();return refreshDesktop();
    case 'first':case 'removePin':{
      const item=items.find(x=>x.id===arg);
      if(!item||(role==='shelf'&&item.kind!=='app'))throw Error('Refresh and try again.');
      const group=item.kind==='app'?'apps':'pins';
      const list=state[group].filter(x=>x.id!==arg);
      if(name==='first'){
        if(list.length>=(group==='apps'?24:12))throw Error('Unpin one item first.');
        list.unshift({id:item.id,file:item.file,kind:item.kind});
      }else state.excluded=[...new Set([...state.excluded,item.file])].slice(-256);
      state[group]=list;save();return refreshDesktop();
    }
    case 'example':{
      const dir=path.join(app.isPackaged?app.getPath('userData'):repo,'examples','website');
      const file=path.join(dir,'homepage.html');
      if(app.isPackaged&&!fs.existsSync(file)){
        // Use a private working copy so an app update never replaces a reviewed edit.
        fs.mkdirSync(dir,{recursive:true});
        if(fs.realpathSync.native(dir)!==dir)throw Error('The example path is indirect.');
        fs.copyFileSync(path.join(process.resourcesPath,'homepage.html'),file,fs.constants.COPYFILE_EXCL);
      }
      if(!fs.existsSync(file)||fs.realpathSync.native(file)!==file)throw Error('The example is unavailable.');
      space.open(dir);
      return space.choose(file);
    }
    case 'project':{
      const p=await pick('Choose a project',true);
      if(p)return space.open(p);return space.info();
    }
    case 'file':{
      if(!space.root)throw Error('Choose a project first.');
      const p=await pick('Choose a UTF-8 file inside the current project',false,undefined,space.root);
      if(p)return space.choose(p);return space.info();
    }
    case 'info':return space.info();
    case 'folder':if(space.root){if(!fs.statSync(space.root).isDirectory()||fs.realpathSync.native(space.root)!==space.root)throw Error('Project unavailable.'); const err=await shell.openPath(space.root);if(err)throw Error(err)}return true;
    case 'code':case 'terminal':return tool(name);
    case 'models':return offline?[]:model.models();
    case 'ask':{
      if(offline)throw Error('AI is disabled for offline testing.');
      if(asking)throw Error('One request is already running.');asking=true;
      try{
        const r=await model.ask(space,arg);
        if(r.review){waiting=true;open('ai')}
        return r;
      }finally{asking=false}
    }
    case 'replace':case 'undo':{
      const review=name==='undo'?space.revert():space.replace(arg.find,arg.replacement);waiting=true;return {review};
    }
    case 'decide':{
      try{return space.decide(arg.id,arg.allow)}finally{waiting=space.pending}
    }
    case 'importWidget':{
      const p=await pick('Import a data-only widget',false,[{name:'Widget manifest',extensions:['json']}]);
      if(!p)return;
      const widget=plugins.read(p);
      if(widget.id==='my-note'||widgets.some(w=>w.id===widget.id)||state.imported.length>=24)throw Error('Duplicate ID or widget limit reached.');
      state.imported.push(widget);save();widgets=listWidgets();return {widgets,id:widget.id};
    }
    case 'removeWidget':state.imported=state.imported.filter(w=>w.id!==arg);save();widgets=listWidgets();return {widgets};
    case 'reloadWidgets':widgets=listWidgets();return {widgets};
    default:throw Error('Unknown action.');
  }
}
function init(){
  config=path.join(app.getPath('userData'),'island.json');
  state={board:{},dock:null,pins:[],apps:[],excluded:[],imported:[],showShelf:true,discover:true,glance:true,below:false,groups:{},tasks:[],city:null,forecast:null,autoLyrics:false};
  if(fs.existsSync(config)){
    const v=JSON.parse(fs.readFileSync(config,'utf8'));
    const dock=v.dock&&[v.dock.x,v.dock.y].every(n=>Number.isFinite(n)&&n>=0&&n<=1)?v.dock:null;
    state={...state,board:board.clean(v.board),dock,below:!!v.below,groups:v.groups||{},tasks:v.tasks||[],city:v.city||null,forecast:v.forecast||null,autoLyrics:!!v.autoLyrics,
      showShelf:v.showShelf!==false,pins:v.pins.slice(0,12),imported:v.imported.slice(0,24).map(plugins.validate),
      apps:(v.apps||[]).slice(0,24),excluded:(v.excluded||[]).slice(-256),discover:v.discover!==false,glance:v.glance!==false};
  }
  Menu.setApplicationMenu(null);
  session.defaultSession.setPermissionRequestHandler((_wc,_permission,cb)=>cb(false));
  session.defaultSession.setPermissionCheckHandler(()=>false);
  session.defaultSession.on('will-download',e=>e.preventDefault());
  session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(_d,cb)=>cb({cancel:true}));
  ipcMain.handle('studio',handle);
  widgets=listWidgets();
  shelf=make('shelf',720,340,0,0);glance=make('glance',242,312,0,0);panel=make('panel',798,662,0,0);arrange();
  refreshDesktop().then(()=>{
    if(state.apps.some(x=>packagePath(x.file)))return loadMenu();
  }).catch(e=>dialog.showErrorBox('Desktop shortcuts',e.message));
  shelf.on('moved',rememberDock);
  screen.on('display-metrics-changed',arrange);
  screen.on('display-added',arrange);
  powerMonitor.on('resume',()=>{onWindows({desktop:false});arrange();startBridge()});
  screen.on('display-removed',arrange);
  sensors=new Sensors(repo,m=>{
    if(m.stats)lastStats=m.stats;
    if('track' in m){
      nativeTrack=m.track;
      if(media!=='unavailable')return;
      lastTrack=m.track;
    }
    tell(panel,m);tell(glance,m);
  });
  sensors.active=false;sensors.setDesktop(false);
  startBridge();
  timerWeather=setInterval(()=>{if(desktop)refreshWeather()},1200000);
  tray=new Tray(icon);tray.setToolTip('Smoothfy · Win+D for desktop');
  tray.on('click',()=>open());
  tray.setContextMenu(Menu.buildFromTemplate([
    {label:'Desktop only · Win+D',enabled:false},{label:'Open island',click:()=>open()},{label:'Show files',click:()=>open('files')},
    {label:'Refresh desktop',click:()=>{arrange();startBridge();refreshDesktop().catch(()=>{});visible()}},
    {label:'Edit desktop widgets',click:editWidgets},{label:'Recenter dock',click:recenter},{type:'separator'},{label:'Quit island',click:()=>app.quit()}
  ]));
  app.on('will-quit',()=>{quitting=true;clearTimeout(settle);clearTimeout(retry);clearInterval(timerWeather);clearInterval(cursorWatch);globalShortcut.unregisterAll();sensors.close();bridge.close()});
}
