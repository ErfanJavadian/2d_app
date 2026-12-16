/* MotionForge 2D Character Studio 1.0
 * Editable vector-part character assets. Parts remain independent objects on insertion.
 */
(() => {
 'use strict';
 const clone=v=>JSON.parse(JSON.stringify(v));
 const makeId=()=> 'char-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
 const partId=()=> 'part-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
 const defaults=()=>[
  {name:'Body',type:'rect',x:112,y:112,w:76,h:105,fill:'#6f72d8',stroke:'#342d38',width:3,order:10},
  {name:'Head',type:'ellipse',x:105,y:18,w:90,h:86,fill:'#f2c7a5',stroke:'#342d38',width:3,order:30},
  {name:'Hair',type:'ellipse',x:105,y:8,w:90,h:42,fill:'#49352f',stroke:'#342d38',width:3,order:31},
  {name:'Left eye',type:'ellipse',x:126,y:46,w:15,h:19,fill:'#ffffff',stroke:'#342d38',width:1.5,order:32},
  {name:'Right eye',type:'ellipse',x:160,y:46,w:15,h:19,fill:'#ffffff',stroke:'#342d38',width:1.5,order:33},
  {name:'Left pupil',type:'ellipse',x:130,y:51,w:7,h:10,fill:'#29252e',stroke:'#29252e',width:0,order:34},
  {name:'Right pupil',type:'ellipse',x:164,y:51,w:7,h:10,fill:'#29252e',stroke:'#29252e',width:0,order:35},
  {name:'Left eyebrow',type:'rect',x:125,y:39,w:17,h:4,fill:'#49352f',stroke:'#49352f',width:0,order:36},
  {name:'Right eyebrow',type:'rect',x:159,y:39,w:17,h:4,fill:'#49352f',stroke:'#49352f',width:0,order:37},
  {name:'Mouth',type:'rect',x:142,y:82,w:18,h:4,fill:'#a84d5a',stroke:'#a84d5a',width:1,order:38}
 ].map((p,i)=>({...p,id:partId(),rotation:p.rotation||0,opacity:1,visible:true,order:Number.isFinite(p.order)?p.order:i}));
 function cleanPart(p,i){
  const n=v=>Number.isFinite(Number(v))?Number(v):0;
  return {id:typeof p.id==='string'?p.id:partId(),name:typeof p.name==='string'?p.name.slice(0,48):'Part '+(i+1),
   type:p.type==='rect'?'rect':'ellipse',x:n(p.x),y:n(p.y),w:Math.max(1,n(p.w)),h:Math.max(1,n(p.h)),
   fill:typeof p.fill==='string'?p.fill:'#8b7cff',stroke:typeof p.stroke==='string'?p.stroke:'#342d38',
   width:Math.max(0,Math.min(32,n(p.width??2))),rotation:n(p.rotation),opacity:Math.max(0,Math.min(1,n(p.opacity??1))),
   visible:p.visible!==false,order:Number.isFinite(Number(p.order))?Number(p.order):i,cornerRadius:Math.max(0,Math.min(128,n(p.cornerRadius??0)))};
 }
 function cleanAsset(a){
  if(!a||a.type!=='character'||!Array.isArray(a.parts))return null;
  return {id:typeof a.id==='string'?a.id:makeId(),type:'character',name:typeof a.name==='string'?a.name.slice(0,80):'Character',
   width:Math.max(1,Math.min(2000,Number(a.width)||300)),height:Math.max(1,Math.min(2000,Number(a.height)||360)),
   parts:a.parts.slice(0,200).map(cleanPart),faceBase:Array.isArray(a.faceBase)?a.faceBase.slice(0,40).map(cleanPart):a.parts.filter(p=>/eye|mouth/i.test(p.name||'')).map(cleanPart),expression:['neutral','happy','sad','angry','surprised','blink'].includes(a.expression)?a.expression:'neutral',faceRig:window.MotionForgeFacial.normalizeFaceRig(a.faceRig,a.parts.slice(0,200).map(cleanPart)),rig:a.rig?window.MotionForgeRigging.normalizeRig(a.rig):null,attachments:a.attachments&&typeof a.attachments==='object'?clone(a.attachments):{},deformation:a.deformation?window.MotionForgeDeformation.normalizeMetadata(a.deformation,a.parts,a.rig?window.MotionForgeRigging.normalizeRig(a.rig):null):null};
 }
 function createTemplateAsset(){
  const parts=defaults(),asset={id:makeId(),type:'character',name:'New Character',width:300,height:360,parts,faceBase:parts.filter(p=>/eye|mouth/i.test(p.name)),expression:'neutral',faceRig:window.MotionForgeFacial.createFaceRig(parts),rig:window.MotionForgeRigging.createRig(),attachments:{}};
  const find=name=>asset.rig.bones.find(b=>b.name===name)?.id;
  parts.forEach(p=>{const n=p.name.toLowerCase();let target=null;if(/head|hair|eye|pupil|brow|mouth/.test(n))target=find('Head');else if(/body|torso/.test(n))target=find('Spine');if(target){const result=window.MotionForgeRigging.bindPart(asset.rig,p,target);asset.rig=result.rig;asset.attachments[p.id]=result.attachment;}});
  return window.MotionForgeDeformation.segmentCharacter(asset);
 }
 function init(options){
  const root=document.getElementById('characterStudio');if(!root)return null;
  let assets=(options.getAssets?.()||[]).map(cleanAsset).filter(Boolean),asset=null,selected=null,selectedBone=null,ikTarget={x:220,y:150},currentFrame=1,faceDraft=null;
  root.innerHTML=`
   <div class="character-dialog" role="dialog" aria-modal="true" aria-labelledby="characterTitle">
    <header class="character-head"><div><span class="eyebrow">MOTIONFORGE / ASSET WORKSHOP</span><h2 id="characterTitle">Character Studio</h2></div><button class="character-close" data-action="close" aria-label="Close">×</button></header>
    <div class="character-toolbar"><label>Character library <select data-field="library"><option value="">New character</option></select></label><button data-action="new">New template</button><button data-action="add-ellipse">+ Ellipse part</button><button data-action="add-rect">+ Rect part</button><label class="character-expression-label">Face <select data-field="expression"><option value="neutral">Neutral</option><option value="happy">Happy</option><option value="sad">Sad</option><option value="angry">Angry</option><option value="surprised">Surprised</option><option value="blink">Blink</option></select></label><span class="character-spacer"></span><button class="character-primary" data-action="save">Save asset</button><button class="character-insert" data-action="insert">Insert into canvas</button></div>
    <div class="character-workspace">
     <aside class="character-parts"><div class="character-section-title">BODY PARTS <span data-role="part-count">0</span></div><div class="character-part-list" data-role="parts"></div><button class="character-remove" data-action="remove">Remove selected part</button>
      <section class="rig-panel"><div class="character-section-title">SKELETON / RIG</div><button data-action="create-rig">Create skeleton</button><button data-action="segment-limbs">Build articulated limbs</button><div class="deformation-status" data-role="deformation-status">No segmented limb setup yet.</div><button data-action="add-bone">＋ Add bone</button><div class="rig-bone-list" data-role="bones"></div><label>Bone name<input data-field="bone-name" type="text" maxlength="48"></label><div class="character-number-grid"><label>Local X<input data-field="bone-x" type="number"></label><label>Local Y<input data-field="bone-y" type="number"></label><label>Length<input data-field="bone-length" type="number" min="0"></label><label>Angle °<input data-field="bone-angle" type="number"></label></div><label>Parent bone<select data-field="bone-parent"></select></label><button data-action="bind-part">Bind selected part to bone</button><button data-action="unbind-part">Unbind selected part</button><div class="ik-panel"><div class="character-section-title">INVERSE KINEMATICS / 2-BONE IK</div><label>Upper bone<select data-field="ik-root"></select></label><label>End bone<select data-field="ik-end"></select></label><div class="character-number-grid"><label>Target X<input data-field="ik-x" type="number" step="1"></label><label>Target Y<input data-field="ik-y" type="number" step="1"></label></div><label>Bend direction<select data-field="ik-bend"><option value="1">Positive</option><option value="-1">Negative</option></select></label><button data-action="solve-ik">Solve IK target</button><p class="character-note" data-role="ik-status">Drag the gold target in the preview or enter X/Y, then watch the chain solve.</p></div><div class="skeletal-animation-panel"><div class="character-section-title">SKELETAL ANIMATION / TRACK</div><div class="character-number-grid"><label>Frame<input data-field="pose-frame" type="number" min="1" value="1"></label><label>Selected bone keys<input data-field="pose-key-count" type="text" value="0" readonly></label></div><div class="character-layer-actions"><button data-action="pose-prev">◂ Previous</button><button data-action="pose-next">Next ▸</button></div><button data-action="pose-key">◆ Keyframe selected bone</button><button data-action="pose-key-all">◆ Keyframe full pose</button><div class="pose-key-list" data-role="pose-keys"></div><p class="character-note" data-role="pose-status">Select a bone, pose it, then record a keyframe. Playback follows the main timeline.</p></div><div class="facial-animation-panel"><div class="character-section-title">FACIAL ANIMATION / LIP SYNC</div><div class="character-number-grid"><label>Frame<input data-field="face-frame" type="number" min="1" value="1" readonly></label><label>Face keys<input data-field="face-key-count" type="text" value="0" readonly></label></div><label>Speech viseme<select data-field="face-viseme"><option>REST</option><option>A</option><option>E</option><option>O</option><option>M</option><option>F</option></select></label><button data-action="face-apply-viseme">Apply viseme at current frame</button><div class="face-control-grid"><label>Blink<input data-field="face-blink" type="range" min="0" max="1" step="0.05"></label><label>Brow raise<input data-field="face-brow-raise" type="range" min="-1" max="1" step="0.05"></label><label>Brow tilt<input data-field="face-brow-tilt" type="range" min="-1" max="1" step="0.05"></label><label>Pupil X<input data-field="face-pupil-x" type="range" min="-1" max="1" step="0.05"></label><label>Pupil Y<input data-field="face-pupil-y" type="range" min="-1" max="1" step="0.05"></label><label>Mouth open<input data-field="face-mouth-open" type="range" min="0" max="1" step="0.05"></label><label>Mouth width<input data-field="face-mouth-width" type="range" min="0.5" max="1.6" step="0.05"></label><label>Smile<input data-field="face-smile" type="range" min="-1" max="1" step="0.05"></label></div><button data-action="face-key">◆ Record facial keyframe</button><div class="pose-key-list" data-role="face-keys"></div><p class="character-note" data-role="face-status">Expressions and visemes are keyframed on the main project playhead. Visemes are manual timing cues; audio analysis is not included.</p></div><p class="character-note" data-role="rig-status">Create a skeleton, select a bone, then bind a body part.</p></section>
      <p>Each part is an independent editable vector object. Arrange front-to-back using the arrows.</p></aside>
     <section class="character-preview"><div class="character-preview-top"><span>LIVE PREVIEW</span><span data-role="dimensions">300 × 360</span></div><canvas data-role="preview" width="420" height="480"></canvas><div class="character-preview-foot">Character parts · vector preview</div></section>
     <aside class="character-properties"><div class="character-section-title">PART INSPECTOR</div>
      <label>Part name<input data-field="name" type="text" maxlength="48"></label>
      <label>Shape<select data-field="type"><option value="ellipse">Ellipse</option><option value="rect">Rectangle</option></select></label>
      <div class="character-number-grid"><label>X<input data-field="x" type="number" step="1"></label><label>Y<input data-field="y" type="number" step="1"></label><label>Width<input data-field="w" type="number" min="1"></label><label>Height<input data-field="h" type="number" min="1"></label><label>Rotation °<input data-field="rotation" type="number"></label><label>Stroke px<input data-field="width" type="number" min="0" max="32"></label></div>
      <label>Fill color<input data-field="fill" type="color"></label><label>Outline color<input data-field="stroke" type="color"></label>
      <div class="character-layer-actions"><button data-action="back">Send backward ↓</button><button data-action="front">Bring forward ↑</button></div>
      <label class="character-visibility"><input data-field="visible" type="checkbox"> Visible</label>
      <label>Character name<input data-field="asset-name" type="text" maxlength="80"></label>
      <p class="character-note">Edit layered character artwork, pose connected parts with a skeleton, and solve two-bone IK targets. Advanced deformation and IK animation tracks remain future milestones.</p>
     </aside>
    </div>
   </div>`;
  const $=s=>root.querySelector(s),preview=$('[data-role="preview"]'),ctx=preview.getContext('2d');
  const field=name=>$('[data-field="'+name+'"]');
  const parts=()=>asset?.parts||[];
  const current=()=>parts().find(p=>p.id===selected)||null;
  function refreshLibrary(){
   const select=field('library'),old=asset?.id||'';
   select.innerHTML='<option value="">New character</option>';
   assets.forEach(a=>{const op=document.createElement('option');op.value=a.id;op.textContent=a.name;select.append(op);});
   select.value=assets.some(a=>a.id===old)?old:'';
  }
  function draw(){
   ctx.clearRect(0,0,preview.width,preview.height);ctx.fillStyle='#202431';ctx.fillRect(0,0,preview.width,preview.height);
   const scale=Math.min((preview.width-44)/(asset?.width||300),(preview.height-44)/(asset?.height||360));
   const ox=(preview.width-(asset?.width||300)*scale)/2,oy=(preview.height-(asset?.height||360)*scale)/2;
   const evaluated=asset?.rig?window.MotionForgeDeformation.evaluate(asset,currentFrame):null;
   const rawPreviewParts=evaluated?.parts||parts(),facial=asset?.faceRig?window.MotionForgeFacial.applyToParts(rawPreviewParts,asset.faceRig,currentFrame,faceDraft):{parts:rawPreviewParts},previewParts=facial.parts,poseRig=evaluated?.rig||null;
   ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);
   ctx.strokeStyle='#ffffff18';ctx.lineWidth=1/scale;ctx.strokeRect(0,0,asset?.width||300,asset?.height||360);
   previewParts.filter(p=>p.visible).slice().sort((a,b)=>a.order-b.order).forEach(p=>{
    const cx=p.x+p.w/2,cy=p.y+p.h/2;ctx.save();ctx.translate(cx,cy);ctx.rotate(p.rotation*Math.PI/180);ctx.globalAlpha=p.opacity;
    ctx.fillStyle=p.fill;ctx.strokeStyle=p.stroke;ctx.lineWidth=p.width;
    if(p.type==='rect'){
     ctx.beginPath();
     if(p.cornerRadius>0){
      const x=-p.w/2,y=-p.h/2,w=p.w,h=p.h,r=Math.min(p.cornerRadius,w/2,h/2);
      if(typeof ctx.roundRect==='function')ctx.roundRect(x,y,w,h,r);
      else{ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.arcTo(x+w,y,x+w,y+r,r);ctx.lineTo(x+w,y+h-r);ctx.arcTo(x+w,y+h,x+w-r,y+h,r);ctx.lineTo(x+r,y+h);ctx.arcTo(x,y+h,x,y+h-r,r);ctx.lineTo(x,y+r);ctx.arcTo(x,y,x+r,y,r);ctx.closePath();}
     }else ctx.rect(-p.w/2,-p.h/2,p.w,p.h);
     ctx.fill();if(p.width)ctx.stroke();
    }else{ctx.beginPath();ctx.ellipse(0,0,p.w/2,p.h/2,0,0,Math.PI*2);ctx.fill();if(p.width)ctx.stroke();}
    if(p.id===selected){ctx.globalAlpha=1;ctx.setLineDash([4/scale,3/scale]);ctx.strokeStyle='#a99cff';ctx.lineWidth=1.5/scale;ctx.strokeRect(-p.w/2-3/scale,-p.h/2-3/scale,p.w+6/scale,p.h+6/scale);}
    ctx.restore();
   });
   if(poseRig){const globals=window.MotionForgeRigging.globals(poseRig);globals.forEach((g,bid)=>{const bone=poseRig.bones.find(b=>b.id===bid);if(!bone.visible)return;ctx.beginPath();ctx.moveTo(g.x,g.y);ctx.lineTo(g.endX,g.endY);ctx.lineWidth=(bid===selectedBone?5:3)/scale;ctx.strokeStyle=bid===selectedBone?'#ffe08a':'#77d8ff';ctx.stroke();ctx.beginPath();ctx.arc(g.x,g.y,(bid===selectedBone?6:4)/scale,0,Math.PI*2);ctx.fillStyle=bid===selectedBone?'#ffe08a':'#77d8ff';ctx.fill();ctx.beginPath();ctx.arc(g.endX,g.endY,3/scale,0,Math.PI*2);ctx.fill();});}
   if(ikTarget){ctx.save();ctx.strokeStyle='#ffcb70';ctx.fillStyle='#ffcb70';ctx.lineWidth=2/scale;ctx.beginPath();ctx.arc(ikTarget.x,ikTarget.y,7/scale,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(ikTarget.x-11/scale,ikTarget.y);ctx.lineTo(ikTarget.x+11/scale,ikTarget.y);ctx.moveTo(ikTarget.x,ikTarget.y-11/scale);ctx.lineTo(ikTarget.x,ikTarget.y+11/scale);ctx.stroke();ctx.restore();}
   ctx.restore();$('[data-role="dimensions"]').textContent=(asset?.width||300)+' × '+(asset?.height||360);
  }
  function renderParts(){
   const host=$('[data-role="parts"]');host.innerHTML='';
   parts().slice().sort((a,b)=>b.order-a.order).forEach(p=>{
    const row=document.createElement('div');row.className='character-part'+(p.id===selected?' selected':'');
    const name=document.createElement('button');name.className='character-part-name';name.textContent=p.name;name.addEventListener('click',()=>{selected=p.id;render();});
    const type=document.createElement('span');type.textContent=p.type==='rect'?'▰':'●';type.className='character-part-type';
    row.append(type,name);host.append(row);
   });
   $('[data-role="part-count"]').textContent=String(parts().length);
  }
  function renderInspector(){
   const p=current();
   const driven=!!(p&&asset?.deformation&&[...asset.deformation.segments,...asset.deformation.joints].some(x=>x.partId===p.id));['name','type','x','y','w','h','rotation','width','fill','stroke','visible'].forEach(k=>{const el=field(k);el.disabled=!p||(driven&&['x','y','w','h','rotation','type'].includes(k));if(!p)return;if(k==='visible')el.checked=p.visible;else el.value=p[k];});
   field('asset-name').value=asset?.name||'';field('asset-name').disabled=!asset;
   $('[data-action="remove"]').disabled=!p;
   $('[data-action="back"]').disabled=!p; $('[data-action="front"]').disabled=!p;
  }
  function autoBind(asset){
   if(!asset.rig)asset.rig=window.MotionForgeRigging.createRig();
   asset.attachments=asset.attachments||{};
   const find=name=>asset.rig.bones.find(b=>b.name===name)?.id;
   asset.parts.forEach(p=>{
    if(asset.rig.bindings?.[p.id])return;
    const n=p.name.toLowerCase();let target=null;
    if(/head|hair|eye|pupil|brow|mouth/.test(n))target=find('Head');
    else if(/body|torso/.test(n))target=find('Spine');
    else if(/left.*forearm/.test(n))target=find('Left forearm');
    else if(/right.*forearm/.test(n))target=find('Right forearm');
    else if(/left.*upper arm|left.*arm|arm.*left/.test(n))target=find('Left upper arm');
    else if(/right.*upper arm|right.*arm|arm.*right/.test(n))target=find('Right upper arm');
    else if(/left.*shin/.test(n))target=find('Left shin');
    else if(/right.*shin/.test(n))target=find('Right shin');
    else if(/left.*thigh|left.*leg|leg.*left/.test(n))target=find('Left thigh');
    else if(/right.*thigh|right.*leg|leg.*right/.test(n))target=find('Right thigh');
    if(target){const result=window.MotionForgeRigging.bindPart(asset.rig,p,target);asset.rig=result.rig;asset.attachments[p.id]=result.attachment;}
   });
   return asset;
  }
  function solveIK(){if(!asset?.rig)return false;try{ikTarget={x:Number(field('ik-x').value),y:Number(field('ik-y').value)};const baseRig=window.MotionForgeRigging.evaluateRig(asset.rig,1),frameRig=window.MotionForgeRigging.evaluateRig(asset.rig,currentFrame),result=window.MotionForgeRigging.solveTwoBoneIK(frameRig,field('ik-root').value,field('ik-end').value,ikTarget.x,ikTarget.y,Number(field('ik-bend').value));asset.rig=result.rig;const rootId=field('ik-root').value,endId=field('ik-end').value,root=asset.rig.bones.find(b=>b.id===rootId),end=asset.rig.bones.find(b=>b.id===endId),baseRoot=baseRig.bones.find(b=>b.id===rootId),baseEnd=baseRig.bones.find(b=>b.id===endId);if(root)asset.rig=window.MotionForgeRigging.recordBoneKeyframe(asset.rig,root.id,currentFrame,{x:root.x,y:root.y,angle:root.angle,length:root.length},baseRoot);if(end)asset.rig=window.MotionForgeRigging.recordBoneKeyframe(asset.rig,end.id,currentFrame,{x:end.x,y:end.y,angle:end.angle,length:end.length},baseEnd);persistAssets();$('[data-role="ik-status"]').textContent=result.reachable?'Target reached. IK pose auto-keyed at frame '+currentFrame+'.':'Target is outside reach; nearest reachable IK pose auto-keyed at frame '+currentFrame+'.';renderPoseTrack();draw();return true;}catch(err){$('[data-role="ik-status"]').textContent=err.message;return false;}}
  function moveIKTarget(event){const rect=preview.getBoundingClientRect(),px=(event.clientX-rect.left)*preview.width/rect.width,py=(event.clientY-rect.top)*preview.height/rect.height,scale=Math.min((preview.width-44)/(asset?.width||300),(preview.height-44)/(asset?.height||360)),ox=(preview.width-(asset?.width||300)*scale)/2,oy=(preview.height-(asset?.height||360)*scale)/2;ikTarget={x:Math.max(0,Math.min(asset?.width||300,(px-ox)/scale)),y:Math.max(0,Math.min(asset?.height||360,(py-oy)/scale))};field('ik-x').value=ikTarget.x.toFixed(1);field('ik-y').value=ikTarget.y.toFixed(1);solveIK();}
  function renderRig(){const host=$('[data-role="bones"]');host.innerHTML='';const rig=asset?.rig;if(!rig){host.textContent='No skeleton yet.';$('[data-action="solve-ik"]').disabled=true;return;}rig.bones.forEach(b=>{const row=document.createElement('button');row.className='rig-bone'+(b.id===selectedBone?' selected':'');row.textContent=(b.parentId?'↳ ':'● ')+b.name;row.addEventListener('click',()=>{selectedBone=b.id;render();});host.append(row);});const bone=window.MotionForgeRigging.evaluateRig(rig,currentFrame).bones.find(b=>b.id===selectedBone);const parent=field('bone-parent');parent.innerHTML='<option value="">Root bone</option>';rig.bones.filter(b=>b.id!==selectedBone).forEach(b=>{const op=document.createElement('option');op.value=b.id;op.textContent=b.name;parent.append(op);});['name','x','y','length','angle'].forEach(k=>{const el=field('bone-'+k);el.disabled=!bone;if(bone)el.value=k==='name'?bone.name:bone[k];});parent.disabled=!bone;if(bone)parent.value=bone.parentId||'';$('[data-action="bind-part"]').disabled=!bone||!current();$('[data-action="unbind-part"]').disabled=!current()||!asset?.rig?.bindings?.[selected];const rootSelect=field('ik-root'),endSelect=field('ik-end'),oldRoot=rootSelect.value,oldEnd=endSelect.value;[rootSelect,endSelect].forEach(select=>{select.innerHTML='';rig.bones.forEach(b=>{const op=document.createElement('option');op.value=b.id;op.textContent=b.name;select.append(op);});});const defaultRoot=rig.bones.find(b=>b.name==='Left upper arm'&&rig.bones.some(c=>c.parentId===b.id))||rig.bones.find(b=>rig.bones.some(c=>c.parentId===b.id));rootSelect.value=rig.bones.some(b=>b.id===oldRoot)?oldRoot:(defaultRoot?.id||'');const rootBone=rig.bones.find(b=>b.id===rootSelect.value),children=rig.bones.filter(b=>b.parentId===rootBone?.id);endSelect.innerHTML='';children.forEach(b=>{const op=document.createElement('option');op.value=b.id;op.textContent=b.name;endSelect.append(op);});if(!children.some(b=>b.id===oldEnd))endSelect.value=children[0]?.id||'';field('ik-x').value=ikTarget.x;field('ik-y').value=ikTarget.y;$('[data-action="solve-ik"]').disabled=!rootSelect.value||!endSelect.value;$('[data-role="rig-status"]').textContent=bone?(current()?'Selected bone: '+bone.name+' · bind selected part to attach it.':'Selected bone: '+bone.name+' · choose a part to bind.'):'Select or create a bone. Rigid attachments follow parent-child transforms.';const d=asset?.deformation,ds=$('[data-role="deformation-status"]');if(ds)ds.textContent=d?.segments?.length?(d.segments.length+' articulated limb segments · '+d.joints.length+' elbow/knee joints'):'Legacy character: build articulated limbs to separate upper/lower sections.';}
  function renderPoseTrack(){
   const rig=asset?.rig,host=$('[data-role="pose-keys"]'),bone=rig?.bones.find(b=>b.id===selectedBone);
   field('pose-frame').value=currentFrame;field('pose-key-count').value=String(bone?.keyframes?.length||0);host.innerHTML='';
   if(!bone){host.textContent='Select a bone to view its keyframes.';return;}
   (bone.keyframes||[]).forEach(k=>{const b=document.createElement('button');b.className='pose-key';b.textContent='◆ '+k.frame;b.title='Go to frame '+k.frame+' · right-click to remove';b.classList.toggle('active',k.frame===currentFrame);b.addEventListener('click',()=>options.setCurrentFrame?.(k.frame));b.addEventListener('contextmenu',e=>{e.preventDefault();if(k.frame===1)return;asset.rig=window.MotionForgeRigging.removeBoneKeyframe(asset.rig,bone.id,k.frame);persistAssets();render();});host.append(b);});
  }
  function persistAssets(){const clean=cleanAsset(asset);if(!clean)return;const i=assets.findIndex(a=>a.id===clean.id);if(i<0)assets.push(clean);else assets[i]=clean;asset=clean;options.setAssets?.(clone(assets));}
  function setFrame(frame){const nextFrame=Math.max(1,Math.floor(Number(frame)||1));if(nextFrame!==currentFrame)faceDraft=asset?.faceRig?window.MotionForgeFacial.evaluate(asset.faceRig,nextFrame):null;currentFrame=nextFrame;if(asset?.rig){const evaluated=window.MotionForgeRigging.evaluateRig(asset.rig,currentFrame);const selectedPose=evaluated.bones.find(b=>b.id===selectedBone);if(selectedPose){field('bone-x').value=selectedPose.x;field('bone-y').value=selectedPose.y;field('bone-length').value=selectedPose.length;field('bone-angle').value=selectedPose.angle;}}renderPoseTrack();renderFaceControls();renderFaceTrack();draw();}
  function keyPose(all=false){
   if(!asset?.rig)return;let rig=asset.rig;
   const targets=all?rig.bones.map(b=>b.id):[selectedBone].filter(Boolean);
   if(!targets.length)return;
   const evaluated=window.MotionForgeRigging.evaluateRig(rig,currentFrame);targets.forEach(id=>{const p=evaluated.bones.find(b=>b.id===id);if(p)rig=window.MotionForgeRigging.recordBoneKeyframe(rig,id,currentFrame,{x:p.x,y:p.y,angle:p.angle,length:p.length});});
   asset.rig=rig;persistAssets();render();$('[data-role="pose-status"]').textContent=(all?'Full skeleton':'Selected bone')+' keyframe recorded at frame '+currentFrame+'.';
  }
  function render(){renderParts();renderInspector();renderRig();field('expression').value=asset?.expression||'neutral';renderPoseTrack();renderFaceControls();renderFaceTrack();draw();}
  function makeAsset(){return createTemplateAsset();}
  function readFaceDraft(){return {blink:Number(field('face-blink').value),browRaise:Number(field('face-brow-raise').value),browTilt:Number(field('face-brow-tilt').value),pupilX:Number(field('face-pupil-x').value),pupilY:Number(field('face-pupil-y').value),mouthOpen:Number(field('face-mouth-open').value),mouthWidth:Number(field('face-mouth-width').value),smile:Number(field('face-smile').value),viseme:field('face-viseme').value};}
  function syncFaceDraft(){const v=faceDraft||window.MotionForgeFacial.evaluate(asset?.faceRig,currentFrame);if(!v)return;const map={'face-blink':'blink','face-brow-raise':'browRaise','face-brow-tilt':'browTilt','face-pupil-x':'pupilX','face-pupil-y':'pupilY','face-mouth-open':'mouthOpen','face-mouth-width':'mouthWidth','face-smile':'smile'};Object.entries(map).forEach(([f,k])=>{field(f).value=v[k];});field('face-viseme').value=v.viseme;field('face-frame').value=currentFrame;field('face-key-count').value=String(asset?.faceRig?.keyframes?.length||0);}
  function renderFaceControls(){if(!asset)return;faceDraft=faceDraft||window.MotionForgeFacial.evaluate(asset.faceRig,currentFrame);syncFaceDraft();}
  function renderFaceTrack(){const host=$('[data-role="face-keys"]');if(!host)return;host.innerHTML='';(asset?.faceRig?.keyframes||[]).forEach(k=>{const b=document.createElement('button');b.className='pose-key'+(k.frame===currentFrame?' active':'');b.textContent='◆ '+k.frame;b.title='Facial keyframe at frame '+k.frame;b.addEventListener('click',()=>options.setCurrentFrame?.(k.frame));host.append(b);});}
  function recordFaceKeyframe(){if(!asset)return;faceDraft=readFaceDraft();asset.faceRig=window.MotionForgeFacial.recordKeyframe(asset.faceRig,currentFrame,faceDraft);persistAssets();renderFaceTrack();syncFaceDraft();draw();$('[data-role="face-status"]').textContent='Facial keyframe recorded at frame '+currentFrame+'.';}
  function applyExpression(value){if(!asset)return;asset.expression=value;faceDraft=clone(window.MotionForgeFacial.EXPRESSIONS[value]||window.MotionForgeFacial.DEFAULTS);asset.faceRig=window.MotionForgeFacial.recordKeyframe(asset.faceRig,currentFrame,faceDraft);field('expression').value=value;persistAssets();renderFaceControls();renderFaceTrack();draw();$('[data-role="face-status"]').textContent=value+' expression applied and keyed at frame '+currentFrame+'.';}
  function applyViseme(){if(!asset)return;const name=field('face-viseme').value,values={...readFaceDraft(),...(window.MotionForgeFacial.VISEME_VALUES[name]||{}),viseme:name};faceDraft=values;asset.faceRig=window.MotionForgeFacial.recordKeyframe(asset.faceRig,currentFrame,values);persistAssets();renderFaceControls();renderFaceTrack();draw();$('[data-role="face-status"]').textContent='Viseme '+name+' applied at frame '+currentFrame+'.';}
  function addPart(type){
   if(!asset)asset=makeAsset();
   const n=parts().length,p={id:partId(),name:(type==='rect'?'Rectangle ':'Ellipse ')+(n+1),type,x:115+(n%4)*8,y:120+(n%5)*8,w:70,h:70,fill:'#8b7cff',stroke:'#342d38',width:2,rotation:0,opacity:1,visible:true,order:n};
   asset.parts.push(p);selected=p.id;render();
  }
  function save(){
   if(!asset)return;
   asset.name=field('asset-name').value.trim()||'Character';
   const clean=cleanAsset(asset);if(!clean)return;
   const i=assets.findIndex(a=>a.id===clean.id);if(i<0)assets.push(clean);else assets[i]=clean;
   asset=clean;options.setAssets?.(clone(assets));refreshLibrary();field('library').value=asset.id;render();
   options.onSave?.(clone(assets)); 
  }
  function insert(){
   if(!asset||!parts().length)return;
   save();
   const evaluated=window.MotionForgeDeformation.evaluate(asset,currentFrame);
   options.onInsert?.({...clone(asset),parts:clone(evaluated.parts),insertedFrame:currentFrame});
   close();
  }
  function close(){root.classList.remove('open');root.setAttribute('aria-hidden','true');}
  function open(){root.classList.add('open');root.setAttribute('aria-hidden','false');if(!asset)asset=assets[0]?clone(assets[0]):makeAsset();faceDraft=window.MotionForgeFacial.evaluate(asset.faceRig,currentFrame);selected=asset.parts[0]?.id||null;selectedBone=asset.rig?.bones[0]?.id||null;refreshLibrary();render();}
  root.addEventListener('click',e=>{
   const button=e.target.closest('[data-action]');if(!button)return;
   const action=button.dataset.action;
   if(action==='close')close();
   if(action==='new'){asset=makeAsset();faceDraft=window.MotionForgeFacial.evaluate(asset.faceRig,currentFrame);selected=asset.parts[0]?.id||null;selectedBone=asset.rig.bones[0]?.id||null;refreshLibrary();render();}
   if(action==='add-ellipse')addPart('ellipse');if(action==='add-rect')addPart('rect');
   if(action==='remove'&&current()){const removedId=selected;asset.parts=parts().filter(p=>p.id!==removedId);asset.rig=asset.rig?window.MotionForgeRigging.unbindPart(asset.rig,removedId):null;delete asset.attachments[removedId];if(asset.deformation){asset.deformation.segments=asset.deformation.segments.filter(x=>x.partId!==removedId);asset.deformation.joints=asset.deformation.joints.filter(x=>x.partId!==removedId);}selected=asset.parts[0]?.id||null;persistAssets();render();}
   if(action==='save')save();if(action==='insert')insert();
   if(action==='back'&&current()){const p=current(),min=Math.min(...parts().map(x=>x.order));p.order=min-1;render();}
   if(action==='front'&&current()){const p=current(),max=Math.max(...parts().map(x=>x.order));p.order=max+1;render();}
   if(action==='create-rig'&&asset){if(asset.deformation){const generated=new Set([...asset.deformation.segments,...asset.deformation.joints].map(x=>x.partId));asset.parts=asset.parts.filter(p=>!generated.has(p.id));}asset=autoBind({...asset,rig:window.MotionForgeRigging.createRig(),attachments:{},deformation:null});asset=window.MotionForgeDeformation.segmentCharacter(asset);selectedBone=asset.rig.bones[0]?.id||null;persistAssets();render();}
   if(action==='segment-limbs'&&asset){try{asset=window.MotionForgeDeformation.segmentCharacter(asset);selected=asset.deformation.segments[0]?.partId||selected;persistAssets();render();$('[data-role="deformation-status"]').textContent='Articulated limb setup rebuilt: '+asset.deformation.segments.length+' segments and '+asset.deformation.joints.length+' joints.';}catch(err){$('[data-role="deformation-status"]').textContent=err.message;}}
   if(action==='add-bone'&&asset){if(!asset.rig)asset.rig=window.MotionForgeRigging.createRig();const result=window.MotionForgeRigging.addBone(asset.rig,{name:'New bone',parentId:selectedBone});asset.rig=result.rig;selectedBone=result.bone.id;render();}
   if(action==='bind-part'&&asset?.rig&&current()&&selectedBone){const partId=current().id,result=window.MotionForgeRigging.bindPart(asset.rig,current(),selectedBone);asset.rig=result.rig;asset.attachments[partId]=result.attachment;if(asset.deformation){asset.deformation.segments.forEach(x=>{if(x.partId===partId)x.boneId=selectedBone;});asset.deformation.joints.forEach(x=>{if(x.partId===partId)x.boneId=selectedBone;});}persistAssets();render();}
   if(action==='unbind-part'&&asset?.rig&&current()){const partId=current().id;asset.rig=window.MotionForgeRigging.unbindPart(asset.rig,partId);delete asset.attachments[partId];if(asset.deformation){asset.deformation.segments=asset.deformation.segments.filter(x=>x.partId!==partId);asset.deformation.joints=asset.deformation.joints.filter(x=>x.partId!==partId);}persistAssets();render();}
   if(action==='solve-ik'&&asset?.rig)solveIK();
   if(action==='pose-key')keyPose(false);if(action==='pose-key-all')keyPose(true);
   if(action==='face-key')recordFaceKeyframe();if(action==='face-apply-viseme')applyViseme();
   if(action==='pose-prev')options.setCurrentFrame?.(Math.max(1,currentFrame-1));if(action==='pose-next')options.setCurrentFrame?.(currentFrame+1);
  });
  field('library').addEventListener('change',e=>{asset=assets.find(a=>a.id===e.target.value)?clone(assets.find(a=>a.id===e.target.value)):makeAsset();faceDraft=window.MotionForgeFacial.evaluate(asset.faceRig,currentFrame);selected=asset.parts[0]?.id||null;selectedBone=asset.rig?.bones[0]?.id||null;render();});
  field('expression').addEventListener('change',e=>applyExpression(e.target.value));
  ['face-blink','face-brow-raise','face-brow-tilt','face-pupil-x','face-pupil-y','face-mouth-open','face-mouth-width','face-smile'].forEach(name=>field(name).addEventListener('input',()=>{faceDraft=readFaceDraft();draw();}));
  field('face-viseme').addEventListener('change',()=>{const name=field('face-viseme').value,values=window.MotionForgeFacial.VISEME_VALUES[name];faceDraft={...readFaceDraft(),...values,viseme:name};syncFaceDraft();draw();});
  field('face-frame').addEventListener('change',e=>options.setCurrentFrame?.(Math.max(1,Math.floor(Number(e.target.value)||1))));
  ['name','type','x','y','w','h','rotation','width','fill','stroke','visible'].forEach(k=>field(k).addEventListener('input',e=>{
   const p=current();if(!p)return;
   p[k]=k==='visible'?e.target.checked:k==='type'?e.target.value:['x','y','w','h','rotation','width'].includes(k)?Number(e.target.value):e.target.value;
   if(['w','h'].includes(k))p[k]=Math.max(1,p[k]||1);
   if(k==='width')p.width=Math.max(0,Math.min(32,p.width||0));
   renderParts();draw();
  }));
  field('asset-name').addEventListener('input',e=>{if(asset)asset.name=e.target.value;});
  ['name','x','y','length','angle'].forEach(k=>field('bone-'+k).addEventListener('change',e=>{const b=asset?.rig?.bones.find(x=>x.id===selectedBone);if(!b)return;if(k==='name'){b.name=e.target.value;asset.rig=window.MotionForgeRigging.normalizeRig(asset.rig);persistAssets();render();return;}const base={x:b.x,y:b.y,angle:b.angle,length:b.length},evaluated=window.MotionForgeRigging.evaluateRig(asset.rig,currentFrame).bones.find(x=>x.id===selectedBone),values={x:evaluated.x,y:evaluated.y,angle:evaluated.angle,length:evaluated.length};values[k]=Number(e.target.value);asset.rig=window.MotionForgeRigging.recordBoneKeyframe(asset.rig,selectedBone,currentFrame,values,base);persistAssets();render();$('[data-role="pose-status"]').textContent='Bone edit auto-keyed at frame '+currentFrame+'.';}));
  field('bone-parent').addEventListener('change',e=>{if(!asset?.rig||!selectedBone)return;try{asset.rig=window.MotionForgeRigging.setParent(asset.rig,selectedBone,e.target.value||null);render();}catch(err){$('[data-role="rig-status"]').textContent=err.message;renderRig();}});
  let ikDragging=false;
  preview.addEventListener('pointerdown',e=>{if(!asset?.rig)return;ikDragging=true;try{preview.setPointerCapture(e.pointerId);}catch(_e){}moveIKTarget(e);});
  preview.addEventListener('pointermove',e=>{if(ikDragging)moveIKTarget(e);});
  const stopIKDrag=e=>{if(!ikDragging)return;ikDragging=false;try{if(preview.hasPointerCapture(e.pointerId))preview.releasePointerCapture(e.pointerId);}catch(_e){}};
  preview.addEventListener('pointerup',stopIKDrag);preview.addEventListener('pointercancel',stopIKDrag);preview.addEventListener('lostpointercapture',()=>{ikDragging=false;});
  field('ik-root').addEventListener('change',()=>renderRig());
  field('pose-frame').addEventListener('change',e=>options.setCurrentFrame?.(Math.max(1,Math.floor(Number(e.target.value)||1))));
  ['ik-x','ik-y'].forEach(k=>field(k).addEventListener('input',()=>{ikTarget={x:Number(field('ik-x').value)||0,y:Number(field('ik-y').value)||0};draw();}));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('open'))close();});
  refreshLibrary();render();
  function selectAsset(id){const found=assets.find(a=>a.id===id);if(!found)return false;asset=clone(found);faceDraft=window.MotionForgeFacial.evaluate(asset.faceRig,currentFrame);selected=asset.parts[0]?.id||null;selectedBone=asset.rig?.bones[0]?.id||null;faceDraft=window.MotionForgeFacial.evaluate(asset.faceRig,currentFrame);refreshLibrary();render();return true;}
  function applyFaceCommand(command={}){if(!asset)throw Error('No active character asset');if(Number.isFinite(Number(command.frame))){currentFrame=Math.max(1,Math.floor(Number(command.frame)));options.setCurrentFrame?.(currentFrame);}const action=command.action||'keyframe';if(action==='expression'){applyExpression(command.name||'neutral');}else if(action==='viseme'){field('face-viseme').value=String(command.name||'REST').toUpperCase();applyViseme();}else if(action==='set'){faceDraft={...window.MotionForgeFacial.evaluate(asset.faceRig,currentFrame),...(command.values||{})};if(command.keyframe!==false)recordFaceKeyframe();else{syncFaceDraft();draw();}}else if(action==='keyframe'){recordFaceKeyframe();}else if(action==='get'){return {assetId:asset.id,frame:currentFrame,pose:window.MotionForgeFacial.evaluate(asset.faceRig,currentFrame),keyframes:clone(asset.faceRig.keyframes)};}else throw Error('Unsupported facial command: '+action);return {assetId:asset.id,frame:currentFrame,faceRig:clone(asset.faceRig)};}
  return {open,close,getAssets:()=>clone(assets),getActiveAsset:()=>asset?clone(asset):null,selectAsset,applyFaceCommand,setFrame,setAssets:list=>{assets=(Array.isArray(list)?list:[]).map(cleanAsset).filter(Boolean);if(asset){const updated=assets.find(a=>a.id===asset.id);if(updated){asset=clone(updated);faceDraft=window.MotionForgeFacial.evaluate(asset.faceRig,currentFrame);}else{asset=null;faceDraft=null;}}refreshLibrary();render();}};
 }
 window.MotionForgeCharacterEditor={init,createTemplate:createTemplateAsset,sanitizeAsset:cleanAsset};
})();