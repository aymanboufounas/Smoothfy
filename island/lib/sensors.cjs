'use strict';
const os=require('node:os'),fs=require('node:fs'),path=require('node:path');
const {spawn,execFile}=require('node:child_process');
const readline=require('node:readline');
function measure() {
  const t=os.cpus().map(c=>c.times);
  return {idle:t.reduce((v,c)=>v+c.idle,0),sum:t.reduce((v,c)=>v+Object.values(c).reduce((a,b)=>a+b,0),0)};
}
function percent(now,prev){
  return now.sum===prev.sum?null:Math.max(0,Math.min(100,Math.round(100*(1-(now.idle-prev.idle)/(now.sum-prev.sum)))));
}
function parseCards(raw){
  return raw.trim().split(/\r?\n/).filter(Boolean).flatMap((line,i)=>{
    const fields=line.split(',').map(f=>f.trim());
    if(fields.length!==7)return [];
    const [load,temp,used,total,power,fan]=fields.slice(1).map(v=>v && Number.isFinite(+v)?+v:null);
    return [{id:'nv'+i,name:fields[0],load,temp,used,total,power,fan}];
  });
}
function combine(native,nv){
  const rest=[...nv];
  const merged=native.map(g=>{
    const i=rest.findIndex(n=>n.name.toLowerCase()===g.name.toLowerCase());
    if(i<0)return g;
    const [n]=rest.splice(i,1);
    return {...g,temp:g.temp??n.temp,power:n.power,fan:n.fan};
  });
  return merged.concat(rest);
}
class Sensors{
  constructor(dir,push){
    this.push=push;this.gpus=[];this.nvidia=[];this.prev=measure();this.active=true;
    const host=path.join(dir,'smooth-sensors.exe');
    if(process.platform==='win32' && fs.existsSync(host)){
      const child=spawn(host,[],{windowsHide:true,stdio:['pipe','pipe','ignore']});
      this.host=child;
      const disconnect=()=>{this.ready=false;this.host=null;this.gpus=[];this.network=this.battery=null;this.push({track:null});};
      child.once('error',disconnect);child.once('exit',disconnect);
      child.stdin.on('error',()=>{});
      readline.createInterface({input:child.stdout}).on('line',line=>{
        try{
          const v=JSON.parse(line);
          if(v.ready)this.ready=true;
          if(v.gpus){this.gpus=v.gpus;this.network=v.network;this.battery=v.battery}
          if('track' in v){
            if(v.track?.art)v.track.art='data:image/png;base64,'+Buffer.from(v.track.art).toString('base64');
            this.push({track:v.track});
          }
        }catch{}
      });
    }
    const candidates=[path.join(process.env.SystemRoot||'C:\\Windows','System32','nvidia-smi.exe'),
      path.join(process.env.ProgramFiles||'C:\\Program Files','NVIDIA Corporation','NVSMI','nvidia-smi.exe')];
    this.smi=process.platform==='win32'?candidates.find(x=>fs.existsSync(x)):null;
    this.tick();
  }
  setDesktop(on){
    if(this.away===!on)return;
    this.away=!on;clearTimeout(this.timer);
    if(on){this.prev=measure();this.tick()}
  }
  tick(){
    const now=measure(), cpu=percent(now,this.prev);this.prev=now;
    if(this.host?.stdin.writable)this.host.stdin.write('{"op":"gpu"}\n');
    if(this.smi&&!this.busy){
      this.busy=true;
      execFile(this.smi,['--query-gpu=name,utilization.gpu,temperature.gpu,memory.used,memory.total,power.draw,fan.speed','--format=csv,noheader,nounits'],
        {windowsHide:true,timeout:3500,maxBuffer:32768},(err,out)=>{this.busy=false;this.nvidia=err?[]:parseCards(out)});
    }
    const ram=Math.round((1-os.freemem()/os.totalmem())*100);
    this.push({stats:{cpu,ram,battery:this.battery,network:this.network,ready:!!this.ready,cards:combine(this.gpus,this.nvidia)}});
    this.timer=setTimeout(()=>this.tick(),this.active?2400:12000);
  }
  command({op,at,index}){
    if(!this.host?.stdin.writable||!this.ready)throw Error('Build the Windows helper first or choose local audio.');
    if(!['next','previous','seek','toggle','source'].includes(op))throw Error('Unsupported control.');
    this.host.stdin.write(JSON.stringify({op,at:Number(at),index:Number(index)})+'\n');
  }
  close(){clearTimeout(this.timer);this.host?.stdin.end()}
}
module.exports={Sensors,parseCards,combine,percent};
