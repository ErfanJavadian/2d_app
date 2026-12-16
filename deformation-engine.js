/* MotionForge 2D Segmented Deformation Engine 1.0
 * Rigid vector-segment articulation for visible elbows and knees.
 * This is segment-based deformation, not weighted mesh skinning.
 */
(() => {
 'use strict';
 const Rig=window.MotionForgeRigging;
 const clone=v=>JSON.parse(JSON.stringify(v));
 const uid=()=> 'deform-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
 const n=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;
 const segmentSpecs=[
  {bone:'Left thigh',name:'Left thigh segment',role:'upper-leg',thickness:27,fill:'#34445f',order:1,overlap:8},
  {bone:'Left shin',name:'Left shin segment',role:'lower-leg',thickness:23,fill:'#34445f',order:2,overlap:8},
  {bone:'Right thigh',name:'Right thigh segment',role:'upper-leg',thickness:27,fill:'#34445f',order:4,overlap:8},
  {bone:'Right shin',name:'Right shin segment',role:'lower-leg',thickness:23,fill:'#34445f',order:5,overlap:8},
  {bone:'Left upper arm',name:'Left upper arm segment',role:'upper-arm',thickness:24,fill:'#f2c7a5',order:20,overlap:8},
  {bone:'Left forearm',name:'Left forearm segment',role:'lower-arm',thickness:22,fill:'#f2c7a5',order:21,overlap:8},
  {bone:'Right upper arm',name:'Right upper arm segment',role:'upper-arm',thickness:24,fill:'#f2c7a5',order:23,overlap:8},
  {bone:'Right forearm',name:'Right forearm segment',role:'lower-arm',thickness:22,fill:'#f2c7a5',order:24,overlap:8}
 ];
 const jointSpecs=[
  {bone:'Left upper arm',name:'Left elbow joint',role:'elbow',radius:12,fill:'#edbb99',order:22},
  {bone:'Right upper arm',name:'Right elbow joint',role:'elbow',radius:12,fill:'#edbb99',order:25},
  {bone:'Left thigh',name:'Left knee joint',role:'knee',radius:13,fill:'#34445f',order:3},
  {bone:'Right thigh',name:'Right knee joint',role:'knee',radius:13,fill:'#34445f',order:6}
 ];
 function normalizeMetadata(raw,parts,rig){
  if(!raw||typeof raw!=='object'||!rig)return null;
  const partIds=new Set((Array.isArray(parts)?parts:[]).map(p=>p.id));
  const boneIds=new Set(rig.bones.map(b=>b.id));
  const clean=(list,kind)=>Array.isArray(list)?list.slice(0,128).filter(x=>x&&partIds.has(x.partId)&&boneIds.has(x.boneId)).map(x=>kind==='segment'
   ?{partId:x.partId,boneId:x.boneId,role:String(x.role||'segment').slice(0,32),thickness:Math.max(1,Math.min(128,n(x.thickness,20))),overlap:Math.max(0,Math.min(32,n(x.overlap,6)))}
   :{partId:x.partId,boneId:x.boneId,role:String(x.role||'joint').slice(0,32),radius:Math.max(1,Math.min(64,n(x.radius,10))) }):[];
  return {version:1,segments:clean(raw.segments,'segment'),joints:clean(raw.joints,'joint')};
 }
 function segmentPart(bone,rig,spec){
  const g=Rig.globals(rig).get(bone.id);
  if(!g||g.length<=0)throw Error('Cannot create a segment for a zero-length bone: '+bone.name);
  const angle=Math.atan2(g.endY-g.y,g.endX-g.x)*180/Math.PI;
  const visualLength=g.length+spec.overlap*2,cx=(g.x+g.endX)/2,cy=(g.y+g.endY)/2;
  const id=uid();
  return {id,name:spec.name,type:'rect',x:cx-spec.thickness/2,y:cy-visualLength/2,w:spec.thickness,h:visualLength,
   fill:spec.fill,stroke:'#342d38',width:2,rotation:angle-90,cornerRadius:spec.thickness/2,
   opacity:1,visible:true,order:spec.order};
 }
 function jointPart(bone,rig,spec){
  const g=Rig.globals(rig).get(bone.id);if(!g)throw Error('Joint bone not found: '+bone.name);
  const id=uid(),d=spec.radius*2;
  return {id,name:spec.name,type:'ellipse',x:g.endX-spec.radius,y:g.endY-spec.radius,w:d,h:d,
   fill:spec.fill,stroke:'#342d38',width:2,rotation:0,opacity:1,visible:true,order:spec.order};
 }
 function segmentCharacter(input){
  if(!input||!Array.isArray(input.parts))throw Error('Character asset is invalid');
  const asset=clone(input),rig=Rig.normalizeRig(asset.rig||Rig.createRig());
  const previous=normalizeMetadata(asset.deformation,asset.parts,rig);
  const generated=new Set([...(previous?.segments||[]),...(previous?.joints||[])].map(x=>x.partId));
  const legacyNames=new Set(['left arm','right arm','left leg','right leg']);
  const removed=new Set();
  const parts=asset.parts.filter(p=>{
   const name=String(p.name||'').trim().toLowerCase();
   const remove=generated.has(p.id)||legacyNames.has(name);
   if(remove)removed.add(p.id);
   return !remove;
  });
  let nextRig=rig,attachments={...(asset.attachments||{})};
  removed.forEach(id=>{nextRig=Rig.unbindPart(nextRig,id);delete attachments[id];});
  const bones=new Map(nextRig.bones.map(b=>[b.name,b]));
  const segments=[],joints=[],created=[];
  segmentSpecs.forEach(spec=>{
   const bone=bones.get(spec.bone);if(!bone)throw Error('Required bone missing: '+spec.bone);
   const part=segmentPart(bone,nextRig,spec),bound=Rig.bindPart(nextRig,part,bone.id);
   nextRig=bound.rig;attachments[part.id]=bound.attachment;parts.push(part);created.push(part);
   segments.push({partId:part.id,boneId:bone.id,role:spec.role,thickness:spec.thickness,overlap:spec.overlap});
  });
  jointSpecs.forEach(spec=>{
   const bone=bones.get(spec.bone);if(!bone)throw Error('Required joint bone missing: '+spec.bone);
   const part=jointPart(bone,nextRig,spec),bound=Rig.bindPart(nextRig,part,bone.id);
   nextRig=bound.rig;attachments[part.id]=bound.attachment;parts.push(part);created.push(part);
   joints.push({partId:part.id,boneId:bone.id,role:spec.role,radius:spec.radius});
  });
  return {...asset,rig:nextRig,parts,attachments,deformation:{version:1,segments,joints}};
 }
 function evaluate(asset,frame=1){
  if(!asset||!Array.isArray(asset.parts))throw Error('Character asset is invalid');
  const rig=asset.rig?Rig.evaluateRig(asset.rig,frame):null,attachments=asset.attachments||{};
  const meta=rig?normalizeMetadata(asset.deformation,asset.parts,rig):null;
  const segmentMap=new Map((meta?.segments||[]).map(x=>[x.partId,x])),jointMap=new Map((meta?.joints||[]).map(x=>[x.partId,x]));
  const globals=rig?Rig.globals(rig):new Map();
  const parts=asset.parts.map(part=>{
   const segment=segmentMap.get(part.id),joint=jointMap.get(part.id);
   if(segment&&rig){
    const bone=rig.bones.find(b=>b.id===segment.boneId),g=globals.get(segment.boneId);
    if(bone&&g){
     const length=Math.max(1,bone.length+segment.overlap*2),thickness=segment.thickness;
     const cx=(g.x+g.endX)/2,cy=(g.y+g.endY)/2;
     return {...clone(part),x:cx-thickness/2,y:cy-length/2,w:thickness,h:length,rotation:g.angle*180/Math.PI-90,cornerRadius:thickness/2};
    }
   }
   if(joint&&rig){
    const g=globals.get(joint.boneId);
    if(g){const d=joint.radius*2;return {...clone(part),x:g.endX-joint.radius,y:g.endY-joint.radius,w:d,h:d};}
   }
   return rig&&attachments[part.id]?Rig.transformPart(part,rig,attachments):clone(part);
  });
  return {frame:Math.max(1,Math.floor(n(frame,1))),rig,parts,segmentCount:meta?.segments.length||0,jointCount:meta?.joints.length||0};
 }
 function validate(asset){
  try{
   if(!asset||!Array.isArray(asset.parts)||!asset.rig)return false;
   const rig=Rig.normalizeRig(asset.rig),meta=normalizeMetadata(asset.deformation,asset.parts,rig);
   if(!meta)return false;
   const bindings=rig.bindings||{};
   return meta.segments.every(s=>bindings[s.partId]===s.boneId)&&meta.joints.every(j=>bindings[j.partId]===j.boneId);
  }catch(_e){return false;}
 }
 window.MotionForgeDeformation={normalizeMetadata,segmentCharacter,evaluate,validate,segmentSpecs:clone(segmentSpecs),jointSpecs:clone(jointSpecs)};
})();
