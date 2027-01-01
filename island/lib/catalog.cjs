'use strict';
const path=require('node:path'),fs=require('node:fs');
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const {category,orderApps}=require('./organizer.cjs');
const pkg=/^[a-z0-9.-]+_[a-z0-9]+![a-z0-9._-]+$/i;
const shellFile=id=>'shell:AppsFolder\\'+id;
const packagePath=f=>typeof f==='string'&&f.startsWith(shellFile(''))&&pkg.test(f.slice(shellFile('').length));
async function installedApps(){
  if(process.platform!=='win32')return [];
  const host=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
  const cwd=path.resolve(__dirname,'../windows');
  const script=fs.readFileSync(path.join(cwd,'Installed.ps1'),'utf8');
  const {stdout}=await promisify(execFile)(host,['-NoProfile','-NonInteractive','-Command',script],{cwd,timeout:25000,maxBuffer:4500000,windowsHide:true});
  const rows=JSON.parse(stdout.replace(/^\uFEFF/,''));
  return rows.filter(x=>pkg.test(x.id)&&typeof x.name==='string').map(x=>({
    file:shellFile(x.id),name:x.name.slice(0,120),kind:'app',menu:true,
    logo:x.icon&&x.icon.length<88000?'data:image/png;base64,'+x.icon:''
  }));
}
function menuItems(roots){
  const items=[];
  function walk(dir,level){
    if(!dir||level>4||items.length>=300||dir.startsWith('\\\\'))return;
    try{
      for(const ent of fs.readdirSync(dir,{withFileTypes:true})){
        if(ent.isSymbolicLink()||ent.name.startsWith('.'))continue;
        const file=path.join(dir,ent.name);
        if(ent.isDirectory())walk(file,level+1);
        else if(ent.isFile()&&/\.lnk$/i.test(file)&&!/^(uninstall|remove|repair|setup|update)\b/i.test(ent.name))items.push({file,kind:'app',menu:true});
        if(items.length>=300)break;
      }
    }catch{}
  }
  for(const root of roots)walk(root,0);
  return items;
}
function steamInfo(file){
  if(!/\.url$/i.test(file)||!path.isAbsolute(file)||fs.lstatSync(file).size>16384||fs.lstatSync(file).isSymbolicLink())return;
  const text=fs.readFileSync(file,'utf8');
  const id=text.match(/^URL=steam:\/\/rungameid\/([0-9]{1,14})\s*$/im)?.[1];
  if(!id)return;
  const target=text.match(/^IconFile=([a-z]:\\[^"\r\n]+\.ico)\s*$/im)?.[1];
  return {name:path.parse(file).name,uri:'steam://rungameid/'+id,target,key:'steam:'+id};
}
function classified(apps,overrides){
  return orderApps(apps.map(a=>({...a,category:overrides[a.id]||category(a.name)})));
}
module.exports={installedApps,packagePath,menuItems,steamInfo,classified};
