'use strict';
// These are view/controller unit tests with a minimal DOM double. No browser is needed.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function ui(role='demo',offline=false){
  const elements=new Map();
  const box=key=>{
    if(!elements.has(key))elements.set(key,{
      dataset:{},style:{},innerHTML:'',textContent:'',hidden:key==='#boardError',children:[],
      classList:{toggle(){},add(){},remove(){},contains(){return false}},
      setAttribute(){},addEventListener(){},matches(){return false},
      getBoundingClientRect(){return {x:0,y:0,width:700,height:322}},
      insertAdjacentHTML(_p,s){this.innerHTML+=s},pause(){},volume:.5,
    });
    return elements.get(key);
  };
  const calls=[];
  const studio=role==='demo'?undefined:{
    listen(){},async invoke(name,data){
      calls.push([name,data]);
      if(name==='init')return {offline,visible:true,widgets:[],pins:[],project:null,stats:{cards:[],ram:40,cpu:10}};
      if(name==='models')return ['example'];
    }
  };
  const ctx=vm.createContext({
    window:{studio,addEventListener(){}},innerWidth:1536,innerHeight:864,location:{search:'?role='+role},URLSearchParams,console,
    document:{documentElement:box('html'),body:box('body'),querySelector:k=>box(k),
      querySelectorAll:()=>[],addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},
    ResizeObserver:class{observe(){}},requestAnimationFrame:fn=>fn(),setInterval(){},setTimeout(){},clearTimeout(){}
  });
  const run=code=>vm.runInContext(code,ctx);
  for(const file of ['format.js','extras.js','board-layout.js','board.js','app.js'])run(fs.readFileSync(path.join(__dirname,'..','ui',file),'utf8'));
  return {box,calls,run,html:()=>box('#view').innerHTML};
}
test('home and eight tab render functions produce markup and transitions',async()=>{
  const {run,html,box}=ui();
  assert.match(html(),/Violet hour/);assert.match(box('#shelf').innerHTML,/photos\.zip/);
  for(const [tab,label] of Object.entries({home:'orbit',gpu:'VRAM used',music:'Synced lyrics',dev:'GarageShare',ai:'Assistant',files:'Holiday',widgets:'Import JSON',settings:'Spring'})){
    run("go('"+tab+"')");assert.ok(html().includes(label),tab);
  }
  run("collapse()");assert.ok(run('closed'));run("expand()");assert.ok(!run('closed'));
  await run("onAction('theme','ice')");assert.equal(box('html').dataset.theme,'ice');
});
test('in-memory preview review blocks switching views, handles reject, approve and undo',async()=>{
  const {run,html}=ui();
  await run("onAction('demoEdit')");assert.match(html(),/Allow this edit/);
  run("go('music')");assert.match(html(),/Allow this edit/);
  await run("onAction('deny')");assert.equal(run('demoFile===sampleFile'),true);
  await run("onAction('demoEdit')");await run("onAction('allow')");assert.match(html(),/Sample updated/);
  assert.equal(run('demoFile===sampleFile'),false);await run("onAction('undo')");await run("onAction('allow')");
  assert.equal(run('demoFile===sampleFile'),true);
});
test('native panel starts without example music or fake projects and refreshes model selection',async()=>{
  const {run,html,calls}=ui('panel');await new Promise(setImmediate);
  assert.match(html(),/Your music/);assert.doesNotMatch(html(),/Violet hour/);
  run("go('dev')");assert.match(html(),/Choose a project/);
  run("go('ai')");await new Promise(setImmediate);
  assert.match(html(),/example/);assert.ok(calls.some(([name])=>name==='models'));
  run("signal({track:{title:'Track',artist:'Player',at:1,playing:true,duration:120}});go('music')");
  assert.match(html(),/Player/);
});
test('shelf renderer only shows pinning tools',async()=>{
  const {box,html,calls}=ui('shelf');await new Promise(setImmediate);
  assert.equal(html(),'');assert.match(box('#shelf').innerHTML,/Pin a folder/);
  assert.ok(!calls.some(([name])=>name==='models'));
});
test('file review highlights changed text and escapes HTML and directional overrides',()=>{
  const {run}=ui();
  const diff=run("differences('same\\nhello\\nsame','same\\n<script>\\u202E\\nsame')");
  assert.equal(diff.line,2);
  assert.ok(diff.before.includes('<mark>hello</mark>'));
  assert.ok(diff.after.includes('&lt;script&gt;[U+202E]'));
  assert.ok(!diff.after.includes('<script>'));
});

test('offline Assistant and developer shortcut skip model discovery',async()=>{
  const {run,html,calls}=ui('panel',true);
  await new Promise(setImmediate);
  run("go('ai')");
  assert.match(html(),/Open the included homepage/);
  assert.match(html(),/Offline · Replace/);
  await run("onAction('edit')");
  assert.match(html(),/Exact text to find/);
  assert.doesNotMatch(html(),/Ollama/);
  assert.ok(!calls.some(([name])=>name==='models'||name==='ask'));
});

