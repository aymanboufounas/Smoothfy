'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {Workspace}=require('../lib/workspace.cjs');
const {ask,models}=require('../lib/model.cjs');
function sample(t,source='<h1>Blue</h1>'){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'smooth-ai-test-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const file=path.join(root,'homepage.html'), s=new Workspace();
  fs.writeFileSync(file,source);s.open(root);s.choose(file);
  return {s,root,file,text:()=>fs.readFileSync(file,'utf8')};
}
test('staging and denying leave bytes and directory untouched',t=>{
  const {s,root,text}=sample(t);const a=s.replace('Blue','Mint');
  assert.deepEqual(fs.readdirSync(root),['homepage.html']);
  assert.equal(text(),'<h1>Blue</h1>');assert.equal(s.decide(a.id,false).written,false);
  assert.equal(text(),'<h1>Blue</h1>');assert.throws(()=>s.decide(a.id,true));
});
test('only an explicit boolean true writes',t=>{
  const {s,text}=sample(t);const a=s.replace('Blue','Mint');
  assert.equal(s.decide(a.id,'true').written,false);assert.equal(text(),'<h1>Blue</h1>');
});
test('approval is single-use and bound to one proposal with independent undo approval',t=>{
  const {s,text,root}=sample(t);const a=s.replace('Blue','Green');
  assert.throws(()=>s.decide('wrong id',true));a.after='Not what was reviewed';
  s.decide(a.id,true);assert.equal(text(),'<h1>Green</h1>');assert.throws(()=>s.decide(a.id,true));
  const b=s.revert();assert.equal(text(),'<h1>Green</h1>');s.decide(b.id,false);
  s.decide(s.revert().id,true);assert.equal(text(),'<h1>Blue</h1>');
  assert.deepEqual(fs.readdirSync(root),['homepage.html']);assert.throws(()=>s.revert());
});
test('different text on disk invalidates a review',t=>{
  const {s,text,file}=sample(t);const a=s.replace('Blue','Red');
  fs.writeFileSync(file,'Edited by someone else');
  assert.throws(()=>s.decide(a.id,true),/changed/);assert.equal(text(),'Edited by someone else');
});
test('approval expires',t=>{
  const {s,text}=sample(t);const a=s.replace('Blue','Red');
  const before=Date.now();t.mock.method(Date,'now',()=>before+600001);
  assert.throws(()=>s.decide(a.id,true),/expired/);assert.equal(text(),'<h1>Blue</h1>');
});
test('switching project or attachment drops pending work',t=>{
  const a=sample(t),b=sample(t);const old=a.s.attach();
  const r=a.s.replace('Blue','B');a.s.open(b.root);
  assert.throws(()=>a.s.decide(r.id,true));assert.throws(()=>a.s.propose(old,'bad',''));assert.equal(a.text(),b.text());
});
test('hidden files, hard links and out-of-folder paths are rejected',t=>{
  const a=sample(t),b=sample(t);
  assert.throws(()=>a.s.choose(b.file));
  fs.writeFileSync(path.join(a.root,'.secret.txt'),'no');assert.throws(()=>a.s.choose(path.join(a.root,'.secret.txt')));
  fs.linkSync(a.file,path.join(a.root,'copy.html'));assert.throws(()=>a.s.attach());
});
test('linked directories cannot redirect an approved write',t=>{
  const a=sample(t),b=sample(t);
  const sub=path.join(a.root,'sub');
  fs.symlinkSync(b.root,sub,process.platform==='win32'?'junction':'dir');
  assert.throws(()=>a.s.choose(path.join(sub,'homepage.html')));
});
test('input and output limits reject non-UTF8, binary and oversized content',t=>{
  const {s,file}=sample(t);
  for(const buf of [Buffer.from([255]),Buffer.from([65,0]),Buffer.alloc(49153,45)]){
    fs.writeFileSync(file,buf);assert.throws(()=>s.choose(file));
  }
  fs.writeFileSync(file,'usable');s.choose(file);
  for(const str of ['','\0','x'.repeat(49153)])assert.throws(()=>s.propose(s.attach(),str,'bad'));
});
test('BOM, Windows newlines and literal dollar signs survive edits',t=>{
  const {s,text}=sample(t,'\uFEFFx\r\ny\r\n');const p=s.propose(s.attach(),'x\nz\n','test');
  assert.equal(p.after,'\uFEFFx\r\nz\r\n');s.decide(p.id,true);
  s.decide(s.replace('z','$&').id,true);assert.equal(text(),'\uFEFFx\r\n$&\r\n');
});
test('mocked Ollama: no file content in chat, no model-controlled paths and no write on reply',async t=>{
  const {s,text}=sample(t);const calls=[];
  async function server(route,data){
    if(route==='tags')return {models:[{name:'local'},{name:'big:cloud'},{name:'remote',remote_host:'any'}]};
    calls.push(data);
    return {message:{content:data.format?JSON.stringify({content:'Hello',summary:'smaller file',file:'../../out'}):'Hi'}};
  }
  assert.deepEqual(await models(server),['local']);
  const request={prompt:'test',model:'local',mode:'chat'};
  assert.deepEqual(await ask(s,request,server),{answer:'Hi'});assert.ok(!JSON.stringify(calls[0]).includes('Blue'));
  const {review}=await ask(s,{...request,mode:'edit'},server);
  assert.ok(JSON.stringify(calls[1]).includes('Blue'));assert.equal(text(),'<h1>Blue</h1>');
  assert.equal(path.basename(review.path),'homepage.html');s.decide(review.id,true);assert.equal(text(),'Hello');
});
test('invalid model output never becomes a write',async t=>{
  const {s,text}=sample(t);
  const server=async route=>route==='tags'?{models:[{name:'local'}]}:{message:{content:'invalid json'}};
  await assert.rejects(ask(s,{model:'local',prompt:'change',mode:'edit'},server),/structured/);
  assert.equal(text(),'<h1>Blue</h1>');
});
