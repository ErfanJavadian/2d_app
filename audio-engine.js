/* MotionForge 2D Audio Engine 1.0 — embedded project audio, clip timing and Web Audio playback */
(() => {
 'use strict';
 const ROLES=new Set(['dialogue','music','sfx','ambience']);
 const MAX_DATA_URL=36*1024*1024,MAX_PEAKS=240;
 const clone=v=>JSON.parse(JSON.stringify(v));
 const clamp=(v,min,max,fallback)=>Math.max(min,Math.min(max,Number.isFinite(Number(v))?Number(v):fallback));
 const makeId=()=> 'audio-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
 const isAudioData=value=>typeof value==='string'&&value.length<=MAX_DATA_URL&&/^data:audio\/[a-z0-9.+-]+;base64,/i.test(value);
 function normalizeTrack(raw={}){
  const source=raw&&typeof raw==='object'?raw:{};
  const duration=clamp(source.duration,0,86400,0);
  const trimStart=clamp(source.trimStart,0,duration,0);
  const trimEnd=clamp(source.trimEnd,trimStart,duration,duration);
  const role=ROLES.has(source.role)?source.role:'dialogue';
  const peaks=Array.isArray(source.peaks)?source.peaks.slice(0,MAX_PEAKS).map(v=>clamp(v,0,1,0)):[];
  return {id:typeof source.id==='string'&&source.id?source.id:makeId(),
   name:typeof source.name==='string'?source.name.slice(0,100):'Audio clip',
   role,sourceName:typeof source.sourceName==='string'?source.sourceName.slice(0,180):'',
   mimeType:typeof source.mimeType==='string'&&/^audio\//i.test(source.mimeType)?source.mimeType:'audio/mpeg',
   duration,startFrame:Math.floor(clamp(source.startFrame,1,36000,1)),
   trimStart,trimEnd,gain:clamp(source.gain,0,2,1),pan:clamp(source.pan,-1,1,0),
   muted:source.muted===true,solo:source.solo===true,
   dataUrl:isAudioData(source.dataUrl)?source.dataUrl:null,peaks};
 }
 function createTrack(data){return normalizeTrack(data);}
 function clipTiming(track,fps){
  const t=normalizeTrack(track),rate=clamp(fps,1,60,24),start=(t.startFrame-1)/rate;
  return {start,duration:Math.max(0,t.trimEnd-t.trimStart),end:start+Math.max(0,t.trimEnd-t.trimStart),startFrame:t.startFrame,endFrame:t.startFrame+Math.ceil((t.trimEnd-t.trimStart)*rate)};
 }
 let context=null;const decoded=new Map();let active=[];
 function audioContext(){
  const C=window.AudioContext||window.webkitAudioContext;
  if(!C)throw Error('Web Audio is not supported in this browser');
  if(!context)context=new C();
  return context;
 }
 function stop(){
  active.forEach(node=>{try{node.source.stop();}catch(_e){}try{node.source.disconnect();node.gain.disconnect();node.pan?.disconnect();}catch(_e){}});
  active=[];
 }
 async function decode(track){
  const t=normalizeTrack(track);
  if(!t.dataUrl)throw Error('Audio media is not embedded in this project');
  if(decoded.has(t.id))return decoded.get(t.id);
  const bytes=await fetch(t.dataUrl).then(r=>{if(!r.ok)throw Error('Could not read embedded audio');return r.arrayBuffer();});
  const buffer=await audioContext().decodeAudioData(bytes.slice(0));
  decoded.set(t.id,buffer);return buffer;
 }
 async function play(tracks,options={}){
  stop();
  const ctx=audioContext();
  const resume=ctx.state==='suspended'?ctx.resume():Promise.resolve();
  const fps=clamp(options.fps,1,60,24),frame=clamp(options.frame,1,36000,1),speed=clamp(options.speed,.25,4,1);
  const timelineTime=(frame-1)/fps;
  await resume;
  const list=(Array.isArray(tracks)?tracks:[]).map(normalizeTrack);
  const hasSolo=list.some(t=>t.solo&&!t.muted);
  const playable=list.filter(t=>t.dataUrl&&!t.muted&&(!hasSolo||t.solo));
  const buffers=await Promise.all(playable.map(async t=>({track:t,buffer:await decode(t)})));
  const now=ctx.currentTime+.035;
  buffers.forEach(({track,buffer})=>{
   const timing=clipTiming(track,fps),elapsed=Math.max(0,timelineTime-timing.start);
   if(timelineTime>=timing.end||timing.duration<=0)return;
   const sourceOffset=track.trimStart+elapsed*speed;
   if(sourceOffset>=track.trimEnd)return;
   const delay=Math.max(0,timing.start-timelineTime)/speed;
   const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner?ctx.createStereoPanner():null;
   source.buffer=buffer;source.playbackRate.value=speed;gain.gain.value=track.gain;
   source.connect(gain);if(pan){pan.pan.value=track.pan;gain.connect(pan);pan.connect(ctx.destination);}else gain.connect(ctx.destination);
   const remaining=track.trimEnd-sourceOffset;
   source.start(now+delay,sourceOffset,remaining);
   active.push({source,gain,pan});
   source.onended=()=>{active=active.filter(n=>n.source!==source);};
  });
  return {scheduled:active.length,frame};
 }
 async function importFile(file,options={}){
  if(!file||!/^audio\//i.test(file.type||''))throw Error('Choose a supported audio file');
  if(file.size>24*1024*1024)throw Error('Audio files must be 24 MB or smaller in this version');
  const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Could not read audio file'));reader.readAsDataURL(file);});
  const ctx=audioContext(),buffer=await ctx.decodeAudioData(await file.arrayBuffer());
  const peaks=[],channel=buffer.getChannelData(0),count=Math.min(MAX_PEAKS,Math.max(48,Math.ceil(buffer.duration*8)));
  for(let i=0;i<count;i++){const start=Math.floor(i*channel.length/count),end=Math.max(start+1,Math.floor((i+1)*channel.length/count));let peak=0;for(let j=start;j<end;j+=Math.max(1,Math.floor((end-start)/80)))peak=Math.max(peak,Math.abs(channel[j]||0));peaks.push(Math.round(peak*1000)/1000);}
  const track=normalizeTrack({id:makeId(),name:file.name.replace(/\.[^.]+$/,'').slice(0,100),sourceName:file.name,mimeType:file.type||'audio/mpeg',duration:buffer.duration,trimStart:0,trimEnd:buffer.duration,startFrame:options.startFrame||1,role:options.role||'dialogue',gain:1,pan:0,dataUrl,peaks});decoded.set(track.id,buffer);return track;
 }
 function dispose(){stop();decoded.clear();if(context){context.close().catch(()=>{});context=null;}}
 window.MotionForgeAudio={VERSION:'1.0',ROLES:[...ROLES],MAX_DATA_URL,normalizeTrack,createTrack,clipTiming,importFile,play,stop,dispose};
})();