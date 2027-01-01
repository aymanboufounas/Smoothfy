'use strict';
const {randomUUID}=require('node:crypto');
const categories=['Dev','Games','Browsers','Media','Social','Office','System','Other'];
const matchers=[
  /visual studio|vs ?code|git(?:hub|lab)?\b|docker|android studio|unity hub|jetbrains|pycharm|notepad\+\+|sublime|intellij|postman|xampp|wamp|mysql|mongodb|terminal|powershell|python|node\.js|jupyter|\bzed\b|\bwsl\b/i,
  /norton|nvidia|security|driver|antivirus|bluetooth|control panel|explorer|settings|microsoft store|task manager|calculator|defender|remote desktop/i,
  /rockstar|stumble guys|grand theft|\bgta\b|mumu|bluestacks|ldplayer|fortnite|minecraft|league of legends|valorant|epic games|steam|riot games|roblox|play games|battle\.net|xbox|^ea app|ubisoft/i,
  /brave|ads?power|bitbrowser|morelogin|firefox|opera|chrome|browser|microsoft edge|vivaldi|tor browser/i,
  /spotify|ib ?player|vlc|music|video|photos|capcut|premiere|photoshop|audacity|obs studio|itunes|netflix|after effects|illustrator|lightroom/i,
  /discord|whatsapp|telegram|teams|zoom|skype|slack|social|messenger|signal/i,
  /access|office|excel|powerpoint|word|outlook|onenote|calendar|notion|libreoffice|acrobat|to do|paint|notepad/i
];
function category(name){
  const idx=matchers.findIndex(re=>re.test(name));
  return ['Dev','System','Games','Browsers','Media','Social','Office'][idx]||'Other';
}
function rank(name){
  const index=[/visual studio code|^vs ?code$/i,/^spotify/i,/^(file )?explorer$/i,/^brave$/i,/microsoft store/i,/^discord/i,/^docker/i,/^unity hub/i].findIndex(r=>r.test(name));
  return index<0?20:index;
}
function orderApps(apps){
  return apps.slice().sort((a,b)=>Number(a.auto)-Number(b.auto)||(!a.auto?0:rank(a.name)-rank(b.name)||Number(!!a.menu)-Number(!!b.menu)||a.name.localeCompare(b.name)));
}
function updateTasks(list,req){
  const {op,id,day}=req||{};
  if(op==='add'){
    const text=String(req.text||'').trim();
    if(!text||text.length>120||list.length>=400)throw Error('Enter 1–120 characters. Keep up to 400 tasks.');
    if(!/^\d{4}-\d\d-\d\d$/.test(day)||!Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day)throw Error('Choose a date.');
    return [...list,{id:randomUUID(),text,day,done:false}];
  }
  if(!list.some(t=>t.id===id))throw Error('Task no longer available.');
  if(op==='toggle')return list.map(t=>t.id===id?{...t,done:!t.done}:t);
  if(op==='remove')return list.filter(t=>t.id!==id);
  throw Error('Unsupported task action.');
}
module.exports={categories,category,orderApps,updateTasks};
