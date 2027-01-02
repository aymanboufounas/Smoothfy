// Reproducible 0.4 desktop screenshots. Only Smoothfy's three own renderer
// surfaces are captured. Never read desktop files, a screen or a user profile.
'use strict';
const {app,BrowserWindow,ipcMain}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {setTimeout:delay}=require('node:timers/promises');
const {layout}=require('../lib/windows.cjs');
app.disableHardwareAcceleration();
app.commandLine.appendSwitch('force-device-scale-factor','1.25');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'smoothfy-capture-')));
const output=path.resolve(__dirname,'../../captures');
fs.mkdirSync(output,{recursive:true});
const work={x:0,y:0,width:1536,height:864};
const bounds=layout(work,false);
const folderNames=['Projects','Work','Photos','Archive','Downloads'];
const pins=folderNames.map((name,i)=>({kind:'folder',name,id:String(i),files:[{name:'Notes'},{name:'Draft'},{name:'Image'}]}));
const apps=[];
const data={visible:true,glance:true,offline:true,desktopIcons:false,widgets:[],apps,pins,media:'ready',stats:{cards:[],ready:true},
  planner:{tasks:[],city:{name:'Casablanca'},forecast:{code:0,night:false,temp:18,days:[{high:21,low:12}]}}};
ipcMain.handle('studio',(_event,name)=>name==='init'?data:true);
async function getIcons(){
  const p=process.env.ProgramFiles,x=process.env['ProgramFiles(x86)'],win=process.env.SystemRoot;
  const paths=[
    p+'/Microsoft VS Code/Code.exe',x+'/Microsoft/Edge/Application/msedge.exe',
    win+'/explorer.exe',p+'/Google/Chrome/Application/chrome.exe',
    p+'/Git/git-bash.exe',p+'/PowerShell/7/pwsh.exe',
    p+'/Mozilla Firefox/firefox.exe',p+'/Microsoft Visual Studio/2022/Enterprise/Common7/IDE/devenv.exe',
    p+'/7-Zip/7zFM.exe',win+'/System32/notepad.exe',win+'/System32/mspaint.exe',win+'/System32/taskmgr.exe'
  ];
  for(const exe of paths){
    if(!fs.existsSync(exe))continue;
    const im=await app.getFileIcon(path.normalize(exe),{size:'large'}).catch(()=>null);
    if(!im||im.isEmpty())continue;
    apps.push({id:'app'+apps.length,name:path.basename(exe,'.exe'),icon:im.resize({width:64,height:64}).toDataURL()});
    if(apps.length===8)break;
  }
}
async function surface(role){
  const {width,height}=bounds[role];
  const w=new BrowserWindow({width,height,show:false,transparent:true,backgroundColor:'#00000000',frame:false,
    webPreferences:{preload:path.resolve(__dirname,'../preload.cjs'),nodeIntegration:false,contextIsolation:true,
      sandbox:true,backgroundThrottling:false,offscreen:true}});
  // The Windows runner has a small virtual display. Use the work area
  // specified above even if the host clamps the outer BrowserWindow.
  const renderer=w.webContents.debugger;
  renderer.attach('1.3');
  await renderer.sendCommand('Emulation.setDeviceMetricsOverride',{
    width,height,screenWidth:work.width,screenHeight:work.height,
    deviceScaleFactor:1.25,mobile:false
  });
  await renderer.sendCommand('Emulation.setDefaultBackgroundColorOverride',{color:{r:0,g:0,b:0,a:0}});
  await w.loadFile(path.resolve(__dirname,'../ui/index.html'),{query:{role}});
  for(let i=0;i<50;i++){
    if(await w.webContents.executeJavaScript("!!document.querySelector('"+({panel:'#island.closed',shelf:'.dockTime',glance:'#deskTime'}[role])+"')"))return w;
    await delay(100);
  }
  throw Error('Timed out loading '+role);
}
async function capture(w,name) {
  await w.webContents.executeJavaScript('document.fonts.ready.then(()=>true)');
  const {width,height}=bounds[name==='editing'?'glance':name];
  const {data}=await w.webContents.debugger.sendCommand('Page.captureScreenshot',{
    format:'png',fromSurface:true,captureBeyondViewport:true,
    clip:{x:0,y:0,width,height,scale:1}
  });
  const png=Buffer.from(data,'base64');
  console.log(name,png.length,png.readUInt32BE(16),png.readUInt32BE(20));
  fs.writeFileSync(path.join(output,name+'.png'),png);
}
app.whenReady().then(async()=>{
  await getIcons();
  const [glance,shelf,panel]=await Promise.all(['glance','shelf','panel'].map(surface));
  const cpu=[6,13,21,16,18,20,32,40,27,19,18,25,14,10,12];
  const ram=[65,65,66,69,70,68,68,67,66,66,65,66,66,67,67];
  const gpu=[8,10,15,15,9,13,11,10,24,18,14,9,12,18,16];
  const mb=[2,3,13,6,2,1,7,4,5,9,3,2,3,17,12.4];
  cpu.forEach((n,i)=>glance.webContents.send('signal',{stats:{cpu:n,ram:ram[i],ready:true,cards:[{id:'example',load:gpu[i]}],
    network:{down:mb[i]*1e6,up:1800000},battery:{percent:87,minutes:384}}}));
  await delay(800);
  for(const [name,w] of Object.entries({glance,shelf,panel}))await capture(w,name);
  glance.webContents.send('signal',{editBoard:true});
  await delay(500);
  await capture(glance,'editing');
  fs.writeFileSync(path.join(output,'layout.json'),JSON.stringify({work,bounds}));
  app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
