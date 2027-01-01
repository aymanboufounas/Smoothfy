'use strict';
const path=require('node:path'),fs=require('node:fs'),readline=require('node:readline');
const {spawn}=require('node:child_process');

function mediaCommand(action){
  const {op,at,index}=action||{};
  if(['previous','next','toggle'].includes(op))return {op};
  if(op==='seek'&&Number.isFinite(at)&&at>=0&&at<=604800)return {op,at};
  if(op==='source'&&Number.isSafeInteger(index)&&index>=0&&index<=1024)return {op,index};
  throw Error('Unsupported media control.');
}
function windowsHost(){
  const cwd=path.resolve(__dirname,'../windows');
  const host=path.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
  // The script is fixed. Paths, player metadata and user input are never part of it.
  const script=fs.readFileSync(path.join(cwd,'Session.ps1'),'utf8');
  return spawn(host,['-NoLogo','-NoProfile','-NonInteractive','-MTA','-Command',script],
    {cwd,windowsHide:true,stdio:['pipe','pipe','pipe'],env:{...process.env,SMOOTHFY_OWNER:String(process.pid)}});
}
class WindowsBridge {
  constructor(send,resize,start=windowsHost){
    this.send=send;this.resize=resize;this.status='connecting';
    this.child=start();
    this.lastBeat=Date.now();
    this.child.stderr.on('data',b=>{this.diagnostic=(this.diagnostic||'').concat(b.toString()).slice(-1500)});
    this.child.stdin.on('error',()=>{});
    this.child.once('error',()=>this.failed());
    this.child.once('exit',()=>this.failed());
    readline.createInterface({input:this.child.stdout}).on('line',line=>{
      let data;
      try{data=JSON.parse(line)}catch{return}
      this.message(data);
    });
    this.watch=setInterval(()=>{
      if(Date.now()-this.lastBeat>6000)this.send({desktop:false});
      if(Date.now()-this.lastBeat>20000)this.failed();
    },2000);
  }
  message(m){
    if(this.stopped)return;
    if(typeof m.desktop==='boolean'){
      this.lastBeat=Date.now();this.send({desktop:m.desktop,icons:m.icons!==false});return;
    }
    if(m.media)this.status=m.media;
    if('track' in m){
      if(!m.track)this.art='';
      else {
        const t=m.track;
        if('cover' in t){
          this.art='';
          if(t.cover)try{this.art=this.resize(Buffer.from(t.cover,'base64'))}catch{}
          delete t.cover;
        }
        t.art=this.art;
      }
    }
    this.send(m);
  }
  command(action){
    if(this.status!=='ready'||!this.child.stdin.writable)throw Error('Windows media is unavailable.');
    this.child.stdin.write(JSON.stringify(mediaCommand(action))+'\n');
  }
  failed(){
    if(this.stopped)return;
    this.close();
    this.send({desktop:false,failed:true});
  }
  close(){
    this.stopped=true;
    clearInterval(this.watch);this.child.stdin.end();
    if(this.child.exitCode===null)setTimeout(()=>{if(this.child.exitCode===null)this.child.kill()},1000).unref();
  }
}

// The desktop is opt-in on every launch. Show nothing until the first positive
// signal, including on ready-to-show, a second launch, a shortcut or tray click.
function syncVisibility(win,ready,enabled){
  if(!win||win.isDestroyed()||!ready)return;
  if(!enabled){if(win.isVisible()||win.isMinimized())win.hide();return}
  if(win.isMinimized()&&win.restore)win.restore();
  if(!win.isVisible())win.showInactive();
}
function layout(a,icons,belowIcons=false){
  const width=Math.min(a.width,798),side=icons?105:22;
  const top=belowIcons&&icons?Math.min(89,Math.max(0,a.height-480)):0;
  const dockW=Math.min(a.width,744);
  const bottom=Math.min(50,Math.max(0,a.height-580));
  const dockH=Math.min(720,a.height-bottom);
  const glanceY=icons?Math.min(98,Math.max(0,a.height-520)):14;
  const center=w=>a.x+Math.round((a.width-w)/2);
  return {
    panel:{x:center(width),y:a.y+top,width,height:Math.min(662,a.height-top)},
    shelf:{x:center(dockW),y:a.y+a.height-bottom-dockH,width:dockW,height:dockH},
    glance:{x:a.x+side,y:a.y+glanceY,width:258,height:Math.min(590,a.height-glanceY-8)},
    space:a.height>545&&a.width>=900,
    overlap:side+258>(a.width-702)/2||a.height<660
  };
}
module.exports={WindowsBridge,mediaCommand,syncVisibility,layout};
