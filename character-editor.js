/* MotionForge 2D Character Studio 1.0
 * Editable vector-part character assets. Parts remain independent objects on insertion.
 */
(() => {
 'use strict';
 const clone=v=>JSON.parse(JSON.stringify(v));
 const makeId=()=> 'char-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
 const partId=()=> 'part-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
 const defaults=()=>[
  {name:'Head',type:'ellipse',x:105,y:18,w:90,h:86,fill:'#f2c7a5',stroke:'#342d38',width:3},
  {name:'Hair',type:'ellipse',x:105,y:8,w:90,h:42,fill:'#49352f',stroke:'#342d38',width:3},
  {name:'Body',type:'rect',x:112,y:112,w:76,h:105,fill:'#6f72d8',stroke:'#342d38',width:3},
  {name:'Left arm',type:'rect',x:78,y:122,w:30,h:92,fill:'#f2c7a5',stroke:'#342d38',width:3,rotation:12},
  {name:'Right arm',type:'rect',x:192,y:122,w:30,h:92,fill:'#f2c7a5',stroke:'#342d38',width:3,rotation:-12},
  {name:'Left leg',type:'rect',x:116,y:218,w:30,h:105,fill:'#34445f',stroke:'#342d38',width:3},
  {name:'Right leg',type:'rect',x:154,y:218,w:30,h:105,fill:'#34445f',stroke:'#342d38',width:3},
  {name:'Left eye',type:'ellipse',x:128,y:48,w:10,h:14,fill:'#29252e',stroke:'#29252e',width:1},
  {name:'Right eye',type:'ellipse',x:163,y:48,w:10,h:14,fill:'#29252e',stroke:'#29252e',width:1},
  {name:'Mouth',type:'rect',x:142,y:82,w:18,h:4,fill:'#a84d5a',stroke:'#a84d5a',width:1}
 ].map((p,i)=>({...p,id:partId(),rotation:p.rotation||0,opacity:1,visible:true,order:i}));
 function cleanPart(p,i){
  const n=v=>Number.isFinite(Number(v))?Number(v):0;
  return {id:typeof p.id==='string'?p.id:partId(),name:typeof p.name==='string'?p.name.slice(0,48):'Part '+(i+1),
   type:p.type==='rect'?'rect':'ellipse',x:n(p.x),y:n(p.y),w:Math.max(1,n(p.w)),h:Math.max(1,n(p.h)),
   fill:typeof p.fill==='string'?p.fill:'#8b7cff',stroke:typeof p.stroke==='string'?p.stroke:'#342d38',
   width:Math.max(0,Math.min(32,n(p.width??2))),rotation:n(p.rotation),opacity:Math.max(0,Math.min(1,n(p.opacity??1))),
   visible:p.visible!==false,order:Number.isFinite(Number(p.order))?Number(p.order):i};
 }
 function cleanAsset(a){
  if(!a||a.type!=='character'||!Array.isArray(a.parts))return null;
  return {id:typeof a.id==='string'?a.id:makeId(),type:'character',name:typeof a.name==='string'?a.name.slice(0,80):'Character',
   width:Math.max(1,Math.min(2000,Number(a.width)||300)),height:Math.max(1,Math.min(2000,Number(a.height)||360)),
   parts:a.parts.slice(0,200).map(cleanPart),faceBase:Array.isArray(a.faceBase)?a.faceBase.slice(0,40).map(cleanPart):a.parts.filter(p=>/eye|mouth/i.test(p.name||'')).map(cleanPart),expression:['neutral','happy','surprised'].includes(a.expression)?a.expression:'neutral'};
 }
 function init(options){
  const root=document.getElementById('characterStudio');if(!root)return null;
  let assets=(options.getAssets?.()||[]).map(cleanAsset).filter(Boolean),asset=null,selected=null;
  root.innerHTML=`
   <div class="character-dialog" role="dialog" aria-modal="true" aria-labelledby="characterTitle">
    <header class="character-head"><div><span class="eyebrow">MOTIONFORGE / ASSET WORKSHOP</span><h2 id="characterTitle">Character Studio</h2></div><button class="character-close" data-action="close" aria-label="Close">×</button></header>
    <div class="character-toolbar"><label>Character library <select data-field="library"><option value="">New character</option></select></label><button data-action="new">New template</button><button data-action="add-ellipse">+ Ellipse part</button><button data-action="add-rect">+ Rect part</button><label class="character-expression-label">Face <select data-field="expression"><option value="neutral">Neutral</option><option value="happy">Happy</option><option value="surprised">Surprised</option></select></label><span class="character-spacer"></span><button class="character-primary" data-action="save">Save asset</button><button class="character-insert" data-action="insert">Insert into canvas</button></div>
    <div class="character-workspace">
     <aside class="character-parts"><div class="character-section-title">BODY PARTS <span data-role="part-count">0</span></div><div class="character-part-list" data-role="parts"></div><button class="character-remove" data-action="remove">Remove selected part</button><p>Each part is an independent editable vector object. Arrange front-to-back using the arrows.</p></aside>
     <section class="character-preview"><div class="character-preview-top"><span>LIVE PREVIEW</span><span data-role="dimensions">300 × 360</span></div><canvas data-role="preview" width="420" height="480"></canvas><div class="character-preview-foot">Character parts · vector preview</div></section>
     <aside class="character-properties"><div class="character-section-title">PART INSPECTOR</div>
      <label>Part name<input data-field="name" type="text" maxlength="48"></label>
      <label>Shape<select data-field="type"><option value="ellipse">Ellipse</option><option value="rect">Rectangle</option></select></label>
      <div class="character-number-grid"><label>X<input data-field="x" type="number" step="1"></label><label>Y<input data-field="y" type="number" step="1"></label><label>Width<input data-field="w" type="number" min="1"></label><label>Height<input data-field="h" type="number" min="1"></label><label>Rotation °<input data-field="rotation" type="number"></label><label>Stroke px<input data-field="width" type="number" min="0" max="32"></label></div>
      <label>Fill color<input data-field="fill" type="color"></label><label>Outline color<input data-field="stroke" type="color"></label>
      <div class="character-layer-actions"><button data-action="back">Send backward ↓</button><button data-action="front">Bring forward ↑</button></div>
      <label class="character-visibility"><input data-field="visible" type="checkbox"> Visible</label>
      <label>Character name<input data-field="asset-name" type="text" maxlength="80"></label>
      <p class="character-note">This editor creates and stores layered character artwork. Skeletons, IK and automatic rigging are separate upcoming systems.</p>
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
   ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);
   ctx.strokeStyle='#ffffff18';ctx.lineWidth=1/scale;ctx.strokeRect(0,0,asset?.width||300,asset?.height||360);
   parts().filter(p=>p.visible).slice().sort((a,b)=>a.order-b.order).forEach(p=>{
    const cx=p.x+p.w/2,cy=p.y+p.h/2;ctx.save();ctx.translate(cx,cy);ctx.rotate(p.rotation*Math.PI/180);ctx.globalAlpha=p.opacity;
    ctx.fillStyle=p.fill;ctx.strokeStyle=p.stroke;ctx.lineWidth=p.width;
    if(p.type==='rect'){ctx.beginPath();ctx.rect(-p.w/2,-p.h/2,p.w,p.h);ctx.fill();if(p.width)ctx.stroke();}
    else{ctx.beginPath();ctx.ellipse(0,0,p.w/2,p.h/2,0,0,Math.PI*2);ctx.fill();if(p.width)ctx.stroke();}
    if(p.id===selected){ctx.globalAlpha=1;ctx.setLineDash([4/scale,3/scale]);ctx.strokeStyle='#a99cff';ctx.lineWidth=1.5/scale;ctx.strokeRect(-p.w/2-3/scale,-p.h/2-3/scale,p.w+6/scale,p.h+6/scale);}
    ctx.restore();
   });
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
   ['name','type','x','y','w','h','rotation','width','fill','stroke','visible'].forEach(k=>{const el=field(k);el.disabled=!p;if(!p)return;if(k==='visible')el.checked=p.visible;else el.value=p[k];});
   field('asset-name').value=asset?.name||'';field('asset-name').disabled=!asset;
   $('[data-action="remove"]').disabled=!p;
   $('[data-action="back"]').disabled=!p; $('[data-action="front"]').disabled=!p;
  }
  function render(){renderParts();renderInspector();field('expression').value=asset?.expression||'neutral';draw();}
  function makeAsset(){const parts=defaults();return{id:makeId(),type:'character',name:'New Character',width:300,height:360,parts,faceBase:parts.filter(p=>/eye|mouth/i.test(p.name)),expression:'neutral'};}
  function applyExpression(value){if(!asset)return;const base=asset.faceBase||[];base.forEach(original=>{const p=parts().find(x=>x.id===original.id);if(p)Object.assign(p,clone(original));});const mouth=parts().find(p=>/mouth/i.test(p.name)),eyes=parts().filter(p=>/eye/i.test(p.name));if(value==='happy'){if(mouth)Object.assign(mouth,{type:'ellipse',x:138,y:76,w:26,h:13,fill:'#a84d5a',stroke:'#a84d5a',width:1});eyes.forEach(p=>{p.y+=3;p.h=Math.max(4,p.h*.55);});}else if(value==='surprised'){if(mouth)Object.assign(mouth,{type:'ellipse',x:143,y:75,w:16,h:22,fill:'#7c3547',stroke:'#342d38',width:1});eyes.forEach(p=>{p.y-=2;p.h*=1.3;});}asset.expression=value;field('expression').value=value;render();}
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
   save();options.onInsert?.(clone(asset));close();
  }
  function close(){root.classList.remove('open');root.setAttribute('aria-hidden','true');}
  function open(){root.classList.add('open');root.setAttribute('aria-hidden','false');if(!asset)asset=assets[0]?clone(assets[0]):makeAsset();selected=asset.parts[0]?.id||null;refreshLibrary();render();}
  root.addEventListener('click',e=>{
   const button=e.target.closest('[data-action]');if(!button)return;
   const action=button.dataset.action;
   if(action==='close')close();
   if(action==='new'){asset=makeAsset();selected=asset.parts[0]?.id||null;refreshLibrary();render();}
   if(action==='add-ellipse')addPart('ellipse');if(action==='add-rect')addPart('rect');
   if(action==='remove'&&current()){asset.parts=parts().filter(p=>p.id!==selected);selected=asset.parts[0]?.id||null;render();}
   if(action==='save')save();if(action==='insert')insert();
   if(action==='back'&&current()){const p=current(),min=Math.min(...parts().map(x=>x.order));p.order=min-1;render();}
   if(action==='front'&&current()){const p=current(),max=Math.max(...parts().map(x=>x.order));p.order=max+1;render();}
  });
  field('library').addEventListener('change',e=>{asset=assets.find(a=>a.id===e.target.value)?clone(assets.find(a=>a.id===e.target.value)):makeAsset();selected=asset.parts[0]?.id||null;render();});
  field('expression').addEventListener('change',e=>applyExpression(e.target.value));
  ['name','type','x','y','w','h','rotation','width','fill','stroke','visible'].forEach(k=>field(k).addEventListener('input',e=>{
   const p=current();if(!p)return;
   p[k]=k==='visible'?e.target.checked:k==='type'?e.target.value:['x','y','w','h','rotation','width'].includes(k)?Number(e.target.value):e.target.value;
   if(['w','h'].includes(k))p[k]=Math.max(1,p[k]||1);
   if(k==='width')p.width=Math.max(0,Math.min(32,p.width||0));
   renderParts();draw();
  }));
  field('asset-name').addEventListener('input',e=>{if(asset)asset.name=e.target.value;});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('open'))close();});
  refreshLibrary();render();
  return {open,close,getAssets:()=>clone(assets),setAssets:list=>{assets=(Array.isArray(list)?list:[]).map(cleanAsset).filter(Boolean);if(asset&&!assets.some(a=>a.id===asset.id))asset=null;refreshLibrary();render();}};
 }
 window.MotionForgeCharacterEditor={init,createTemplate:()=>{const parts=defaults();return{id:makeId(),type:'character',name:'New Character',width:300,height:360,parts,faceBase:parts.filter(p=>/eye|mouth/i.test(p.name)),expression:'neutral'};},sanitizeAsset:cleanAsset};
})();