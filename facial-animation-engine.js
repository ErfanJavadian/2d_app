/* MotionForge 2D Facial Animation Engine 1.0
 * Deterministic, serializable facial poses, expressions and speech visemes.
 * This is a manual/keyframed lip-sync foundation; it does not analyze audio.
 */
(() => {
 'use strict';
 const clamp=(v,min,max,d=0)=>Number.isFinite(Number(v))?Math.max(min,Math.min(max,Number(v))):d;
 const clone=v=>JSON.parse(JSON.stringify(v));
 const DEFAULTS={blink:0,browRaise:0,browTilt:0,pupilX:0,pupilY:0,mouthOpen:0,mouthWidth:1,smile:0,viseme:'REST'};
 const NUMERIC=['blink','browRaise','browTilt','pupilX','pupilY','mouthOpen','mouthWidth','smile'];
 const VISEMES=['REST','A','E','O','M','F'];
 const LIMITS={blink:[0,1],browRaise:[-1,1],browTilt:[-1,1],pupilX:[-1,1],pupilY:[-1,1],mouthOpen:[0,1],mouthWidth:[.5,1.6],smile:[-1,1]};
 const EXPRESSIONS={
  neutral:{...DEFAULTS},
  happy:{...DEFAULTS,browRaise:.18,smile:.85,mouthOpen:.22,mouthWidth:1.2,viseme:'A'},
  sad:{...DEFAULTS,browRaise:-.45,browTilt:-.5,smile:-.8,mouthOpen:.12,viseme:'E'},
  angry:{...DEFAULTS,browRaise:-.35,browTilt:.9,smile:-.35,mouthOpen:.08,viseme:'M'},
  surprised:{...DEFAULTS,browRaise:.9,blink:0,mouthOpen:.9,mouthWidth:.82,viseme:'O'},
  blink:{...DEFAULTS,blink:1}
 };
 const VISEME_VALUES={
  REST:{mouthOpen:0,mouthWidth:1,smile:0},
  A:{mouthOpen:.9,mouthWidth:1.15,smile:0},
  E:{mouthOpen:.48,mouthWidth:1.35,smile:.12},
  O:{mouthOpen:.82,mouthWidth:.72,smile:0},
  M:{mouthOpen:.02,mouthWidth:1,smile:0},
  F:{mouthOpen:.18,mouthWidth:1.12,smile:-.08}
 };
 function cleanValues(raw,base=DEFAULTS){
  const out={};NUMERIC.forEach(k=>out[k]=clamp(raw?.[k],...LIMITS[k],base[k]));
  out.viseme=VISEMES.includes(raw?.viseme)?raw.viseme:(base.viseme||'REST');return out;
 }
 function discoverBindings(parts){
  const find=re=>parts.find(p=>re.test(String(p.name||'')))?.id||null;
  return {leftEye:find(/^left eye$/i),rightEye:find(/^right eye$/i),leftPupil:find(/^left pupil$/i),rightPupil:find(/^right pupil$/i),leftBrow:find(/^left eyebrow$|^left brow$/i),rightBrow:find(/^right eyebrow$|^right brow$/i),mouth:find(/^mouth$/i)};
 }
 function geometry(part){return part?{x:part.x,y:part.y,w:part.w,h:part.h,rotation:part.rotation||0,type:part.type,fill:part.fill,stroke:part.stroke,width:part.width}:null;}
 function createFaceRig(parts=[]){
  const bindings=discoverBindings(parts),baseParts={};
  Object.values(bindings).filter(Boolean).forEach(id=>{const p=parts.find(x=>x.id===id);if(p)baseParts[id]=geometry(p);});
  return {version:1,bindings,base:cleanValues(DEFAULTS),baseParts,keyframes:[]};
 }
 function normalizeFaceRig(raw,parts){
  const hasParts=Array.isArray(parts);parts=hasParts?parts:[];const fresh=createFaceRig(parts),src=raw&&typeof raw==='object'?raw:fresh,validIds=hasParts?new Set(parts.map(p=>p.id)):null;
  const bindings={...fresh.bindings};
  Object.keys(bindings).forEach(role=>{const id=src.bindings?.[role];if(typeof id==='string'&&(!validIds||validIds.has(id)))bindings[role]=id;});
  const baseParts={...fresh.baseParts};
  Object.entries(src.baseParts||{}).forEach(([id,g])=>{if((!validIds||validIds.has(id))&&g&&typeof g==='object')baseParts[id]={x:clamp(g.x,-5000,5000),y:clamp(g.y,-5000,5000),w:clamp(g.w,1,4000,1),h:clamp(g.h,1,4000,1),rotation:clamp(g.rotation,-3600,3600),type:g.type==='rect'?'rect':'ellipse',fill:typeof g.fill==='string'?g.fill:'#333333',stroke:typeof g.stroke==='string'?g.stroke:'#333333',width:clamp(g.width,0,64)};});
  const keys=Array.isArray(src.keyframes)?src.keyframes.slice(0,2000).filter(k=>k&&Number.isFinite(Number(k.frame))&&Number(k.frame)>=1).map(k=>({frame:Math.floor(Number(k.frame)),values:cleanValues(k.values),easing:['linear','hold','ease-in','ease-out','ease-in-out'].includes(k.easing)?k.easing:'linear'})).sort((a,b)=>a.frame-b.frame):[];
  return {version:1,bindings,base:cleanValues(src.base),baseParts,keyframes:keys};
 }
 function evaluate(input,frame=1){
  const face=normalizeFaceRig(input),f=Math.max(1,Number(frame)||1),base={frame:1,values:face.base,easing:'linear'};
  const keys=face.keyframes.some(k=>k.frame===1)?face.keyframes:[base,...face.keyframes];
  if(!keys.length)return clone(face.base);
  let left=keys[0],right=keys[keys.length-1];
  for(const k of keys){if(k.frame<=f)left=k;if(k.frame>=f){right=k;break;}}
  const span=right.frame-left.frame,t=span?Math.max(0,Math.min(1,(f-left.frame)/span)):0;
  const eased=left.easing==='hold'?0:left.easing==='ease-in'?t*t:left.easing==='ease-out'?1-(1-t)*(1-t):left.easing==='ease-in-out'?(t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2):t;
  const out={};NUMERIC.forEach(k=>out[k]=faceValue(left.values[k])+(faceValue(right.values[k])-faceValue(left.values[k]))*eased);
  out.viseme=eased>=1?right.values.viseme:left.values.viseme;return out;
 }
 function faceValue(v){return Number.isFinite(Number(v))?Number(v):0;}
 function recordKeyframe(input,frame,values,easing='linear'){
  const face=normalizeFaceRig(input),f=Math.max(1,Math.floor(Number(frame)||1)),pose=cleanValues(values,face.base);
  if(!face.keyframes.some(k=>k.frame===1))face.keyframes.push({frame:1,values:clone(face.base),easing:'linear'});
  const existing=face.keyframes.find(k=>k.frame===f);
  if(existing){existing.values=pose;existing.easing=easing;}else face.keyframes.push({frame:f,values:pose,easing});
  face.keyframes.sort((a,b)=>a.frame-b.frame);return face;
 }
 function applyExpression(input,name,frame=1){
  if(!EXPRESSIONS[name])throw Error('Unknown facial expression: '+name);
  return recordKeyframe(input,frame,EXPRESSIONS[name]);
 }
 function applyViseme(input,name,frame=1){
  const key=String(name||'').toUpperCase();if(!VISEMES.includes(key))throw Error('Unknown viseme: '+name);
  const face=normalizeFaceRig(input),pose={...evaluate(face,frame),...VISEME_VALUES[key],viseme:key};
  return recordKeyframe(face,frame,pose);
 }
 function applyToParts(parts,input,frame=1,override=null){
  const face=normalizeFaceRig(input,parts),pose=override?cleanValues(override):evaluate(face,frame),out=clone(parts),byId=new Map(out.map(p=>[p.id,p]));
  const get=(role)=>{const id=face.bindings[role],p=byId.get(id),g=face.baseParts[id];return p&&g?{p,g}:null;};
  ['leftEye','rightEye'].forEach(role=>{const item=get(role);if(!item)return;const h=Math.max(1,item.g.h*(1-.94*pose.blink));Object.assign(item.p,{x:item.g.x,y:item.g.y+(item.g.h-h)/2,w:item.g.w,h,rotation:item.g.rotation});});
  ['leftPupil','rightPupil'].forEach(role=>{const item=get(role);if(!item)return;const h=Math.max(1,item.g.h*(1-.94*pose.blink));Object.assign(item.p,{x:item.g.x+pose.pupilX*item.g.w*.28,y:item.g.y+pose.pupilY*item.g.h*.3+(item.g.h-h)/2,w:item.g.w,h,rotation:item.g.rotation});});
  ['leftBrow','rightBrow'].forEach(role=>{const item=get(role);if(!item)return;const side=role==='leftBrow'?1:-1;Object.assign(item.p,{x:item.g.x,y:item.g.y-pose.browRaise*5,w:item.g.w,h:item.g.h,rotation:item.g.rotation+pose.browTilt*side*16});});
  const mouth=get('mouth');if(mouth){const g=mouth.g,w=g.w*pose.mouthWidth,h=Math.max(2,g.h+pose.mouthOpen*20),shape=pose.viseme==='O'||pose.viseme==='A'?'ellipse':g.type;Object.assign(mouth.p,{type:shape,x:g.x+(g.w-w)/2,y:g.y-(h-g.h)/2-pose.smile*2,w,h,rotation:g.rotation});}
  return {parts:out,pose,frame:Math.max(1,Math.floor(Number(frame)||1))};
 }
 function validate(input,parts=[]){try{const f=normalizeFaceRig(input,parts);return Object.values(f.bindings).every(id=>!id||parts.some(p=>p.id===id))&&f.keyframes.every(k=>k.frame>=1&&NUMERIC.every(n=>Number.isFinite(k.values[n])));}catch(_e){return false;}}
 window.MotionForgeFacial={DEFAULTS:clone(DEFAULTS),EXPRESSIONS:clone(EXPRESSIONS),VISEMES:VISEMES.slice(),VISEME_VALUES:clone(VISEME_VALUES),createFaceRig,normalizeFaceRig,evaluate,recordKeyframe,applyExpression,applyViseme,applyToParts,validate};
})();