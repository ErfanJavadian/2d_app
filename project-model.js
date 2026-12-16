/* MotionForge 2D Project Model v3 — scene-based schema and legacy migration */
(() => {
 'use strict';
 const FORMAT='MotionForge2D',VERSION=3,TYPES=new Set(['pencil','line','rect','ellipse','text']);
 const MAX_OBJECTS=5000,MAX_POINTS=100000,MAX_KEYS=10000,MAX_FRAMES=36000,MAX_AUDIO_TRACKS=64;
 const clone=v=>JSON.parse(JSON.stringify(v));
 const num=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;
 const clamp=(v,a,b,d)=>Math.max(a,Math.min(b,num(v,d)));
 const id=p=>p+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
 function normalizeObject(raw,i){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid object at index '+i);
  const type=TYPES.has(raw.type)?raw.type:'rect',o={...clone(raw),id:typeof raw.id==='string'&&raw.id?raw.id:id('object'),type};
  for(const k of ['x','y','w','h','rotation','width'])if(o[k]!==undefined)o[k]=num(o[k]);
  o.opacity=clamp(o.opacity,0,1,1);o.visible=o.visible!==false;o.locked=o.locked===true;
  o.name=typeof o.name==='string'?o.name.slice(0,80):type+' '+(i+1);
  if(type==='pencil'){if(!Array.isArray(o.points))o.points=[];if(o.points.length>MAX_POINTS)throw Error('Pencil path exceeds point limit');o.points=o.points.filter(p=>p&&Number.isFinite(Number(p.x))&&Number.isFinite(Number(p.y))).map(p=>({x:Number(p.x),y:Number(p.y)}));}
  if(type==='text')o.text=typeof o.text==='string'?o.text.slice(0,10000):'Text';
  if(!Array.isArray(o.keyframes))o.keyframes=[];
  if(o.keyframes.length>MAX_KEYS)throw Error('Object exceeds keyframe limit');
  o.keyframes=o.keyframes.filter(k=>k&&Number.isFinite(Number(k.frame))&&Number(k.frame)>=1).map(k=>({...k,frame:Math.floor(Number(k.frame))}));
  return o;
 }
 function normalizeScene(raw,i=0){
  const s=raw&&typeof raw==='object'?raw:{},objects=Array.isArray(s.objects)?s.objects:[];
  if(objects.length>MAX_OBJECTS)throw Error('Scene exceeds object limit');
  return {id:typeof s.id==='string'&&s.id?s.id:id('scene'),name:typeof s.name==='string'&&s.name.trim()?s.name.trim().slice(0,80):'Scene '+(i+1),
   width:Math.floor(clamp(s.width,1,8192,1920)),height:Math.floor(clamp(s.height,1,8192,1080)),
   fps:Math.floor(clamp(s.fps,1,60,24)),durationFrames:Math.floor(clamp(s.durationFrames,1,MAX_FRAMES,48)),
   camera:{x:num(s.camera?.x),y:num(s.camera?.y),zoom:clamp(s.camera?.zoom,.01,100,1),rotation:num(s.camera?.rotation)},
   objects:objects.map(normalizeObject),audioTracks:Array.isArray(s.audioTracks)?s.audioTracks.slice(0,MAX_AUDIO_TRACKS).map(t=>window.MotionForgeAudio?window.MotionForgeAudio.normalizeTrack(t):clone(t)):[]};
 }
 function createProject(data={}){
  const scene=normalizeScene({name:'Scene 1',width:data.width||1920,height:data.height||1080,fps:data.fps||24,durationFrames:data.totalFrames||48,objects:data.objects||[],audioTracks:data.audioTracks||[],camera:{zoom:1}});
  return {format:FORMAT,version:VERSION,id:id('project'),name:'Untitled Animation',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),activeSceneId:scene.id,settings:{colorSpace:'srgb',background:'#ffffff'},assets:[],scenes:[scene]};
 }
 function deserialize(input){
  if(!input||typeof input!=='object'||Array.isArray(input)||input.format!==FORMAT)throw Error('Not a MotionForge project');
  if(input.version===1||input.version===2||Array.isArray(input.objects))return createProject({width:input.width,height:input.height,fps:input.fps,totalFrames:input.totalFrames,objects:input.objects});
  if(input.version!==VERSION||!Array.isArray(input.scenes)||!input.scenes.length)throw Error('Unsupported MotionForge project version');
  if(input.scenes.length>100)throw Error('Project exceeds scene limit');
  const scenes=input.scenes.map(normalizeScene),active=typeof input.activeSceneId==='string'?input.activeSceneId:scenes[0].id;
  return {format:FORMAT,version:VERSION,id:typeof input.id==='string'?input.id:id('project'),name:typeof input.name==='string'?input.name.slice(0,120):'Untitled Animation',
   createdAt:typeof input.createdAt==='string'?input.createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),
   activeSceneId:scenes.some(s=>s.id===active)?active:scenes[0].id,settings:{colorSpace:'srgb',background:'#ffffff',...(input.settings||{})},
   assets:Array.isArray(input.assets)?clone(input.assets):[],scenes};
 }
 function getActiveScene(p){return p.scenes.find(s=>s.id===p.activeSceneId)||p.scenes[0];}
 function serialize(p){const clean=deserialize(p);clean.updatedAt=new Date().toISOString();return JSON.stringify(clean,null,2);}
 window.MotionForgeProjectModel={FORMAT,VERSION,MAX_OBJECTS,MAX_FRAMES,MAX_AUDIO_TRACKS,createProject,deserialize,serialize,getActiveScene,normalizeScene,normalizeObject};
})();