test('offline music defaults to the Windows session and respects explicit local selection',async()=>{
  const {run,calls,html}=ui('panel',true);await new Promise(setImmediate);
  run("go('music');signal({media:'ready',track:{title:'My song',artist:'Artist',spotify:true,at:5,duration:20,playing:true,sources:2,index:0}})");
  assert.match(html(),/Spotify/);assert.match(html(),/My song/);
  assert.match(html(),/Next app/);
  await run("onAction('transport','toggle')");
  assert.equal(calls.find(([k])=>k==='media')[1].op,'toggle');
  run("setSource('local');signal({track:{title:'Background',spotify:true}})");
  assert.doesNotMatch(html(),/Background/);
  run("setSource('windows');signal({track:null})");
  assert.match(html(),/Start a track in Spotify/);
  assert.ok(!calls.some(([k])=>k==='models'));
});
test('pointer leave closes quickly, re-entry cancels it and no decision is submitted',async()=>{
  const {run,calls}=ui('panel',true);await new Promise(setImmediate);
  assert.ok(run('closed'));
  run("let callback,wait;setTimeout=(fn,ms)=>{callback=fn;wait=ms};clearTimeout=()=>callback=null");
  run("expand();hover=true;leaveIsland()");
  assert.equal(run('wait'),160);
  run('hover=true;callback()');assert.ok(!run('closed'));
  run("setReview({id:'pending',before:'a',after:'b'});leaveIsland();callback()");
  assert.ok(run('closed'));assert.equal(run('review.id'),'pending');
  await run("onAction('expand')");
  assert.ok(!run('closed'));assert.ok(!calls.some(([name])=>name==='decide'));
  run("signal({away:true})");assert.ok(run('closed'));assert.equal(run('review.id'),'pending');
});
test('dock pages apps, escapes labels and sends only the chosen identifier',async()=>{
  const {box,run,calls}=ui('shelf');await new Promise(setImmediate);
  run("signal({pins:[],apps:Array.from({length:9},(_,i)=>({id:'id'+i,name:'App<'+i+'>'}))})");
  const dock=()=>box('#shelf').innerHTML;
  assert.match(dock(),/App&lt;0&gt;/);assert.doesNotMatch(dock(),/id8/);
  await run("onAction('appPage')");
  assert.match(dock(),/id8/);assert.doesNotMatch(dock(),/id0/);
  await run("onAction('launch','id8')");assert.deepEqual(calls.at(-1),['launch','id8']);
});
test('desktop glance shows the Windows player and measured values',async()=>{
  const {box,run}=ui('glance',true);await new Promise(setImmediate);
  run("signal({track:{title:'Track',artist:'Music app',playing:true}})");
  const html=box('#glance').innerHTML+box('#face-music').innerHTML;
  assert.match(html,/Music app/);assert.match(html,/Pause/);assert.match(html,/40%/);
});

test('Spotify lyric lookup requires opt-in and ignores a reply for the previous song',async()=>{
  const {run,calls}=ui('panel',true);await new Promise(setImmediate);
  run("signal({track:{title:'First',artist:'Test',spotify:true,duration:30,at:1}});go('music')");
  assert.equal(calls.some(([k])=>k==='lyrics'),false);
  run("const pending=[];const oldInvoke=window.studio.invoke;window.studio.invoke=(k,d)=>k==='lyrics'?new Promise(resolve=>pending.push(resolve)):oldInvoke(k,d);autoLyrics=true;draw()");
  run("signal({track:{title:'Second',artist:'Test',spotify:true,duration:20,at:1}})");
  run("pending[1]({sync:'[00:00]New line'});pending[0]({sync:'[00:00]Old line'})");
  await new Promise(setImmediate);
  assert.equal(run('lrc[0].text'),'New line');
  assert.equal(run('lyricName'),'LRCLIB · Synced');
});
test('day, tasks and city labels are escaped and separate from the current month',async()=>{
  const {run,html}=ui('panel');await new Promise(setImmediate);
  run("go('planner');chosen='2028-02-29';tasks=[{text:'<b>Tomorrow</b>',day:chosen,id:'test'}];draw()");
  assert.match(html(),/February 2028/);assert.match(html(),/&lt;b&gt;Tomorrow/);
  await run("onAction('month','1')");
  assert.doesNotMatch(html(),/Tomorrow/);
  run("city={name:'<img>'};go('weather')");
  assert.match(html(),/&lt;img&gt;/);
});


test('the widget window leaves and returns without issuing island commands',async()=>{
  const {run,calls}=ui('glance',true);await new Promise(setImmediate);
  calls.length=0;
  run('signal({away:true});signal({returned:true})');
  assert.ok(calls.length>0);
  assert.ok(calls.every(([name])=>name==='shape'));
  assert.equal(calls.at(-1)[1].length,10);
});
test('a sample refresh never replaces the active quick note or task input',async()=>{
  const {box,run}=ui('glance',true);await new Promise(setImmediate);
  box('#scratch').value='Draft note';
  box('#quickTask').value='Draft task';
  const root=box('#glance').innerHTML;
  run('signal({stats:{cpu:7,ram:41,ready:true,cards:[],network:{down:1520000,up:400},battery:{percent:69,minutes:142}}})');
  assert.equal(box('#glance').innerHTML,root);
  assert.equal(box('#scratch').value,'Draft note');
  assert.equal(box('#quickTask').value,'Draft task');
  assert.match(box('#face-network').innerHTML,/1.5 MB\/s/);
  assert.match(box('#face-battery').innerHTML,/69%/);
  assert.match(box('#face-battery').innerHTML,/2h 22m/);
});
