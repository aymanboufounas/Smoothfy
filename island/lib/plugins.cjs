'use strict';
const path=require('node:path'),fs=require('node:fs');
const modes=['clock','metric','countdown','text'];
const fields=['cpu','ram','gpu','temp','vram','power','fan'];
const rules=['schema','id','name','kind','value','accent'];
function validate(o){
  if(!o || Object.keys(o).some(k=>!rules.includes(k)) || o.schema!==1 ||
    typeof o.id!=='string'||!/^[a-z][a-z0-9-]{1,30}$/.test(o.id)||
    typeof o.name!=='string'||!o.name.trim()||o.name.length>30||
    !modes.includes(o.kind)||typeof o.value!=='string'||o.value.length>100||
    typeof o.accent!=='string'||!/^#[0-9a-f]{6}$/i.test(o.accent))throw Error('Invalid widget manifest.');
  if(o.kind==='metric'&&!fields.includes(o.value))throw Error('Unknown metric.');
  if(o.kind==='clock')new Intl.DateTimeFormat('en',{timeZone:o.value}).format();
  if(o.kind==='countdown'&& !Number.isFinite(Date.parse(o.value)))throw Error('Invalid countdown time.');
  return {schema:1,id:o.id,name:o.name,kind:o.kind,value:o.value,accent:o.accent};
}
function read(file) {
  const st=fs.lstatSync(file);
  if(!st.isFile()||st.size>8192||path.extname(file).toLowerCase()!=='.json')throw Error('Choose a JSON manifest up to 8 KiB.');
  return validate(JSON.parse(fs.readFileSync(file,'utf8')));
}
function load(dir){
  const out=[];
  for(const name of fs.readdirSync(dir).filter(n=>n.endsWith('.json')).sort().slice(0,24)){
    try { const w=read(path.join(dir,name)); if(!out.some(x=>x.id===w.id))out.push(w); }catch{}
  }
  return out;
}
module.exports={validate,load,read};
