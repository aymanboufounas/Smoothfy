// Smoothfy Windows x64 distribution. Only Node built-ins and the Windows toolchain.
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {pipeline}=require('node:stream/promises');
const manifest=require('../island/package.json');
const root=path.resolve(__dirname,'..');
const out=path.join(root,'out');
const dest=path.join(out,'Smoothfy');
const version='45.8.3';
const digest='ecd177071a451c969516cc945187ea1c9dcd5c95804c852081e8d36a994c7600';
const name='Smoothfy-Setup-x64.exe';
const run=(file,args)=>execFileSync(file,args,{cwd:root,stdio:'inherit'});
async function sha(file){
  const hash=createHash('sha256');
  for await(const data of fs.createReadStream(file))hash.update(data);
  return hash.digest('hex');
}
async function runtime(){
  if(manifest.devDependencies.electron!==version)throw Error('Review the pinned Electron version and SHA-256 before packaging.');
  const file='electron-v'+version+'-win32-x64.zip';
  const zip=path.join(out,file);
  if(fs.existsSync(zip)&&await sha(zip)===digest)return zip;
  console.log('Downloading and verifying Electron '+version+' for Windows x64...');
  const response=await fetch('https://github.com/electron/electron/releases/download/v'+version+'/'+file);
  if(!response.ok)throw Error('Electron download failed (HTTP '+response.status+').');
  const tmp=zip+'.part';
  try{
    await pipeline(response.body,fs.createWriteStream(tmp));
    if(await sha(tmp)!==digest)throw Error('Electron archive failed SHA-256 verification.');
    fs.renameSync(tmp,zip);
  }finally{fs.rmSync(tmp,{force:true})}
  return zip;
}
function stage(zip){
  const dir=fs.mkdtempSync(path.join(out,'stage-'));
  try{
    run(path.join(process.env.SystemRoot,'System32','tar.exe'),['-xf',zip,'-C',dir]);
    fs.renameSync(path.join(dir,'electron.exe'),path.join(dir,'Smoothfy.exe'));
    fs.rmSync(path.join(dir,'resources','default_app.asar'),{force:true});
    const copy=(from,to)=>fs.cpSync(path.join(root,from),path.join(dir,to),{recursive:true});
    // The bridges run from real files. Exclude dev dependencies and smoke fixtures.
    for(const item of ['package.json','main.cjs','preload.cjs','lib','plugins','ui','windows'])
      copy('island/'+item,'resources/app/'+item);
    copy('examples/website/homepage.html','resources/homepage.html');
    copy('crates/shell/res/smooth.ico','resources/smooth.ico');
    copy('target/release/smooth-sensors.exe','smooth-sensors.exe');
    copy('target/release/smooth.exe','SmoothAI.exe');
    // Retain Electron's LICENSE and Chromium notices alongside our own.
    copy('LICENSE','Smoothfy-GPL-3.0.txt');
    for(const item of ['FORK.md','README.md'])copy(item,item);
    if(process.env.GITHUB_ACTIONS==='true')
      run('git',['archive','--format=zip','--output='+path.join(dir,'Smoothfy-source.zip'),'HEAD']);
    if(fs.existsSync(dest)){
      if(!fs.existsSync(path.join(dest,'resources/app/package.json'))||!fs.existsSync(path.join(dest,'Smoothfy.exe')))
        throw Error('Move the existing out/Smoothfy directory before packaging.');
      fs.rmSync(dest,{recursive:true});
    }
    fs.renameSync(dir,dest);
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
async function build(){
  if(process.platform!=='win32'||process.arch!=='x64')throw Error('Use Windows with x64 Node.js 24+.');
  const host=execFileSync('rustc',['-vV'],{encoding:'utf8'});
  if(!host.includes('host: x86_64-pc-windows-msvc'))throw Error('Select the x86_64-pc-windows-msvc Rust toolchain.');
  const flags=['--release','--locked','--target-dir','target','-p','smooth-shell'];
  run('cargo',['build',...flags,'--bins']);
  run('cargo',['test',...flags,'--bin','smooth-sensors']);
  fs.mkdirSync(out,{recursive:true});
  const setup=path.join(out,name);
  for(const file of [setup,setup+'.sha256'])fs.rmSync(file,{force:true});
  stage(await runtime());
  console.log('Portable folder ready: '+dest);
  const compiler=[process.env.ISCC,...[process.env['ProgramFiles(x86)'],process.env.ProgramFiles,
    path.join(process.env.LOCALAPPDATA,'Programs')].filter(Boolean).map(p=>path.join(p,'Inno Setup 6','ISCC.exe'))]
    .find(p=>p&&fs.existsSync(p));
  if(!compiler){
    if(process.argv.includes('--require-setup'))throw Error('Install Inno Setup 6 or set ISCC to ISCC.exe.');
    console.log('Install Inno Setup 6 to build a Setup EXE as well.');
    return;
  }
  run(compiler,['/Qp','/DAppVersion='+manifest.version,path.join(__dirname,'Smoothfy.iss')]);
  const sum=await sha(setup);
  fs.writeFileSync(setup+'.sha256',sum+'  '+name+'\r\n');
  console.log('Installer ready: '+setup+'\nSHA-256: '+sum);
}
build().catch(e=>{console.error(e.message);process.exitCode=1});
