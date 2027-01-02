'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const os=require('node:os'),fs=require('node:fs'),path=require('node:path');
const {PassThrough}=require('node:stream');
const {EventEmitter}=require('node:events');
const {WindowsBridge,syncVisibility,layout,mediaCommand}=require('../lib/windows.cjs');
const {collect,appInfo,checkedApp}=require('../lib/desktop.cjs');

function desktop(t){
  const root=fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(),'smooth-desktop-')));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const file=n=>path.join(root,n);
  fs.mkdirSync(file('Work'));
  for(const name of ['Photos.zip','.private.lnk','Notes.txt','Player.lnk','Browser.exe','Script.cmd','Store.url'])fs.writeFileSync(file(name),'');
  return {root,file};
}
test('desktop discovery respects opt-out, pins, exclusions and ignored file types',t=>{
  const {root,file}=desktop(t);
  const state={discover:true,apps:[],pins:[{id:'p1',kind:'folder',file:file('Work')}],excluded:[]};
  const all=collect(state,[root,root]);
  assert.deepEqual(all.map(x=>x.kind),['folder','app','zip','app']);
  assert.equal(all[0].id,'p1');assert.ok(all[1].auto);
  state.excluded=[file('photos.zip')];
  assert.equal(collect(state,[root]).length,3);
  state.discover=false;
  assert.deepEqual(collect(state,[root]).map(x=>x.id),['p1']);
  assert.equal(fs.readdirSync(root).length,8);
});
test('launch accepts only local apps and detects changed shortcut arguments',t=>{
  const {file}=desktop(t);
  const link=()=>({target:file('Browser.exe'),args:'--start'});
  const f=file('Player.lnk');
  const item={kind:'app',file:f,stamp:appInfo(f,link).stamp};
  assert.equal(checkedApp(item,link),f);
  assert.throws(()=>checkedApp(item,()=>({...link(),args:'--something-else'})));
  assert.throws(()=>checkedApp(null,link));
  assert.throws(()=>appInfo(f,()=>({target:file('Script.cmd')})));
  assert.throws(()=>appInfo(file('Notes.txt')));
  assert.throws(()=>appInfo('Browser.exe'));
  fs.writeFileSync(f,'changed');
  assert.throws(()=>checkedApp(item,link));
});
test('desktop windows stay hidden until ready, never activate and hide on app focus',()=>{
  let shown=false;
  const calls=[],win={isVisible:()=>shown,isMinimized:()=>false,isDestroyed:()=>false,
    showInactive(){shown=true;calls.push('showInactive')},hide(){shown=false;calls.push('hide')}};
  syncVisibility(win,false,true);
  syncVisibility(win,true,false);
  assert.deepEqual(calls,[]);
  for(const on of [true,true,false,false,true])syncVisibility(win,true,on);
  assert.deepEqual(calls,['showInactive','hide','showInactive']);
});
test('island clears first icon row and centers in primary work area at different scales',()=>{
  for(const [width,height] of [[1536,815],[1280,680],[1024,600],[1920,1040]]){
    const area={x:-100,y:12,width,height};
    const a=layout(area,true),b=layout(area,false);
    assert.equal(a.panel.y,area.y);assert.ok(layout(area,true,true).panel.y>=area.y+85);
    assert.equal(b.panel.y,area.y);
    for(const r of [a.panel,a.shelf,b.shelf,b.panel]){
      assert.ok(r.y+r.height<=area.y+height);
      assert.equal(r.x+r.width/2,area.x+width/2);
    }
    assert.deepEqual(a.glance,{...area,height:height-1});
  }
});
test('transport filters unrelated fields and rejects malformed commands',()=>{
  assert.deepEqual(mediaCommand({op:'toggle',index:8,extra:'never'}),{op:'toggle'});
  assert.deepEqual(mediaCommand({op:'seek',at:92.5}),{op:'seek',at:92.5});
  for(const a of [{op:'seek',at:-1},{op:'seek',at:NaN},{op:'source',index:1.1},{op:'run'},null])
    assert.throws(()=>mediaCommand(a));
});
test('one bridge multiplexes focus, cached art, playback and errors',t=>{
  const proc=Object.assign(new EventEmitter(),{stdin:new PassThrough(),stdout:new PassThrough(),stderr:new PassThrough(),exitCode:0});
  const events=[],host=new WindowsBridge(e=>events.push(e),b=>'image'+b.toString(),()=>proc);
  t.after(()=>host.close());
  const send=x=>proc.stdout.write(JSON.stringify(x)+'\n');
  assert.throws(()=>host.command({op:'next'}));
  send({desktop:true,icons:false});send({media:'ready'});
  send({track:{title:'Test',cover:'eA==',spotify:true}});
  send({track:{title:'Test',at:2}});send({desktop:false});
  assert.equal(events[2].track.art,'imagex');
  assert.equal(events[3].track.art,'imagex');
  assert.equal(events[4].desktop,false);
  host.command({op:'next'});assert.deepEqual(JSON.parse(proc.stdin.read().toString()),{op:'next'});
  send({track:null});send({track:{title:'Other'}});assert.equal(events.at(-1).track.art,'');
  proc.emit('exit',1);assert.equal(events.at(-1).failed,true);assert.equal(events.at(-1).desktop,false);
});
test('Windows PowerShell compiles the desktop monitor and reports a media state',
    {skip:process.platform!=='win32',timeout:25000},async t=>{
  const {promise,resolve,reject}=Promise.withResolvers();
  let desktop=false,media;
  const bridge=new WindowsBridge(m=>{
    if(m.failed)return reject(Error(bridge.diagnostic||'PowerShell exited'));
    if('desktop' in m)desktop=true;
    if(m.media)media=m.media;
    if(desktop&&media)resolve();
  },()=>null);
  t.after(()=>bridge.close());
  await promise;
  t.diagnostic('Windows media status = '+media);
  assert.ok(['ready','unavailable'].includes(media));
});
test('Windows session selection prefers Spotify, supports pause, switching and empty sessions',
    {skip:process.platform!=='win32'},()=>{
  const source=fs.readFileSync(path.join(__dirname,'../windows/Session.ps1'),'utf8');
  const fixture=fs.readFileSync(path.join(__dirname,'session-fixture.ps1'),'utf8');
  const functions=source.slice(source.indexOf('function Send-Event'),source.indexOf('$manager = $selection'));
  const output=require('node:child_process').execFileSync('powershell.exe',
    ['-NoProfile','-NonInteractive','-Command',"$ErrorActionPreference='Stop'\n"+functions+fixture],
    {windowsHide:true,timeout:12000,encoding:'utf8'});
  const rows=output.trim().split(/\r?\n/).map(x=>JSON.parse(x).track);
  assert.equal(rows[0].spotify,true);
  assert.equal(rows[0].at,17);
  assert.equal(rows[1].playing,false);
  assert.equal(rows[2].title,'Browser');
  assert.equal(rows[3].title,'Browser');
  assert.equal(rows[4],null);
});
