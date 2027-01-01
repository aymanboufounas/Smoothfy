'use strict';
const {app, BrowserWindow, dialog, ipcMain, nativeImage, screen, shell, session, Menu, Tray, globalShortcut}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {spawn}=require('node:child_process');
const {randomUUID}=require('node:crypto');
const {Workspace}=require('./lib/workspace.cjs');
const offline=process.env.SMOOTHFY_OFFLINE==='1';
const model=offline?null:require('./lib/model.cjs'), plugins=require('./lib/plugins.cjs');
const {describe}=require('./lib/shelf.cjs');
const {Sensors}=require('./lib/sensors.cjs');
app.setName('Smooth AI Island');
if(!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance',()=>open());
  app.whenReady().then(init).catch(e=>{dialog.showErrorBox('Smooth AI',e.message);app.quit()});
}
const ui=path.join(__dirname,'ui','index.html');
const repo=path.dirname(__dirname);
const space=new Workspace();
const icon=path.join(repo,'crates','shell','res','smooth.ico');
const webURL=pathToFileURL(ui).href;
let panel,shelf,sensors,tray,config,state,widgets,waiting=false,shelfCache=[],asking=false;
const roles=new Map();
let lastStats=null,lastTrack=null;
const tell=(w,msg)=>{if(w&&!w.isDestroyed()&&!w.webContents.isLoadingMainFrame())w.webContents.send('signal',msg)};
const open=(tab)=>{if(panel&&!panel.isDestroyed()){panel.show();panel.focus();tell(panel,{open:tab||true})}};
function save(){
  const tmp=config+'.new';
  fs.writeFileSync(tmp,JSON.stringify(state,null,2),{mode:0o600});
  fs.renameSync(tmp,config);
}
function make(role,w,h,x,y) {
  const win=new BrowserWindow({x,y,width:w,height:h,frame:false,transparent:true,backgroundColor:'#00000000',
    show:false,resizable:false,skipTaskbar:true,alwaysOnTop:role==='panel',hasShadow:false,icon,title:'Smooth AI · '+role,
    webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,
      webSecurity:true,allowRunningInsecureContent:false,webviewTag:false,devTools:false,spellcheck:false}});
  roles.set(win.webContents.id,role);
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',e=>e.preventDefault());
  if(role==='panel')win.webContents.on('did-start-loading',()=>{space.cancel();waiting=false});
  win.webContents.on('will-attach-webview',e=>e.preventDefault());
  const wcId=win.webContents.id;
  win.on('closed',()=>{roles.delete(wcId);if(role==='panel')app.quit();else shelf=null});
  win.once('ready-to-show',()=>{if(role==='panel'||state.showShelf)win.showInactive()});
  win.loadFile(ui,{query:{role}});
  return win;
}
function sendShelf(refresh=true){
  if(refresh)shelfCache=state.pins.map(p=>describe(p,b=>{
    const im=nativeImage.createFromBuffer(b); if(im.isEmpty())return '';
    const {width,height}=im.getSize();
    return im.resize(width>=height?{width:128}:{height:128}).toDataURL();
  }));
  const msg={pins:shelfCache,visible:state.showShelf};
  tell(panel,msg);tell(shelf,msg);return msg;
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
  const a=screen.getPrimaryDisplay().workArea;
  const width=Math.min(798,a.width);
  if(panel&&!panel.isDestroyed())panel.setBounds({x:a.x+Math.round((a.width-width)/2),y:a.y,width,height:Math.min(662,a.height)});
  if(shelf&&!shelf.isDestroyed())shelf.setBounds({x:a.x+Math.max(0,Math.round((a.width-546)/2)),y:a.y+Math.max(0,a.height-324),width:Math.min(546,a.width),height:260});
}
function setShape(win,boxes){
  if(!Array.isArray(boxes)||boxes.length>10)return;
  const b=boxes.map(({x,y,width,height})=>({x:Math.floor(x),y:Math.floor(y),width:Math.ceil(width),height:Math.ceil(height)}));
  if(b.every(r=>Object.values(r).every(n=>Number.isSafeInteger(n)&&Math.abs(n)<5000)))win.setShape(b);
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
  const win=role==='panel'?panel:shelf;
  if(name==='shape'){setShape(win,arg);return true}
  if(asking && ['ask','project','file','replace','undo','decide','example'].includes(name))throw Error('Wait for the current request.');
  if(name==='init'){
    const data={offline,pins:shelfCache,visible:state.showShelf,widgets:[],project:null};
    if(role==='panel')Object.assign(data,{widgets,imported:state.imported.map(w=>w.id),project:space.info(),track:lastTrack,stats:lastStats});
    return data;
  }
  if(name==='showPins'){open('files');return true}
  if(name==='refreshPins')return sendShelf();
  if(name==='revealPin'){
    const pin=state.pins.find(p=>p.id===arg);
    if(!pin||fs.realpathSync.native(pin.file)!==pin.file)throw Error('Re-pin this item.');
    if(pin.kind==='zip')shell.showItemInFolder(pin.file);
    else {if(!fs.statSync(pin.file).isDirectory())throw Error('Folder unavailable.'); const err=await shell.openPath(pin.file);if(err)throw Error(err)}
    return true;
  }
  if(role!=='panel')throw Error('Use the island for this action.');
  if(['project','file','undo','replace','ask','decide','example'].includes(name)&&waiting&&name!=='decide')throw Error('Finish reviewing the proposed edit.');
  switch(name){
    case 'quit':app.quit();return true;
    case 'active':if(sensors)sensors.active=!!arg;return true;
    case 'media':sensors.command(arg);return true;
    case 'shelf':
      state.showShelf=!!arg; save();
      if(!shelf||shelf.isDestroyed()){shelf=make('shelf',546,260,0,0);arrange()}
      if(state.showShelf)shelf.showInactive();else shelf.hide();
      return sendShelf(false);
    case 'resetPosition':arrange();return true;
    case 'addPin':{
      if(state.pins.length>=4)throw Error('Unpin one item first. The shelf holds four.');
      const folder=arg==='folder';
      const p=await pick(folder?'Pin folder':'Pin ZIP',folder,folder?undefined:[{name:'ZIP archive',extensions:['zip']}]);
      if(!p)return;
      const file=fs.realpathSync.native(p);
      if(!folder&&!file.toLowerCase().endsWith('.zip'))throw Error('Select a .zip archive.');
      if(!state.pins.some(v=>v.file===file))state.pins.push({id:randomUUID(),file,kind:folder?'folder':'zip'});
      state.showShelf=true;save();shelf?.showInactive();return sendShelf();
    }
    case 'removePin':state.pins=state.pins.filter(x=>x.id!==arg);save();return sendShelf();
    case 'example':{
      const dir=path.join(repo,'examples','website');
      const file=path.join(dir,'homepage.html');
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
  state={pins:[],imported:[],showShelf:true};
  if(fs.existsSync(config)){
    const v=JSON.parse(fs.readFileSync(config,'utf8'));
    state={showShelf:v.showShelf!==false,pins:v.pins.slice(0,4),imported:v.imported.slice(0,24).map(plugins.validate)};
  }
  Menu.setApplicationMenu(null);
  session.defaultSession.setPermissionRequestHandler((_wc,_permission,cb)=>cb(false));
  session.defaultSession.setPermissionCheckHandler(()=>false);
  session.defaultSession.on('will-download',e=>e.preventDefault());
  session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(_d,cb)=>cb({cancel:true}));
  ipcMain.handle('studio',handle);
  widgets=listWidgets();sendShelf();
  panel=make('panel',798,662,0,0);shelf=make('shelf',546,260,0,0);arrange();
  screen.on('display-metrics-changed',arrange);
  screen.on('display-removed',arrange);
  sensors=new Sensors(repo,m=>{
    if(m.stats)lastStats=m.stats;
    if('track' in m)lastTrack=m.track;
    tell(panel,m);
  });
  tray=new Tray(icon);tray.setToolTip('Smooth AI');
  tray.on('click',()=>open());
  tray.setContextMenu(Menu.buildFromTemplate([
    {label:'Open island',click:()=>open()},{label:'Show files',click:()=>open('files')},
    {label:'Recenter',click:arrange},{type:'separator'},{label:'Quit island',click:()=>app.quit()}
  ]));
  globalShortcut.register('CommandOrControl+Alt+Space',()=>open());
  app.on('will-quit',()=>{globalShortcut.unregisterAll();sensors.close()});
}
