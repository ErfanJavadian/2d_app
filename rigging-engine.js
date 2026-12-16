/* MotionForge 2D Rigging Engine 1.0 — validated hierarchy and rigid attachments */
(() => {
 'use strict';
 const clone=v=>JSON.parse(JSON.stringify(v)),uid=()=> 'bone-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
 const n=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d,rot=(x,y,a)=>({x:x*Math.cos(a)-y*Math.sin(a),y:x*Math.sin(a)+y*Math.cos(a)});
 function normalizeRig(raw){if(!raw||typeof raw!=='object')return null;const src=Array.isArray(raw.bones)?raw.bones:[];if(src.length>256)throw Error('Rig exceeds 256 bones');const seen=new Set(),bones=src.map((b,i)=>{const id=typeof b.id==='string'&&b.id?b.id:uid();if(seen.has(id))throw Error('Duplicate bone id');seen.add(id);const keys=Array.isArray(b.keyframes)?b.keyframes.filter(k=>k&&Number.isFinite(Number(k.frame))&&Number(k.frame)>=1).map(k=>({frame:Math.floor(Number(k.frame)),values:{x:n(k.values?.x,b.x),y:n(k.values?.y,b.y),angle:n(k.values?.angle,b.angle),length:Math.max(0,Math.min(2000,n(k.values?.length,b.length)))},easing:['linear','hold','ease-in','ease-out','ease-in-out'].includes(k.easing)?k.easing:'linear'})).sort((a,b)=>a.frame-b.frame):[];return{id,name:typeof b.name==='string'?b.name.slice(0,48):'Bone '+(i+1),parentId:typeof b.parentId==='string'?b.parentId:null,x:n(b.x),y:n(b.y),length:Math.max(0,Math.min(2000,n(b.length,40))),angle:n(b.angle),visible:b.visible!==false,keyframes:keys};});const ids=new Set(bones.map(b=>b.id));bones.forEach(b=>{if(b.parentId&&!ids.has(b.parentId))throw Error('Bone parent does not exist');if(b.parentId===b.id)throw Error('Bone cannot parent itself');});const map=new Map(bones.map(b=>[b.id,b])),marks=new Map();function visit(b){const m=marks.get(b.id)||0;if(m===1)throw Error('Bone hierarchy cycle detected');if(m===2)return;marks.set(b.id,1);if(b.parentId)visit(map.get(b.parentId));marks.set(b.id,2);}bones.forEach(visit);const bindings={};if(raw.bindings&&typeof raw.bindings==='object')Object.entries(raw.bindings).forEach(([p,b])=>{if(ids.has(b)&&typeof p==='string')bindings[p]=b;});return{version:1,bones,bindings};}
 function createRig(){const b=(name,parentId,x,y,length,angle)=>({id:uid(),name,parentId,x,y,length,angle,visible:true});const hips=b('Hips',null,150,220,35,-90),spine=b('Spine',hips.id,0,0,75,0),neck=b('Neck',spine.id,0,0,18,0),head=b('Head',neck.id,0,0,38,0),lu=b('Left upper arm',spine.id,-35,8,48,210),lf=b('Left forearm',lu.id,0,0,42,18),ru=b('Right upper arm',spine.id,35,8,48,150),rf=b('Right forearm',ru.id,0,0,42,-18),ll=b('Left thigh',hips.id,-12,0,58,210),ls=b('Left shin',ll.id,0,0,54,-8),rl=b('Right thigh',hips.id,12,0,58,150),rs=b('Right shin',rl.id,0,0,54,8);return normalizeRig({bones:[hips,spine,neck,head,lu,lf,ru,rf,ll,ls,rl,rs],bindings:{}});}
 function globals(input){const rig=normalizeRig(input),map=new Map(rig.bones.map(b=>[b.id,b])),out=new Map();function solve(id){if(out.has(id))return out.get(id);const b=map.get(id);let x=b.x,y=b.y,a=b.angle*Math.PI/180;if(b.parentId){const p=solve(b.parentId),o=rot(b.x,b.y,p.angle);x=p.endX+o.x;y=p.endY+o.y;a+=p.angle;}const g={id:b.id,name:b.name,x,y,endX:x+Math.cos(a)*b.length,endY:y+Math.sin(a)*b.length,angle:a,length:b.length};out.set(id,g);return g;}rig.bones.forEach(b=>solve(b.id));return out;}
 function addBone(input,data={}){const rig=normalizeRig(input);if(rig.bones.length>=256)throw Error('Bone limit reached');const parentId=data.parentId||null;if(parentId&&!rig.bones.some(b=>b.id===parentId))throw Error('Invalid parent bone');const bone={id:uid(),name:String(data.name||'New bone').slice(0,48),parentId,x:n(data.x),y:n(data.y),length:Math.max(0,Math.min(2000,n(data.length,40))),angle:n(data.angle),visible:true};rig.bones.push(bone);return{rig,bone};}
 function setParent(input,boneId,parentId){const rig=normalizeRig(input),bone=rig.bones.find(b=>b.id===boneId);if(!bone)throw Error('Bone not found');if(parentId===boneId)throw Error('Bone cannot parent itself');if(parentId&&!rig.bones.some(b=>b.id===parentId))throw Error('Parent not found');bone.parentId=parentId||null;return normalizeRig(rig);}
 function bindPart(input,part,boneId){const rig=normalizeRig(input);if(!rig.bones.some(b=>b.id===boneId))throw Error('Bone not found');const g=globals(rig).get(boneId),center={x:part.x+part.w/2,y:part.y+part.h/2},offset=rot(center.x-g.x,center.y-g.y,-g.angle);rig.bindings[part.id]=boneId;return{rig,attachment:{x:offset.x,y:offset.y,rotation:(part.rotation||0)-g.angle*180/Math.PI}};}
 function unbindPart(input,partId){const rig=normalizeRig(input);delete rig.bindings[partId];return rig;}
 function transformPart(part,rig,attachments={}){const boneId=rig?.bindings?.[part.id];if(!boneId)return{...part};const g=globals(rig).get(boneId),a=attachments[part.id];if(!g||!a)return{...part};const o=rot(a.x,a.y,g.angle),cx=g.x+o.x,cy=g.y+o.y;return{...part,x:cx-part.w/2,y:cy-part.h/2,rotation:g.angle*180/Math.PI+a.rotation};}

 function solveTwoBoneIK(input,rootBoneId,endBoneId,targetX,targetY,bendDirection=1){
  const rig=normalizeRig(input),root=rig.bones.find(b=>b.id===rootBoneId),end=rig.bones.find(b=>b.id===endBoneId);
  if(!root||!end)throw Error('IK bone not found');
  if(end.parentId!==root.id)throw Error('IK requires a direct two-bone parent-child chain');
  if(root.length<=0||end.length<=0)throw Error('IK bones must have positive lengths');
  const tx=Number(targetX),ty=Number(targetY);if(!Number.isFinite(tx)||!Number.isFinite(ty))throw Error('IK target must be finite');
  const before=globals(rig),origin=before.get(root.id),parentAngle=root.parentId?before.get(root.parentId).angle:0;
  const dx=tx-origin.x,dy=ty-origin.y,requested=Math.hypot(dx,dy),l1=root.length,l2=end.length;
  const minReach=Math.abs(l1-l2)+1e-7,maxReach=l1+l2-1e-7;
  const distance=Math.max(minReach,Math.min(maxReach,requested));
  const direction=requested>1e-9?Math.atan2(dy,dx):parentAngle+root.angle*Math.PI/180;
  const solvedX=origin.x+Math.cos(direction)*distance,solvedY=origin.y+Math.sin(direction)*distance;
  const cosine=Math.max(-1,Math.min(1,(distance*distance-l1*l1-l2*l2)/(2*l1*l2)));
  const elbow=(bendDirection<0?-1:1)*Math.acos(cosine);
  const shoulder=direction-Math.atan2(l2*Math.sin(elbow),l1+l2*Math.cos(elbow));
  root.angle=(shoulder-parentAngle)*180/Math.PI;
  end.angle=elbow*180/Math.PI;
  const solved=normalizeRig(rig);
  return{rig:solved,reachable:requested>=minReach&&requested<=maxReach,requestedTarget:{x:tx,y:ty},solvedTarget:{x:solvedX,y:solvedY},distance,elbowAngle:end.angle,rootAngle:root.angle};
 }
 function evaluateRig(input,frame=1){
  const rig=normalizeRig(input),f=Math.max(1,Number(frame)||1);
  rig.bones.forEach(b=>{
   const keys=b.keyframes||[];if(!keys.length)return;
   const base={frame:1,values:{x:b.x,y:b.y,angle:b.angle,length:b.length},easing:'linear'};
   const all=keys.some(k=>k.frame===1)?keys:[base,...keys];
   let left=all[0],right=all[all.length-1];
   for(const k of all){if(k.frame<=f)left=k;if(k.frame>=f){right=k;break;}}
   const span=right.frame-left.frame,t=span?Math.max(0,Math.min(1,(f-left.frame)/span)):0;
   const ease=v=>left.easing==='hold'?0:left.easing==='ease-in'?v*v:left.easing==='ease-out'?1-(1-v)*(1-v):left.easing==='ease-in-out'?(v<.5?2*v*v:1-Math.pow(-2*v+2,2)/2):v;
   const q=ease(t),a=left.values,z=right.values;
   for(const prop of ['x','y','length'])b[prop]=n(a[prop],b[prop])+(n(z[prop],a[prop])-n(a[prop],b[prop]))*q;
   const delta=((n(z.angle,a.angle)-n(a.angle,b.angle)+540)%360)-180;
   b.angle=n(a.angle,b.angle)+delta*q;
  });
  return normalizeRig(rig);
 }
 function recordBoneKeyframe(input,boneId,frame,poseValues=null,baseValues=null){
  const rig=normalizeRig(input),bone=rig.bones.find(b=>b.id===boneId);if(!bone)throw Error('Bone not found');
  const f=Math.max(1,Math.floor(Number(frame)||1));
  const base=baseValues||bone;
  if(!bone.keyframes.some(k=>k.frame===1))bone.keyframes.push({frame:1,values:{x:n(base.x,bone.x),y:n(base.y,bone.y),angle:n(base.angle,bone.angle),length:Math.max(0,Math.min(2000,n(base.length,bone.length)))},easing:'linear'});
  const source=poseValues||bone,values={x:n(source.x,bone.x),y:n(source.y,bone.y),angle:n(source.angle,bone.angle),length:Math.max(0,Math.min(2000,n(source.length,bone.length)))},existing=bone.keyframes.find(k=>k.frame===f);
  if(existing)existing.values=values;else bone.keyframes.push({frame:f,values,easing:'linear'});
  bone.keyframes.sort((a,b)=>a.frame-b.frame);return normalizeRig(rig);
 }
 function removeBoneKeyframe(input,boneId,frame){
  const rig=normalizeRig(input),bone=rig.bones.find(b=>b.id===boneId);if(!bone)throw Error('Bone not found');
  const f=Number(frame);if(f===1)return rig;bone.keyframes=bone.keyframes.filter(k=>k.frame!==f);return normalizeRig(rig);
 }
 function moveBoneKeyframe(input,boneId,fromFrame,toFrame){
  const rig=normalizeRig(input),bone=rig.bones.find(b=>b.id===boneId);if(!bone)throw Error('Bone not found');
  const from=Math.max(1,Math.floor(Number(fromFrame)||1)),to=Math.max(1,Math.floor(Number(toFrame)||1));
  if(from===1||from===to||bone.keyframes.some(k=>k.frame===to))return rig;
  const key=bone.keyframes.find(k=>k.frame===from);if(key){key.frame=to;bone.keyframes.sort((a,b)=>a.frame-b.frame);}return normalizeRig(rig);
 }
 function validate(input){try{normalizeRig(input);return true;}catch(_e){return false;}}
 window.MotionForgeRigging={normalizeRig,createRig,globals,addBone,setParent,bindPart,unbindPart,transformPart,solveTwoBoneIK,evaluateRig,recordBoneKeyframe,removeBoneKeyframe,moveBoneKeyframe,validate};
})();