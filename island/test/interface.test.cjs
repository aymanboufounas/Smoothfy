'use strict';
// These are view/controller unit tests with a minimal DOM double. No browser is needed.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function ui(role='demo',offline=false){
  const elements=new Map();
  const box=key=>{
    if(!elements.has(key))elements.set(key,{
      dataset:{},style:{},innerHTML:'',textContent:'',hidden:false,children:[],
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
    window:{studio,addEventListener(){}},location:{search:'?role='+role},URLSearchParams,console,
    document:{documentElement:box('html'),body:box('body'),querySelector:k=>box(k),
      querySelectorAll:()=>[],addEventListener(){}},localStorage:{getItem(){return null},setItem(){}},
    ResizeObserver:class{observe(){}},requestAnimationFrame:fn=>fn(),setInterval(){},setTimeout(){},clearTimeout(){}
  });
  const run=code=>vm.runInContext(code,ctx);
  for(const file of ['format.js','app.js'])run(fs.readFileSync(path.join(__dirname,'..','ui',file),'utf8'));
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
