'use strict';
const accepted=['geocoding-api.open-meteo.com','api.open-meteo.com','lrclib.net'];
async function get(url){
  if(!accepted.includes(url.host)||url.protocol!=='https:')throw Error('Unsupported service.');
  const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(9000),headers:{'User-Agent':'Smoothfy/0.3 (https://github.com/aymanboufounas/Smoothfy)'}});
  if(!res.ok)throw Error('Service unavailable. Try again later.');
  let total=0;const chunks=[];
  for await(const part of res.body){
    if((total+=part.length)>1800000)throw Error('Service response too large.');
    chunks.push(part);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
async function cities(query,request=get){
  const name=String(query||'').trim();
  if(name.length<2||name.length>80)throw Error('Enter a city name.');
  const url=new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.search=new URLSearchParams({name,count:5,language:'en',format:'json'});
  const {results=[]}=await request(url);
  return results.filter(c=>Number.isFinite(c.latitude)&&Number.isFinite(c.longitude)).slice(0,5).map(c=>({
    name:String(c.name).slice(0,60),area:[c.admin1,c.country].filter(Boolean).join(', ').slice(0,80),
    lat:+c.latitude.toFixed(3),lon:+c.longitude.toFixed(3)
  }));
}
async function weather(city,request=get){
  const url=new URL('https://api.open-meteo.com/v1/forecast');
  url.search=new URLSearchParams({latitude:city.lat,longitude:city.lon,current:'temperature_2m,weather_code,is_day,wind_speed_10m',
    daily:'temperature_2m_min,temperature_2m_max,weather_code',forecast_days:5,timezone:'auto'});
  const {current:c,daily:d}=await request(url);
  if(!Number.isFinite(c?.temperature_2m)||!d?.time?.length)throw Error('No weather data available.');
  const round=n=>Number.isFinite(n)?Math.round(n):null;
  return {temp:round(c.temperature_2m),code:round(c.weather_code),night:!c.is_day,wind:round(c.wind_speed_10m),updated:Date.now(),
    days:d.time.slice(0,5).map((date,i)=>({date,code:round(d.weather_code[i]),low:round(d.temperature_2m_min[i]),high:round(d.temperature_2m_max[i])}))};
}
function normalize(s){return String(s||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')}
function trackKey(t){return t?.title?JSON.stringify([t.title,t.artist||'',Math.round(t.duration||0)]):''}
async function lyrics(track,request=get){
  if(!track?.title||!track.artist)return null;
  const url=new URL('https://lrclib.net/api/search');
  url.search=new URLSearchParams({track_name:track.title.slice(0,160),artist_name:track.artist.slice(0,160)});
  const list=await request(url);
  if(!Array.isArray(list))return null;
  const delta=m=>Math.abs(Number(m.duration)-track.duration);
  const entry=list.filter(m=>normalize(m.trackName)===normalize(track.title)&&normalize(m.artistName)===normalize(track.artist)
    &&(!track.duration||delta(m)<=5)&&(m.syncedLyrics||m.plainLyrics||m.instrumental))
    .sort((a,b)=>Number(!!b.syncedLyrics)-Number(!!a.syncedLyrics)||delta(a)-delta(b))[0];
  if(!entry)return null;
  return {sync:String(entry.syncedLyrics||'').slice(0,150000),plain:String(entry.plainLyrics||'').slice(0,80000),instrumental:!!entry.instrumental};
}
module.exports={weather,cities,lyrics,trackKey};
