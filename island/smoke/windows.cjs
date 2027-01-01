// Run under Electron with a temporary desktop. The companion and renderer are
// real, while focus and player events are controlled, never sent to a live app.
'use strict';
const {app,BrowserWindow,dialog,shell}=require('electron');
const assert=require('node:assert/strict'),os=require('node:os'),path=require('node:path'),fs=require('node:fs');
const {setTimeout:delay}=require('node:timers/promises');
const temp=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'smooth-island-')));
const desktop=path.join(temp,'Desktop');
fs.mkdirSync(desktop);fs.mkdirSync(path.join(desktop,'Work'));
fs.writeFileSync(path.join(desktop,'Work','test.txt'),'Preview this file');
app.setPath('userData',temp);
app.setPath('desktop',desktop);
process.env.PUBLIC=temp;
process.env.SMOOTHFY_OFFLINE='1';
app.disableHardwareAcceleration();
const log=s=>process.stdout.write('Electron smoke: '+s+'\n');
function fail(e){log(e.stack||String(e));app.exit(1)}
process.on('uncaughtException',fail);
process.on('unhandledRejection',fail);
dialog.showErrorBox=(title,message)=>fail(Error(title+' '+message));
let send,command;
require('../lib/windows.cjs').WindowsBridge=class{
  constructor(push){send=push}
  command(a){command=a.op}
  close(){}
};
app.whenReady().then(()=>{
  assert.ok(shell.writeShortcutLink(path.join(desktop,'My app.lnk'),{target:process.execPath}));
});
require('../main.cjs');
const windows=()=>BrowserWindow.getAllWindows();
const run=(win,code)=>win.webContents.executeJavaScript(code);
async function waitFor(fn,what){
  for(let i=0;i<90;i++){if(await fn())return;await delay(100)}
  throw Error('Timeout waiting for '+what);
}
app.whenReady().then(async()=>{
  await waitFor(()=>send&&windows().length===3&&windows().every(w=>!w.webContents.isLoading()&&w.webContents.getURL().includes('?role=')),'three local windows');
  const byRole=name=>windows().find(w=>w.webContents.getURL().endsWith('role='+name));
  const panel=byRole('panel'),dock=byRole('shelf'),glance=byRole('glance');
  assert.ok(windows().every(w=>!w.isAlwaysOnTop()&&!w.isVisible()));
  send({desktop:true,icons:true});
  await waitFor(()=>panel.isVisible()&&dock.isVisible(),'on desktop');
  await waitFor(()=>run(dock,`document.querySelector('[aria-label="My app"] img') && document.querySelector('.pin .tip')?.textContent==='test.txt'`),'app icon and folder preview');
  log('Found actual EXE icon and folder preview on the dock');
  assert.ok(await run(glance,"!!document.querySelector('#deskTime')"));
  await waitFor(()=>run(panel,"document.querySelector('#island').classList.contains('closed')"),'initial pill');
  await run(panel,"document.querySelector('#island').dispatchEvent(new MouseEvent('mouseenter'))");
  await waitFor(()=>run(panel,"document.querySelector('#island').offsetWidth>600"),'animated expansion');
  send({media:'ready',track:{title:'Fixture',artist:'Test player',playing:true,spotify:true,at:1,duration:200,seek:true,sources:1,index:0}});
  await run(panel,"document.querySelector('#nav [data-value=music]').click()");
  await waitFor(()=>run(panel,"document.querySelector('#view').innerText.includes('Spotify')"),'Spotify source');
  await run(panel,"document.querySelector('#view [data-value=toggle]').click()");
  await waitFor(()=>command==='toggle','pause command');
  await run(panel,"document.querySelector('#island').dispatchEvent(new MouseEvent('mouseleave'))");
  await waitFor(()=>run(panel,"document.querySelector('#island').offsetWidth===206"),'animated collapse');
  log('Hover, music selection, playback routing and exit animation passed');
  send({desktop:false});
  assert.ok(windows().every(w=>!w.isVisible()));
  send({desktop:true,icons:false});
  assert.ok(panel.isVisible()&&dock.isVisible());
  send({desktop:false,icons:false});
  log('All three windows respect foreground changes');
  app.quit();
}).catch(fail);
