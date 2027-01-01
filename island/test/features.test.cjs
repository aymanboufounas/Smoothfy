'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),zlib=require('node:zlib'),os=require('node:os'),path=require('node:path');
const {archive,describe}=require('../lib/shelf.cjs');
const {parseCards,combine,percent}=require('../lib/sensors.cjs');
const {load,validate}=require('../lib/plugins.cjs');
const fmt=require('../ui/format.js');
function zip(name,data,flags=0,inflate=true){
  const entry=Buffer.from(name);
  const compressed=inflate?zlib.deflateRawSync(data):data;
  const header=Buffer.alloc(30),central=Buffer.alloc(46),end=Buffer.alloc(22);
  header.writeUInt32LE(0x04034b50);header.writeUInt16LE(entry.length,26);
  central.writeUInt32LE(0x02014b50);central.writeUInt16LE(entry.length,28);
  central.writeUInt16LE(flags,8);central.writeUInt16LE(inflate?8:0,10);
  central.writeUInt32LE(zlib.crc32(data),16);central.writeUInt32LE(compressed.length,20);central.writeUInt32LE(data.length,24);
  central.copy(header,6,8,26);
  end.writeUInt32LE(0x06054b50);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10);
  end.writeUInt32LE(central.length+entry.length,12);end.writeUInt32LE(header.length+entry.length+compressed.length,16);
  return Buffer.concat([header,entry,compressed,central,entry,end]);
}
function temp(t){
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'smooth-pin-'));
  t.after(()=>fs.rmSync(root,{force:true,recursive:true}));return root;
}
test('stored and deflated ZIPs expose thumbnail bytes without extracting',t=>{
  const root=temp(t);const file=path.join(root,'photos.zip');
  for(const deflate of [true,false]){
    fs.writeFileSync(file,zip('folder/test.jpg',Buffer.from('thumb'),0,deflate));
    const a=archive(file,b=>b.toString());assert.equal(a.files[0].thumb,'thumb');
    assert.deepEqual(fs.readdirSync(root),['photos.zip']);
  }
});
test('encrypted, malformed and oversized entries do not reach the thumbnail decoder',t=>{
  const file=path.join(temp(t),'test.zip');let calls=0;
  for(const b of [zip('../outside.png',Buffer.from('hello')),zip('huge.png',Buffer.alloc(2097153)),zip('lock.png',Buffer.from('text'),1)]){
    fs.writeFileSync(file,b);archive(file,()=>calls++);
  }
  assert.equal(calls,0);fs.writeFileSync(file,'bad');assert.throws(()=>archive(file,()=>''),/ZIP/);
});
test('folder previews hide dotfiles and cap the list',t=>{
  const file=temp(t);
  for(let n=0;n<15;n++)fs.writeFileSync(path.join(file,n+'.txt'),'');
  fs.writeFileSync(path.join(file,'.private'),'');
  const d=describe({kind:'folder',file},()=>null);assert.equal(d.count,15);assert.equal(d.files.length,12);
});
test('telemetry parser combines devices while preserving missing values',()=>{
  const nv=parseCards('RTX Test, 57, 63, 4000, 8192, 68.7, [N/A]\nRTX B, 6, 40, 500, 4096, 29, 35');
  const g=combine([{name:'RTX Test',id:'d1',temp:null,load:55}],nv);
  assert.equal(g.length,2);assert.equal(g[0].fan,null);assert.equal(g[0].temp,63);assert.equal(g[0].power,68.7);
  assert.equal(g[0].load,55);assert.equal(g[1].total,4096);
  assert.equal(percent({idle:200,sum:500},{idle:150,sum:300}),75);
  assert.equal(fmt.unit('temp',null),'—');
});
test('widget manifests are data only and use a finite metric list',()=>{
  const list=load(path.resolve(__dirname,'..','plugins'));assert.equal(list.length,3);
  assert.throws(()=>validate({...list[0],script:'ignored'}));assert.throws(()=>validate({...list[0],kind:'exec'}));
  assert.throws(()=>validate({...list[0],value:'bad/zone'}));assert.throws(()=>validate({...list[1],value:'other'}));
  assert.equal(fmt.widget(list[1],{gpu:10}),'10%');
});
test('multiple timestamps, offset, seek, escape and plain text formatting',()=>{
  const l=fmt.lrc('[offset:100]\n[00:02][00:05.50]Second\n[00:01.000]First');
  assert.deepEqual(l.map(r=>r.at),[.9,1.9,5.4]);assert.equal(fmt.active(l,.1),-1);
  assert.equal(fmt.active(l,3),1);assert.equal(fmt.active(l,7),2);
  assert.equal(fmt.time(62),'1:02');assert.equal(fmt.esc('<img>'),'&lt;img&gt;');
});
