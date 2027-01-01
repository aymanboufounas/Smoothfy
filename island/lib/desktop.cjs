'use strict';
const path=require('node:path'),fs=require('node:fs');
const {randomUUID}=require('node:crypto');
const {steamInfo}=require('./catalog.cjs');
const {directPath}=require('./paths.cjs');
const key=file=>file.toLowerCase();
function kindOf(entry){
  if(entry.isSymbolicLink()||entry.name.startsWith('.'))return;
  if(entry.isDirectory())return 'folder';
  if(!entry.isFile())return;
  if(/\.zip$/i.test(entry.name))return 'zip';
  if(/\.(exe|lnk)$/i.test(entry.name))return 'app';
}
function discover(roots){
  const items=[];
  for(const root of roots){
    if(!root||root.startsWith('\\\\'))continue;
    try{
      const base=fs.realpathSync.native(root);
      const entries=fs.readdirSync(base,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name));
      for(const entry of entries.slice(0,300)){
        const kind=kindOf(entry);
        if(!kind&&entry.isFile()&&!entry.name.startsWith('.')&&/\.url$/i.test(entry.name)){
          const file=path.join(base,entry.name);
          try{if(steamInfo(file))items.push({file,kind:'app'})}catch{}
        }
        if(kind)items.push({file:path.join(base,entry.name),kind});
      }
    }catch{} // Public Desktop can be absent.
  }
  return items;
}
function collect(state,roots,defaults=[]){
  const seen=new Set(state.excluded.map(key));
  const result=[];
  for(const item of [...state.apps,...state.pins,...(state.discover?[...defaults,...discover(roots)]:[])]){
    const k=key(item.file);
    if(seen.has(k))continue;
    seen.add(k);
    result.push({...item,id:item.id||randomUUID(),auto:!item.id});
  }
  return result;
}
function localFile(file){
  if(!path.isAbsolute(file)||file.startsWith('\\\\')||fs.lstatSync(file).isSymbolicLink())throw Error('Use a local path.');
  const name=directPath(file);
  if(name.startsWith('\\\\')||!fs.statSync(name).isFile())throw Error('Select a local app.');
  return name;
}
function appInfo(file,readShortcut){
  file=localFile(file);
  const link=/\.lnk$/i.test(file)?readShortcut(file):null;
  const target=localFile(link?link.target:file);
  if(!/\.exe$/i.test(target))throw Error('Choose an EXE or a shortcut to a local app.');
  const stat=fs.statSync(file);
  return {target,name:path.parse(file).name,key:JSON.stringify([key(target),link?.args||'']),stamp:JSON.stringify([target,stat.mtimeMs,stat.size,link?.args,link?.cwd])};
}
function checkedApp(item,readShortcut){
  if(item?.kind!=='app'||!item.stamp||appInfo(item.file,readShortcut).stamp!==item.stamp)
    throw Error('The shortcut changed. Refresh your desktop first.');
  return item.file;
}
module.exports={collect,appInfo,checkedApp};
