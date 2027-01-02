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
  await waitFor(()=>panel.isVisible()&&dock.isVisible()&&glance.isVisible(),'on desktop');
  await waitFor(()=>run(dock,`document.querySelector('[aria-label="My app"] img') && document.querySelector('.pin .tip')?.textContent==='test.txt'`),'app icon and folder preview');
  log('Found actual EXE icon and folder preview on the dock');
  assert.ok(await run(glance,"!!document.querySelector('#deskTime')"));
  await waitFor(()=>run(panel,"document.querySelector('#island').classList.contains('closed')"),'initial pill');
  await run(panel,"document.querySelector('#island').dispatchEvent(new MouseEvent('mouseenter'))");
  await waitFor(()=>run(panel,"document.querySelector('#island').offsetWidth>600"),'animated expansion');
  assert.ok(glance.isVisible(),'Opening the island must not dismiss the desktop widgets.');
  send({media:'ready',track:{title:'Fixture',artist:'Test player',playing:true,spotify:true,at:1,duration:200,seek:true,sources:1,index:0}});
  await run(panel,"document.querySelector('#nav [data-value=music]').click()");
  await waitFor(()=>run(panel,"document.querySelector('#view').innerText.includes('Spotify')"),'Spotify source');
  await run(panel,"document.querySelector('#view [data-value=toggle]').click()");
  await waitFor(()=>command==='toggle','pause command');
  await run(panel,"document.querySelector('#island').dispatchEvent(new MouseEvent('mouseleave'))");
  await waitFor(()=>run(panel,"document.querySelector('#island').offsetWidth===206"),'animated collapse');
  assert.ok(glance.isVisible());
  log('Hover, music selection, playback routing and exit animation passed');
  assert.ok(await run(glance,"!!document.querySelector('.toDo')&&!!document.querySelector('.weatherTile')"));
  await run(dock,"document.querySelector('.allApps').click()");
  await waitFor(()=>run(dock,"!!document.querySelector('#appSearch') && document.querySelector('#launcher').offsetHeight>200"),'glass launcher');
  await run(dock,`const query=document.querySelector('#appSearch');query.value='My app';query.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-act=table]').click()`);
  await waitFor(()=>run(dock,"document.querySelector('#appScroll tbody')?.innerText.includes('My app')"),'filtered app table');
  assert.equal(await run(dock,"document.querySelector('#appScroll table').scrollWidth <= document.querySelector('#appScroll').clientWidth+1"),true);
  await run(dock,"document.querySelector('.allApps').click()");
  await run(glance,"document.querySelector('[data-value=planner]').click()");
  await waitFor(()=>run(panel,"!!document.querySelector('#newTask')"),'calendar');
  await run(panel,`const task=document.querySelector('#newTask');task.value='Test task';task.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('[data-act=addTask]').click()`);
  await waitFor(()=>run(glance,"document.querySelector('.toDo')?.innerText.includes('Test task')"),'desktop task synchronization');
  await run(glance,"document.querySelector('.weatherTile').click()");
  await waitFor(()=>run(panel,"!!document.querySelector('#cityName')"),'city chooser');
  await run(panel,"document.querySelector('[data-act=collapse]').click()");
  log('Glass app search, table, calendar, to-do and weather entry passed');
  // Recover all windows on a positive pulse, even if Windows hid one
  // without reporting a focus transition. No mouse event is sent.
  glance.hide();panel.hide();dock.hide();
  send({desktop:true,icons:true,covered:true});
  await waitFor(()=>windows().every(w=>w.isVisible()&&!w.isAlwaysOnTop()),'desktop recovery without click');
  log('Repaired hidden desktop surfaces without waiting for a click');
  await run(glance,`document.querySelector('#card-clock').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))`);
  const editor=()=>run(glance,"document.querySelector('#glance').classList.contains('editing')");
  await waitFor(editor,'edit mode');
  const bounds=()=>run(glance,`(()=>{const r=document.querySelector('#card-clock');return [r.offsetLeft,r.offsetTop,r.offsetWidth,r.offsetHeight]})()`);
  const before=await bounds();
  // Pointer events exercise the same resize path as a drag. Synthetic input
  // has no system pointer to capture, so only the OS capture itself is skipped.
  await run(glance,`(()=>{
    const drag=(selector,dx,dy)=>{
      const target=document.querySelector('#card-clock '+selector);
      for(const [type,x,y] of [['pointerdown',0,0],['pointermove',dx,dy],['pointerup',dx,dy]])
        target.dispatchEvent(new PointerEvent(type,{pointerId:23,button:0,bubbles:true,clientX:x,clientY:y}));
    };
    drag('.moveCard',66,36);drag('.sizeCard',40,20);
    document.querySelector('#card-battery .hideCard').click();
    document.querySelector('[data-do=done]').click();
  })()`);
  await waitFor(async()=>!await editor(),'save layout');
  const edited=before.map((n,i)=>n+[66,36,40,20][i]);
  assert.deepEqual(await bounds(),edited);
  assert.ok(await run(glance,"document.querySelector('#card-battery').hidden"));
  assert.ok(await run(glance,"document.querySelector('#boardError').hidden"));
  const stored=JSON.parse(fs.readFileSync(path.join(temp,'island.json'),'utf8'));
  assert.equal(stored.board.clock.w,edited[2]);
  assert.ok(stored.board.battery.hidden);
  await run(glance,`(()=>{
    const notes=document.querySelector('#scratch');
    notes.value='Local note';notes.dispatchEvent(new Event('input',{bubbles:true}));
    document.querySelector('[data-do=timer]').click();
  })()`);
  send({desktop:false});
  assert.ok(windows().every(w=>!w.isVisible()));
  send({desktop:true,icons:false});
  await waitFor(()=>windows().every(w=>w.isVisible()),'widgets after leaving another app');
  assert.deepEqual(await bounds(),edited);
  await run(glance,"document.querySelector('#card-clock').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))");
  await waitFor(editor,'reopen layout');
  await run(glance,`document.querySelector('[data-do=reset]').click();document.querySelector('[data-do=cancel]').click()`);
  await waitFor(async()=>!await editor(),'cancel layout');
  assert.deepEqual(await bounds(),edited);
  await run(panel,"document.querySelector('#nav [data-value=settings]').click()");
  await waitFor(()=>run(panel,"!!document.querySelector('[data-act=editBoard]')"),'settings layout action');
  await run(panel,"document.querySelector('[data-act=editBoard]').click()");
  await waitFor(editor,'edit via settings');
  await run(glance,`document.querySelector('[data-do=reset]').click();document.querySelector('[data-do=done]').click()`);
  await waitFor(async()=>!await editor(),'reset layout');
  assert.ok(await run(glance,`document.querySelectorAll('.deskCard:not([hidden])').length===10&&document.querySelector('#scratch').value==='Local note'&&!!document.querySelector('[aria-label="Pause focus"]')`));
  assert.ok(await run(glance,"document.querySelector('#boardError').hidden"));
  const overflow=await run(glance,`Array.from(document.querySelectorAll('.wFace')).filter(n=>n.scrollWidth>n.clientWidth+2||n.scrollHeight>n.clientHeight+2).map(n=>n.id)`);
  assert.deepEqual(overflow,[],'No card should clip its content: '+overflow.join(','));
  log('Move, resize, hide, save, focus, notes, cancel and reset passed on the desktop');


  send({desktop:false});
  assert.ok(windows().every(w=>!w.isVisible()));
  send({desktop:true,icons:false});
  assert.ok(panel.isVisible()&&dock.isVisible());
  send({desktop:false,icons:false});
  log('All three windows respect foreground changes');
  app.quit();
}).catch(fail);
