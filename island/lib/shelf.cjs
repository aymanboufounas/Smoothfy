'use strict';
// Bounded, read-only ZIP index. No entry name becomes a path. Only a few small
// raster thumbnails are decompressed, in memory, with output and CRC checks.
const fs=require('node:fs');
const path=require('node:path');
const {directPath}=require('./paths.cjs');
const zlib=require('node:zlib');
const allowed=/\.(?:png|jpe?g|webp)$/i;
const max=2*1024*1024;
function slice(fd,start,len,size) {
  if(start<0 || len<0 || len>4*1024*1024 || start+len>size)throw Error('Invalid ZIP offsets.');
  const b=Buffer.alloc(len);
  if(fs.readSync(fd,b,0,len,start)!==len)throw Error('Incomplete ZIP.');
  return b;
}
function archive(file,thumbnail) {
  const fd=fs.openSync(file,'r');
  try{
    const {size}=fs.fstatSync(fd);
    const get=(p,n)=>slice(fd,p,n,size);
    const end=get(Math.max(0,size-65557),Math.min(size,65557));
    const at=end.lastIndexOf(Buffer.from('504b0506','hex'));
    if(at<0 || at+22>end.length || end.readUInt16LE(at+4)!==0 || end.readUInt16LE(at+6)!==0)throw Error('Not a supported single-volume ZIP.');
    const count=end.readUInt16LE(at+10), start=end.readUInt32LE(at+16),length=end.readUInt32LE(at+12);
    if(count===65535 || length>4194304) throw Error('Very large archives and ZIP64 are unsupported.');
    const entries=get(start,length);
    const files=[];let offset=0,attempts=0;
    for(let i=0;i<count && files.length<12;i++){
      const p=offset;
      if(p+46>entries.length||entries.readUInt32LE(p)!==0x02014b50)throw Error('Damaged ZIP directory.');
      const n=k=>entries.readUInt16LE(p+k),d=k=>entries.readUInt32LE(p+k);
      offset+=46+n(28)+n(30)+n(32);
      if(offset>entries.length)throw Error('Incomplete ZIP entry.');
      const name=entries.subarray(p+46,p+46+n(28)).toString('utf8').replaceAll('\\','/');
      if(!name || name.endsWith('/') || name.split('/').some(s=>s.startsWith('.')||!s) || /[:\x00-\x1f\u202a-\u202e]/.test(name))continue;
      let thumb='';
      if(allowed.test(name) && attempts++<4 && !(n(8)&1) && [0,8].includes(n(10)) && d(24)<=max && d(20)<=max){
        try {
          const local=get(d(42),30);
          if(local.readUInt32LE(0)===0x04034b50){
            const raw=get(d(42)+30+local.readUInt16LE(26)+local.readUInt16LE(28),d(20));
            const data=n(10)===8?zlib.inflateRawSync(raw,{maxOutputLength:max}):raw;
            if(data.length===d(24) && zlib.crc32(data)===d(16))thumb=thumbnail(data);
          }
        }catch{}
      }
      files.push({name:name.slice(0,160),thumb});
    }
    return {count,files};
  }finally{fs.closeSync(fd)}
}
function describe(item,thumbnail) {
  const {id,kind}=item;
  const name=path.basename(item.file)||item.file;
  try{
    const file=directPath(item.file);
    const st=fs.lstatSync(file);
    if(st.isSymbolicLink() || fs.realpathSync.native(file)!==file)throw Error('Indirect path.');
    if(kind==='zip' && st.isFile() && /\.zip$/i.test(file))return {id,kind,name,...archive(file,thumbnail)};
    if(kind!=='folder' || !st.isDirectory())throw Error('Re-pin this item.');
    let files=[],count=0,attempts=0;
    const dir=fs.opendirSync(file);
    try{
      let ent;
      while((ent=dir.readSync()) && count<5000){
        if(ent.isSymbolicLink()||ent.name.startsWith('.'))continue;
        count++;
        if(files.length>=12)continue;
        let thumb='';
        if(ent.isFile() && allowed.test(ent.name) && attempts++<4){
          const child=path.join(file,ent.name);
          try{
            const f=fs.lstatSync(child);
            if(f.isFile()&&f.size<=max)thumb=thumbnail(fs.readFileSync(child));
          }catch{}
        }
        files.push({name:ent.name,thumb});
      }
    }finally{dir.closeSync()}
    return {id,name,kind,count,files};
  }catch(e){return {id,name,kind,files:[],count:0,error:e.code?'Item unavailable':e.message}}
}
module.exports={archive,describe};
