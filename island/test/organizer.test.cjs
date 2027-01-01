'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const {category,orderApps,updateTasks}=require('../lib/organizer.cjs');
const {packagePath,steamInfo,menuItems,classified}=require('../lib/catalog.cjs');
const {cities,weather,lyrics}=require('../lib/services.cjs');
test('categories recognize desktop apps, games, emulators and tools',()=>{
  for(const [cat,names] of Object.entries({
    Dev:['Git Bash','Visual Studio Code','Zed','Unity Hub','Docker Desktop'],
    Games:['Grand Theft Auto V Enhanced','Stumble Guys','Rockstar Games Launcher','MuMuPlayer'],
    Browsers:['AdsPower Browser','MoreLogin','BitBrowser Global','Brave'],
    Media:['IB Player','Spotify'],System:['NVIDIA App','Norton 360 for Gamers'],Social:['Discord']
  }))for(const name of names)assert.equal(category(name),cat,name);
  assert.equal(classified([{name:'My app',id:'a'}],{a:'Office'})[0].category,'Office');
  assert.deepEqual(orderApps(['Another','Spotify','Visual Studio Code','Pinned'].map(name=>({name,auto:name!=='Pinned'}))).map(a=>a.name),['Pinned','Visual Studio Code','Spotify','Another']);
});
test('Start menu shortcuts are bounded and internet shortcuts allow only numeric Steam game IDs',t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'smooth-apps-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  fs.mkdirSync(path.join(root,'Dev'));
  for(const name of ['Dev/My editor.lnk','Dev/Remove Editor.lnk','app.exe'])fs.writeFileSync(path.join(root,name),'');
  assert.equal(menuItems([root]).length,1);
  const file=path.join(root,'Game.url');
  fs.writeFileSync(file,'[InternetShortcut]\r\nURL=https://example.org');assert.equal(steamInfo(file),undefined);
  fs.writeFileSync(file,'[InternetShortcut]\r\nURL=steam://rungameid/123\r\n');assert.equal(steamInfo(file).uri,'steam://rungameid/123');
  assert.ok(packagePath('shell:AppsFolder\\Contoso.Player_1234!Main'));
  assert.ok(!packagePath('shell:AppsFolder\\Contoso.Player_1234!Main /other'));
});
test('dates are local keys and task mutations leave other days intact',()=>{
  const task={op:'add',text:'  Run tests ',day:'2028-02-29'};
  const a=updateTasks([],task),b=updateTasks(a,{...task,day:'2028-03-01'}),id=a[0].id;
  assert.equal(a[0].text,'Run tests');
  assert.deepEqual(updateTasks(b,{id,op:'toggle'}).map(t=>t.done),[true,false]);
  assert.deepEqual(updateTasks(b,{id,op:'remove'}),[b[1]]);
  assert.throws(()=>updateTasks([],{...task,day:'2027-02-29'}));
  assert.throws(()=>updateTasks([],{...task,text:'   '}));
});
test('weather lookup uses selected coordinates and maps the daily forecast',async()=>{
  const rows=await cities('Example',async url=>{
    assert.equal(url.searchParams.get('name'),'Example');return {results:[{name:'Example',latitude:23,longitude:-8}]};
  });
  const f=await weather(rows[0],async url=>{
    assert.equal(url.searchParams.get('longitude'),'-8');return {current:{temperature_2m:15.7,weather_code:3,is_day:1},daily:{time:['2027-03-01'],temperature_2m_min:[8],temperature_2m_max:[19],weather_code:[3]}};
  });
  assert.equal(f.temp,16);assert.equal(f.days[0].high,19);assert.equal(f.night,false);
  await assert.rejects(cities(''));
});
test('lyric results require matching track, artist and duration, preferring timed text',async()=>{
  const t={title:'Fixture',artist:'Test',duration:120};
  const match={trackName:'Fixture',artistName:'Test',duration:120,plainLyrics:'Test line'};
  assert.equal(await lyrics(t,async()=>[{...match,duration:100},{...match,artistName:'Wrong'}]),null);
  const reply=await lyrics(t,async url=>{
    assert.equal(url.host,'lrclib.net');assert.equal(url.searchParams.get('artist_name'),'Test');
    return [match,{...match,syncedLyrics:'[00:01]Test line'}];
  });
  assert.ok(reply.sync.startsWith('[00:01]'));
});

