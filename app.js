(() => {
  const $=id=>document.getElementById(id), Engine=window.MotionForgeAnimation, ProjectModel=window.MotionForgeProjectModel;
  const canvas=$('artboard'),ctx=canvas.getContext('2d');
  const state={tool:'select',fill:'#8b7cff',stroke:'#e9e7f2',width:4,opacity:1,zoom:1,frame:1,total:48,fps:24,objects:[],audioTracks:[],characterAssets:[],selected:null,selectedAudioId:null,drawing:null,drag:null,history:[],future:[],playing:false,lastTick:0,raf:0,onionSkin:false,loop:true,playbackSpeed:1};
  let CharacterStudio=null;const audioMedia=new Map();
  const toast=message=>{const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2100);};
  const clone=v=>JSON.parse(JSON.stringify(v));
  function historyState(){return JSON.stringify({objects:state.objects,audioTracks:state.audioTracks.map(({dataUrl,...track})=>track),total:state.total,fps:state.fps});}
  function updateHistoryControls(){
    const canUndo=state.history.length>0,canRedo=state.future.length>0;
    ['undoBtn','mobileUndoBtn'].forEach(id=>{const el=$(id);if(el){el.disabled=!canUndo;el.setAttribute('aria-disabled',String(!canUndo));}});
    ['redoBtn','mobileRedoBtn'].forEach(id=>{const el=$(id);if(el){el.disabled=!canRedo;el.setAttribute('aria-disabled',String(!canRedo));}});
  }
  function snapshot(){
    const current=historyState();
    if(state.history[state.history.length-1]!==current)state.history.push(current);
    if(state.history.length>100)state.history.shift();
    state.future=[];updateHistoryControls();
  }
  function restore(entry){
    if(state.playing)stop();const data=JSON.parse(entry);
    if(Array.isArray(data)){state.objects=data;}else{
      state.objects=Array.isArray(data.objects)?data.objects:[];
      state.audioTracks=Array.isArray(data.audioTracks)?data.audioTracks.map(t=>MotionForgeAudio.normalizeTrack({...t,dataUrl:audioMedia.get(t.id)||null})):[];state.selectedAudioId=null;
      state.total=Math.max(1,Math.min(36000,Number(data.total)||48));
      state.fps=Math.max(1,Math.min(60,Number(data.fps)||24));
    }
    state.frame=Math.max(1,Math.min(state.total,state.frame));
    $('fpsInput').value=state.fps;state.selected=null;
    render();updateInspector();updateTimeline();updateHistoryControls();
  }
  function undo(){
    if(!state.history.length)return;
    state.future.push(historyState());restore(state.history.pop());
    toast('Undo · change reverted');
  }
  function redo(){
    if(!state.future.length)return;
    state.history.push(historyState());if(state.history.length>100)state.history.shift();
    restore(state.future.pop());toast('Redo · change restored');
  }
  function pose(o){return Engine.evaluateObject(o,state.frame);}
  function normalizeLayerObject(object,index=0){const o=Engine.normalizeObject(object);o.name=typeof o.name==='string'&&o.name.trim()?o.name:(o.type||'Object')+' '+(index+1);o.visible=o.visible!==false;o.locked=o.locked===true;return o;}
  function drawObject(o,target=ctx,selected=false){
    target.save();const cx=o.x+(o.w||0)/2,cy=o.y+(o.h||0)/2;
    target.translate(cx,cy);target.rotate((o.rotation||0)*Math.PI/180);target.translate(-cx,-cy);
    target.globalAlpha=o.opacity??1;target.lineWidth=o.width||1;target.strokeStyle=o.stroke||'#e9e7f2';target.fillStyle=o.fill||'#8b7cff';target.lineCap='round';target.lineJoin='round';
    if(o.type==='pencil'){const pts=o.points||[];target.beginPath();if(pts.length){target.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)target.lineTo(pts[i].x,pts[i].y);if(pts.length===1)target.lineTo(pts[0].x+.01,pts[0].y+.01);}target.stroke();}
    if(o.type==='line'){target.beginPath();target.moveTo(o.x,o.y);target.lineTo(o.x+o.w,o.y+o.h);target.stroke();}
    if(o.type==='rect'){target.beginPath();if(o.cornerRadius>0&&typeof target.roundRect==='function')target.roundRect(o.x,o.y,o.w,o.h,Math.min(o.cornerRadius,Math.abs(o.w)/2,Math.abs(o.h)/2));else target.rect(o.x,o.y,o.w,o.h);target.fill();target.stroke();}
    if(o.type==='ellipse'){target.beginPath();target.ellipse(o.x+o.w/2,o.y+o.h/2,Math.abs(o.w/2),Math.abs(o.h/2),0,0,Math.PI*2);target.fill();target.stroke();}
    if(o.type==='text'){target.font='bold 34px Manrope,sans-serif';target.fillText(o.text||'Text',o.x,o.y);}
    target.restore();
    if(selected){
      if(['rect','ellipse','text'].includes(o.type)){
        const left=Math.min(o.x,o.x+(o.w||0)),right=Math.max(o.x,o.x+(o.w||0));
        const top=Math.min(o.y,o.y+(o.h||0)),bottom=Math.max(o.y,o.y+(o.h||0));
        const cx=(left+right)/2,cy=(top+bottom)/2;
        target.save();target.translate(cx,cy);target.rotate((o.rotation||0)*Math.PI/180);
        target.setLineDash([5,4]);target.strokeStyle='#6f5ff0';target.lineWidth=1;
        target.strokeRect(left-cx-5,top-cy-5,(right-left)+10,(bottom-top)+10);
        target.setLineDash([]);
        const handles=[['nw',left,top],['n',cx,top],['ne',right,top],['e',right,cy],['se',right,bottom],['s',cx,bottom],['sw',left,bottom],['w',left,cy]];
        target.beginPath();target.moveTo(0,top-cy-5);target.lineTo(0,top-cy-23);target.stroke();
        handles.forEach(([,hx,hy])=>{target.beginPath();target.arc(hx-cx,hy-cy,5,0,Math.PI*2);target.fillStyle='#f7f5ff';target.fill();target.strokeStyle='#6f5ff0';target.stroke();});
        target.beginPath();target.arc(0,top-cy-23,5,0,Math.PI*2);target.fillStyle='#b9adff';target.fill();target.strokeStyle='#6f5ff0';target.stroke();
        target.restore();
      }else{
        target.save();target.setLineDash([5,4]);target.strokeStyle='#6f5ff0';target.lineWidth=1;
        target.strokeRect(o.x-6,o.y-6,(o.w||40)+12,(o.h||40)+12);target.restore();
      }
    }
  }
  function render(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    if(state.onionSkin){
      const ghosts=[{offset:-2,color:'#36bde8',opacity:.09},{offset:-1,color:'#36bde8',opacity:.19},{offset:1,color:'#ff9a55',opacity:.19},{offset:2,color:'#ff9a55',opacity:.09}];
      ghosts.forEach(ghost=>{
        const frame=state.frame+ghost.offset;
        if(frame<1||frame>state.total)return;
        state.objects.forEach(raw=>{
          if(raw.visible===false)return;
          const original=Engine.evaluateObject(raw,frame);
          const tinted={...original,fill:ghost.color,stroke:ghost.color,opacity:(original.opacity??1)*ghost.opacity};
          drawObject(tinted,ctx,false);
        });
      });
    }
    state.objects.forEach(raw=>{if(raw.visible===false)return;let o=pose(raw);if(state.drag&&state.drag.id===raw.id&&state.drag.preview)o={...o,...state.drag.preview};drawObject(o,ctx,raw.id===state.selected);});
    if(state.drawing)drawObject(state.drawing);
    CharacterStudio?.setFrame(state.frame);
    $('canvasHint').style.display=state.objects.length?'none':'block';
    $('objectCount').textContent=state.objects.length+' OBJECT'+(state.objects.length===1?'':'S');
  }
  function point(e){
    const r=canvas.getBoundingClientRect();
    if(!r.width||!r.height)return{x:0,y:0};
    return{x:(e.clientX-r.left)*(canvas.width/r.width),y:(e.clientY-r.top)*(canvas.height/r.height)};
  }
  function distanceToSegment(p,a,b){
    const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy;
    if(!len)return Math.hypot(p.x-a.x,p.y-a.y);
    const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/len));
    return Math.hypot(p.x-(a.x+t*dx),p.y-(a.y+t*dy));
  }
  function localPoint(p,o){
    const cx=o.x+(o.w||0)/2,cy=o.y+(o.h||0)/2,a=-(o.rotation||0)*Math.PI/180;
    const dx=p.x-cx,dy=p.y-cy;
    return{x:cx+dx*Math.cos(a)-dy*Math.sin(a),y:cy+dx*Math.sin(a)+dy*Math.cos(a)};
  }
  function hit(p,o){
    const q=localPoint(p,o),pad=Math.max(7,(o.width||1)/2+5),x=o.x,y=o.y,w=o.w||0,h=o.h||0;
    if(o.type==='line')return distanceToSegment(q,{x,y},{x:x+w,y:y+h})<=pad;
    if(o.type==='pencil'){
      const pts=o.points||[];
      if(pts.length===1)return Math.hypot(q.x-pts[0].x,q.y-pts[0].y)<=pad+3;
      for(let i=1;i<pts.length;i++)if(distanceToSegment(q,pts[i-1],pts[i])<=pad)return true;
      return false;
    }
    if(o.type==='ellipse'){
      const rx=Math.abs(w)/2+pad,ry=Math.abs(h)/2+pad;
      if(!rx||!ry)return false;
      return ((q.x-(x+w/2))/rx)**2+((q.y-(y+h/2))/ry)**2<=1;
    }
    const left=Math.min(x,x+w),right=Math.max(x,x+w),top=Math.min(y,y+h),bottom=Math.max(y,y+h);
    if(o.type==='text')return q.x>=left-pad&&q.x<=right+pad&&q.y>=top-pad-36&&q.y<=bottom+pad;
    return q.x>=left-pad&&q.x<=right+pad&&q.y>=top-pad&&q.y<=bottom+pad;
  }
  function selectTool(tool){state.tool=tool;document.querySelectorAll('.tool-btn[data-tool],.mobile-tool[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===tool));$('activeToolName').textContent=tool.toUpperCase();canvas.style.cursor=tool==='select'?'default':tool==='text'?'text':'crosshair';}
  function selectionHandle(p,o){
    if(!['rect','ellipse','text'].includes(o.type))return null;
    const q=localPoint(p,o),left=Math.min(o.x,o.x+(o.w||0)),right=Math.max(o.x,o.x+(o.w||0));
    const top=Math.min(o.y,o.y+(o.h||0)),bottom=Math.max(o.y,o.y+(o.h||0)),cx=(left+right)/2;
    const points=[['nw',left,top],['n',cx,top],['ne',right,top],['e',right,(top+bottom)/2],['se',right,bottom],['s',cx,bottom],['sw',left,bottom],['w',left,(top+bottom)/2],['rotate',cx,top-23]];
    for(const [name,x,y] of points)if(Math.hypot(q.x-x,q.y-y)<=10)return name;
    return null;
  }
  function transformPreview(d,p){
    const o=d.origin,mode=d.mode;
    if(mode==='move'){
      const dx=p.x-d.start.x,dy=p.y-d.start.y;
      return{x:o.x+dx,y:o.y+dy};
    }
    if(mode==='rotate'){
      const cx=o.x+(o.w||0)/2,cy=o.y+(o.h||0)/2;
      const a0=Math.atan2(d.start.y-cy,d.start.x-cx),a1=Math.atan2(p.y-cy,p.x-cx);
      return{rotation:(o.rotation||0)+(a1-a0)*180/Math.PI};
    }
    const start=localPoint(d.start,o),current=localPoint(p,o);
    const left=Math.min(o.x,o.x+o.w),right=Math.max(o.x,o.x+o.w);
    const top=Math.min(o.y,o.y+o.h),bottom=Math.max(o.y,o.y+o.h);
    let x=left,y=top,w=right-left,h=bottom-top;
    if(mode.includes('w')){const fixed=right;x=Math.min(current.x,fixed);w=Math.max(2,fixed-current.x);}
    if(mode.includes('e')){const fixed=left;x=fixed;w=Math.max(2,current.x-fixed);}
    if(mode.includes('n')){const fixed=bottom;y=Math.min(current.y,fixed);h=Math.max(2,fixed-current.y);}
    if(mode.includes('s')){const fixed=top;y=fixed;h=Math.max(2,current.y-fixed);}
    return{x,y,w,h};
  }
  let activePointerId=null;
  function pointerDown(e){
    if(activePointerId!==null)return;
    if(e.pointerType==='mouse'&&e.button!==0)return;
    if(state.playing)stop();
    if(e.cancelable)e.preventDefault();
    activePointerId=e.pointerId;
    try{canvas.setPointerCapture(e.pointerId);}catch(_error){}
    const p=point(e);
    if(state.tool==='select'){
      const selectedRaw=state.objects.find(raw=>raw.id===state.selected&&raw.visible!==false&&!raw.locked);
      const selectedPose=selectedRaw&&pose(selectedRaw),handle=selectedPose&&selectionHandle(p,selectedPose);
      if(selectedRaw&&handle){
        state.drag={id:selectedRaw.id,mode:handle==='rotate'?'rotate':handle,start:p,origin:clone(selectedPose),preview:null};
        updateInspector();render();return;
      }
      const found=[...state.objects].reverse().find(raw=>raw.visible!==false&&!raw.locked&&hit(p,pose(raw)));
      state.selected=found?.id??null;
      if(found){const current=pose(found);state.drag={id:found.id,mode:'move',start:p,origin:clone(current),preview:null};}
      updateInspector();render();updateTimeline();return;
    }
    if(state.tool==='text'){
      const value=prompt('Text to add:','Hello, world!');
      if(value){
        const id=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():'obj-'+Date.now()+'-'+Math.random().toString(36).slice(2);
        const o={id,type:'text',x:p.x,y:p.y,w:180,h:42,text:value,fill:state.fill,stroke:state.stroke,width:state.width,opacity:state.opacity,rotation:0,name:'Text '+(state.objects.length+1),visible:true,locked:false,keyframes:[]};
        snapshot();state.objects.push(normalizeLayerObject(o,state.objects.length));state.selected=o.id;updateTimeline();updateInspector();render();
      }
      activePointerId=null;
      try{if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);}catch(_error){}
      return;
    }
    const id=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():'obj-'+Date.now()+'-'+Math.random().toString(36).slice(2);
    const base={id,type:state.tool,x:p.x,y:p.y,w:0,h:0,fill:state.fill,stroke:state.stroke,width:state.width,opacity:state.opacity,rotation:0,name:state.tool+' '+(state.objects.length+1),visible:true,locked:false};
    state.drawing=state.tool==='pencil'?{...base,points:[p]}:base;
  }
  function pointerMove(e){
    if(activePointerId!==null&&e.pointerId!==activePointerId)return;
    const p=point(e);$('cursorPosition').textContent='X: '+Math.round(p.x)+'   Y: '+Math.round(p.y);
    if(state.drag){state.drag.preview=transformPreview(state.drag,p);render();return;}
    if(!state.drawing)return;
    const o=state.drawing;
    if(o.type==='pencil'){
      const last=o.points[o.points.length-1];
      if(!last||Math.hypot(p.x-last.x,p.y-last.y)>=.7)o.points.push(p);
    }else{o.w=p.x-o.x;o.h=p.y-o.y;if(o.type==='line'){o.x2=p.x;o.y2=p.y;}}
    render();
  }
  function finishPointer(e,cancelled=false){
    if(e&&activePointerId!==null&&e.pointerId!==activePointerId)return;
    const pointerId=activePointerId;activePointerId=null;
    if(pointerId!==null){try{if(canvas.hasPointerCapture(pointerId))canvas.releasePointerCapture(pointerId);}catch(_error){}}
    if(cancelled){state.drawing=null;state.drag=null;render();updateInspector();updateTimeline();return;}
    if(state.drag){
      const d=state.drag;
      if(d.preview){
        const raw=state.objects.find(o=>o.id===d.id);
        if(raw){
          const current=pose(raw),updatedPose={...current,...d.preview};
          const changed=['x','y','w','h','rotation'].some(k=>Math.abs((updatedPose[k]||0)-(current[k]||0))>.01);
          if(changed){
            snapshot();
            state.objects=state.objects.map(o=>{
              if(o.id!==d.id)return o;
              const updated=Engine.recordKeyframe(o,state.frame,updatedPose);
              if(d.mode==='move'&&updated.type==='pencil'&&Array.isArray(updated.points)){
                const dx=updatedPose.x-current.x,dy=updatedPose.y-current.y;
                updated.points=updated.points.map(point=>({x:point.x+dx,y:point.y+dy}));
              }
              return updated;
            });
          }
        }
      }
      state.drag=null;render();updateInspector();updateTimeline();return;
    }
    if(!state.drawing)return;
    const o=state.drawing;state.drawing=null;
    const valid=o.type==='pencil'?(o.points||[]).length>0:Math.hypot(o.w||0,o.h||0)>2;
    if(valid){
      if(o.type==='rect'||o.type==='ellipse'){
        if(o.w<0){o.x+=o.w;o.w=Math.abs(o.w);}
        if(o.h<0){o.y+=o.h;o.h=Math.abs(o.h);}
      }
      if(o.type==='line'){o.x2=o.x+o.w;o.y2=o.y+o.h;}
      snapshot();o.keyframes=[];
      state.objects.push(normalizeLayerObject(o,state.objects.length));state.selected=o.id;
      updateTimeline();updateInspector();
    }
    render();
  }
  function pointerUp(e){if(e&&(state.drawing||state.drag))pointerMove(e);finishPointer(e,false);}
  function pointerCancel(e){finishPointer(e,true);}
  canvas.addEventListener('pointerdown',pointerDown);
  canvas.addEventListener('pointermove',pointerMove);
  canvas.addEventListener('pointerup',pointerUp);
  canvas.addEventListener('pointercancel',pointerCancel);
  canvas.addEventListener('lostpointercapture',e=>{if(activePointerId!==null)finishPointer(e,true);});
  function updateLayers(){
    const host=$('layerList');if(!host)return;host.innerHTML='';$('layerCount').textContent=String(state.objects.length);
    if(!state.objects.length){const empty=document.createElement('p');empty.className='layers-empty';empty.textContent='Draw an object to create its layer.';host.append(empty);return;}
    [...state.objects].reverse().forEach((o,reverseIndex)=>{
      const index=state.objects.length-1-reverseIndex,row=document.createElement('div');row.className='layer-row'+(o.id===state.selected?' selected':'');
      const select=document.createElement('button');select.className='layer-name';select.textContent=o.name||o.type;select.title='Select '+(o.name||o.type);select.addEventListener('click',()=>{state.selected=o.id;updateInspector();render();updateTimeline();});
      const visibility=document.createElement('button');visibility.className='layer-action';visibility.textContent=o.visible===false?'○':'◉';visibility.title=o.visible===false?'Show layer':'Hide layer';visibility.setAttribute('aria-label',visibility.title);visibility.addEventListener('click',()=>{snapshot();o.visible=o.visible===false;if(!o.visible&&state.selected===o.id)state.selected=null;render();updateInspector();updateTimeline();});
      const lock=document.createElement('button');lock.className='layer-action';lock.textContent=o.locked?'▣':'◇';lock.title=o.locked?'Unlock layer':'Lock layer';lock.setAttribute('aria-label',lock.title);lock.addEventListener('click',()=>{snapshot();o.locked=!o.locked;render();updateInspector();updateTimeline();});
      const rename=document.createElement('button');rename.className='layer-action';rename.textContent='✎';rename.title='Rename layer';rename.addEventListener('click',()=>{const name=prompt('Layer name:',o.name||o.type);if(name&&name.trim()){snapshot();o.name=name.trim().slice(0,48);updateLayers();}});
      const up=document.createElement('button');up.className='layer-action';up.textContent='↑';up.title='Bring forward';up.disabled=index===state.objects.length-1;up.addEventListener('click',()=>{if(index>=state.objects.length-1)return;snapshot();[state.objects[index],state.objects[index+1]]=[state.objects[index+1],state.objects[index]];updateLayers();render();updateTimeline();});
      const down=document.createElement('button');down.className='layer-action';down.textContent='↓';down.title='Send backward';down.disabled=index===0;down.addEventListener('click',()=>{if(index<=0)return;snapshot();[state.objects[index],state.objects[index-1]]=[state.objects[index-1],state.objects[index]];updateLayers();render();updateTimeline();});
      row.append(select,visibility,lock,rename,up,down);host.append(row);
    });
  }
  function updateInspector(){
    updateLayers();
    const raw=state.objects.find(o=>o.id===state.selected),o=raw&&pose(raw);
    $('selectionInfo').innerHTML=o?'<span class="selection-icon">◇</span><p>'+o.type.toUpperCase()+'</p><small>Position '+Math.round(o.x)+', '+Math.round(o.y)+' · Rotation '+Math.round(o.rotation)+'°</small>':'<span class="selection-icon">◇</span><p>No object selected</p><small>Select an object on the canvas to inspect it.</small>';
    $('deleteObjectBtn').disabled=!o;
    $('transformFrameLabel').textContent='FRAME '+String(state.frame).padStart(2,'0');
    const fields={transformX:o?.x,transformY:o?.y,transformW:o?.w,transformH:o?.h,transformRotation:o?.rotation,transformOpacity:o?o.opacity*100:undefined};
    Object.entries(fields).forEach(([id,value])=>{
      const field=$(id);field.disabled=!o||raw.locked;
      if(value!==undefined)field.value=String(Math.round(value*100)/100);
      else field.value='';
    });
  }
  function applyTransform(property,value){
    const raw=state.objects.find(o=>o.id===state.selected);
    if(!raw||raw.locked||!Number.isFinite(value))return;
    const values=pose(raw);
    values[property]=property==='opacity'?Math.max(0,Math.min(1,value)):property==='w'||property==='h'?Math.max(1,value):value;
    snapshot();
    state.objects=state.objects.map(o=>o.id===raw.id?Engine.recordKeyframe(o,state.frame,values):o);
    render();updateInspector();updateTimeline();
    toast('Transform updated · keyframe at frame '+state.frame);
  }
  [
    ['transformX','x',v=>v],
    ['transformY','y',v=>v],
    ['transformW','w',v=>v],
    ['transformH','h',v=>v],
    ['transformRotation','rotation',v=>v],
    ['transformOpacity','opacity',v=>v/100]
  ].forEach(([id,property,convert])=>{
    $(id).addEventListener('change',e=>{
      const value=Number(e.target.value);
      if(e.target.value.trim()===''||!Number.isFinite(value)){updateInspector();return;}
      applyTransform(property,convert(value));
    });
  });
  function addKeyframe(){
    const raw=state.objects.find(o=>o.id===state.selected);if(!raw){toast('Select an object first');return;}
    snapshot();const evaluated=pose(raw);state.objects=state.objects.map(o=>o.id===raw.id?Engine.recordKeyframe(o,state.frame,evaluated):o);
    updateTimeline();render();toast('Keyframe recorded at frame '+state.frame);
  }
  function updateTimeline(){
    const ruler=$('ruler'),lane=$('objectLane'),labels=$('trackLabels');
    ruler.innerHTML='';lane.innerHTML='';labels.innerHTML='<div class="track-label-head">OBJECT / AUDIO</div>';
    const width=state.total*28,step=state.total>480?10:1;ruler.style.width=lane.style.width=width+'px';
    for(let i=1;i<=state.total;i+=step){const tick=document.createElement('div');tick.className='ruler-tick';tick.style.width=(28*step)+'px';const label=document.createElement('span');label.textContent=String(i).padStart(2,'0');tick.append(label);ruler.append(tick);}
    const makePlayhead=()=>{const p=document.createElement('div');p.className='playhead';p.style.left=((state.frame-1)*28)+'px';return p;};
    ruler.append(makePlayhead());
    state.objects.forEach((o,index)=>{
      const label=document.createElement('div');label.className='track-label'+(o.id===state.selected?' selected':'');
      const eye=document.createElement('span');eye.className='layer-eye';eye.textContent=o.visible===false?'○':'◉';
      const swatch=document.createElement('span');swatch.className='layer-color';swatch.style.background=o.fill||'#8b7cff';
      const name=document.createElement('button');name.className='track-object-name';name.textContent=o.name||o.type;name.title='Select '+(o.name||o.type);name.addEventListener('click',()=>{state.selected=o.id;updateInspector();render();updateTimeline();});
      label.append(eye,swatch,name);labels.append(label);
      const row=document.createElement('div');row.className='track-lane object-track'+(o.id===state.selected?' selected':'');row.style.width=width+'px';
      const bar=document.createElement('div');bar.className='object-span';bar.style.width=width+'px';bar.style.background=o.fill||'#8b7cff';row.append(bar);
      Engine.normalizeObject(o).keyframes.forEach(k=>{
        const diamond=document.createElement('button');diamond.className='keyframe'+(k.frame===state.frame?' keyframe-current':'');diamond.style.left=((k.frame-1)*28+9)+'px';diamond.title='Frame '+k.frame+' · '+k.easing+' · drag to move, right-click to delete';diamond.setAttribute('aria-label','Keyframe at frame '+k.frame);
        diamond.addEventListener('click',e=>{e.stopPropagation();state.selected=o.id;setFrame(k.frame);});
        diamond.addEventListener('pointerup',e=>{
          if(!diamond.dataset.dragStart)return;
          const from=Number(diamond.dataset.dragStart);delete diamond.dataset.dragStart;
          const rect=$('timelineScroll').getBoundingClientRect(),to=Math.max(1,Math.min(state.total,Math.round((e.clientX-rect.left+$('timelineScroll').scrollLeft)/28)+1));
          if(from===to)return;
          const current=state.objects.find(item=>item.id===o.id);if(!current)return;
          const moved=Engine.moveKeyframe(current,from,to);
          if(moved.keyframes.some(kf=>kf.frame===to)&&!current.keyframes.some(kf=>kf.frame===to)){snapshot();state.objects=state.objects.map(item=>item.id===o.id?moved:item);updateTimeline();toast('Keyframe moved to frame '+to);}
          else if(!current.keyframes.some(kf=>kf.frame===to)){snapshot();state.objects=state.objects.map(item=>item.id===o.id?moved:item);updateTimeline();toast('Keyframe moved to frame '+to);}
          else toast('A keyframe already exists there');
        });
        diamond.addEventListener('pointerdown',e=>{e.stopPropagation();diamond.dataset.dragStart=String(k.frame);document.addEventListener('pointerup',upEvent=>{if(!diamond.dataset.dragStart)return;const from=Number(diamond.dataset.dragStart);delete diamond.dataset.dragStart;const rect=$('timelineScroll').getBoundingClientRect(),to=Math.max(1,Math.min(state.total,Math.round((upEvent.clientX-rect.left+$('timelineScroll').scrollLeft)/28)+1));if(from===to)return;const current=state.objects.find(item=>item.id===o.id);if(!current||current.keyframes.some(kf=>kf.frame===to)){toast('A keyframe already exists there');return;}const moved=Engine.moveKeyframe(current,from,to);snapshot();state.objects=state.objects.map(item=>item.id===o.id?moved:item);updateTimeline();toast('Keyframe moved to frame '+to);},{once:true});});
        diamond.addEventListener('contextmenu',e=>{e.preventDefault();if(k.frame===1){toast('The base keyframe cannot be deleted');return;}snapshot();state.objects=state.objects.map(item=>item.id===o.id?Engine.removeKeyframe(item,k.frame):item);updateTimeline();render();toast('Keyframe deleted');});
        row.append(diamond);
      });
      row.append(makePlayhead());lane.append(row);
    });
    state.audioTracks.forEach(track=>{
      const timing=MotionForgeAudio.clipTiming(track,state.fps),left=(track.startFrame-1)*28,clipWidth=Math.max(3,(track.trimEnd-track.trimStart)*state.fps*28);
      const label=document.createElement('div');label.className='track-label audio-track-label';label.dataset.role=track.role;
      const dot=document.createElement('span');dot.className='audio-role-dot';
      const name=document.createElement('button');name.className='track-object-name';name.textContent=track.name;name.title=track.sourceName||track.name;name.addEventListener('click',()=>{state.selectedAudioId=track.id;updateAudioInspector();updateTimeline();});
      const actions=document.createElement('span');actions.className='audio-track-actions';
      [['M', 'muted'],['S','solo']].forEach(([txt,key])=>{const b=document.createElement('button');b.textContent=txt;b.classList.toggle('active',!!track[key]);b.title=key==='muted'?'Mute track':'Solo track';b.addEventListener('click',e=>{e.stopPropagation();snapshot();track[key]=!track[key];updateTimeline();updateAudioInspector();});actions.append(b);});
      label.append(dot,name,actions);labels.append(label);
      const row=document.createElement('div');row.className='track-lane audio-lane';row.style.width=width+'px';
      const clip=document.createElement('button');clip.type='button';clip.className='audio-clip'+(state.selectedAudioId===track.id?' selected':'');clip.dataset.role=track.role;clip.style.left=left+'px';clip.style.width=Math.min(clipWidth,Math.max(3,width-left))+'px';clip.title=track.name+' · '+track.role+' · '+track.duration.toFixed(2)+'s';clip.addEventListener('click',()=>{state.selectedAudioId=track.id;updateAudioInspector();updateTimeline();});
      clip.addEventListener('pointerdown',e=>{if(e.button!==0)return;state.selectedAudioId=track.id;const startX=e.clientX,startFrame=track.startFrame;let moved=false;const up=ev=>{document.removeEventListener('pointerup',up);if(Math.abs(ev.clientX-startX)<4){updateAudioInspector();return;}const target=Math.max(1,Math.min(36000,startFrame+Math.round((ev.clientX-startX)/28)));if(target!==startFrame){snapshot();const current=state.audioTracks.find(t=>t.id===track.id);if(current)current.startFrame=target;state.total=Math.max(state.total,Math.min(36000,target+Math.ceil(track.duration*state.fps)));updateTimeline();updateAudioInspector();if(state.playing)syncAudio();toast('Audio clip moved to frame '+target);}};document.addEventListener('pointerup',up);});
      (track.peaks.length?track.peaks:Array(48).fill(.12)).forEach(peak=>{const bar=document.createElement('span');bar.className='audio-wave-bar';bar.style.height=Math.max(2,Math.round(peak*21))+'px';clip.append(bar);});
      row.append(clip,makePlayhead());lane.append(row);
    });
    const easingControl=$('keyframeEasing'),selected=state.objects.find(o=>o.id===state.selected),activeKey=selected?Engine.getKeyframeAt(selected,state.frame):null;
    if(easingControl){easingControl.disabled=!activeKey;easingControl.value=activeKey?.easing||'linear';}
    $('currentFrameLabel').textContent=String(state.frame).padStart(2,'0');$('totalFramesLabel').textContent=String(state.total).padStart(2,'0');$('objectCount').textContent=state.objects.length+' OBJECT'+(state.objects.length===1?'':'S')+' · '+state.audioTracks.length+' AUDIO';updateAudioInspector();
    const seconds=(state.frame-1)/state.fps,minutes=Math.floor(seconds/60),secs=Math.floor(seconds%60),frames=(state.frame-1)%state.fps;
    $('timecode').textContent=String(minutes).padStart(2,'0')+':'+String(secs).padStart(2,'0')+':'+String(frames).padStart(2,'0');
  }
  function setFrame(n){state.frame=Math.max(1,Math.min(state.total,n));render();updateTimeline();updateInspector();if(state.playing)syncAudio();}
  function syncAudio(){if(state.audioTracks.length)MotionForgeAudio.play(state.audioTracks,{frame:state.frame,fps:state.fps,speed:state.playbackSpeed}).catch(err=>toast('Audio playback: '+err.message));}
  function stop(){state.playing=false;cancelAnimationFrame(state.raf);MotionForgeAudio.stop();$('playBtn').textContent='▶';}
  async function play(){if(state.playing){stop();return;}if(state.frame>=state.total&&!state.loop)setFrame(1);state.playing=true;$('playBtn').textContent='Ⅱ';if(state.audioTracks.length){try{await MotionForgeAudio.play(state.audioTracks,{frame:state.frame,fps:state.fps,speed:state.playbackSpeed});}catch(err){toast('Audio playback: '+err.message);}}if(!state.playing)return;state.lastTick=0;const step=1000/(state.fps*state.playbackSpeed);
    const tick=now=>{if(!state.playing)return;if(!state.lastTick)state.lastTick=now;const elapsed=now-state.lastTick;if(elapsed>=step){const advance=Math.floor(elapsed/step);state.lastTick+=advance*step;const next=state.frame+advance;if(next>state.total&&!state.loop){state.frame=state.total;render();updateTimeline();updateInspector();stop();return;}state.frame=state.loop?((next-1)%state.total)+1:Math.min(state.total,next);if(next>state.total&&state.loop)syncAudio();render();updateTimeline();updateInspector();}state.raf=requestAnimationFrame(tick);};state.raf=requestAnimationFrame(tick);
  }
  function updateAudioInspector(){const track=state.audioTracks.find(t=>t.id===state.selectedAudioId),ids=['audioRole','audioStartFrame','audioGain','audioTrimStart','audioTrimEnd','audioPan','audioMuted','audioSolo','removeAudioBtn'];$('audioSelectionLabel').textContent=track?track.role.toUpperCase():'NONE SELECTED';ids.forEach(id=>{const el=$(id);if(el)el.disabled=!track;});if(!track)return;$('audioRole').value=track.role;$('audioStartFrame').value=track.startFrame;$('audioGain').value=track.gain;$('audioTrimStart').value=track.trimStart;$('audioTrimEnd').value=track.trimEnd;$('audioPan').value=track.pan;$('audioMuted').checked=track.muted;$('audioSolo').checked=track.solo;$('audioClipHelp').textContent=track.sourceName+' · '+track.duration.toFixed(2)+' seconds';}
  function updateAudioTrack(patch){const index=state.audioTracks.findIndex(t=>t.id===state.selectedAudioId);if(index<0)return;snapshot();state.audioTracks[index]=MotionForgeAudio.normalizeTrack({...state.audioTracks[index],...patch});updateTimeline();updateAudioInspector();if(state.playing)syncAudio();}
  function removeAudioTrack(id){const index=state.audioTracks.findIndex(t=>t.id===id);if(index<0)return;snapshot();state.audioTracks.splice(index,1);if(state.selectedAudioId===id)state.selectedAudioId=null;updateTimeline();if(state.playing)syncAudio();toast('Audio clip removed');}
  document.querySelectorAll('.tool-btn[data-tool],.mobile-tool[data-tool]').forEach(b=>b.addEventListener('click',()=>{selectTool(b.dataset.tool);document.querySelectorAll('.mobile-tool[data-tool]').forEach(x=>x.classList.toggle('active',x.dataset.tool===b.dataset.tool));}));
  $('mobileUndoBtn').addEventListener('click',undo);$('mobileRedoBtn').addEventListener('click',redo);
  $('mobileTimelineBtn').addEventListener('click',()=>{document.body.classList.toggle('timeline-collapsed');$('mobileTimelineBtn').classList.toggle('dock-active',!document.body.classList.contains('timeline-collapsed'));});
  $('mobileInspectorBtn').addEventListener('click',()=>document.body.classList.add('inspector-open'));
  $('closeInspectorBtn').addEventListener('click',()=>document.body.classList.remove('inspector-open'));
  $('canvasWrap').addEventListener('click',e=>{if(e.target===e.currentTarget&&document.body.classList.contains('inspector-open'))document.body.classList.remove('inspector-open');});
  $('fillColor').addEventListener('input',e=>{state.fill=e.target.value;$('fillHex').textContent=state.fill.toUpperCase();});
  $('strokeColor').addEventListener('input',e=>{state.stroke=e.target.value;$('strokeHex').textContent=state.stroke.toUpperCase();});
  $('strokeWidth').addEventListener('input',e=>{state.width=+e.target.value;$('strokeWidthValue').textContent=state.width+' px';});
  $('opacity').addEventListener('input',e=>{state.opacity=+e.target.value/100;$('opacityValue').textContent=e.target.value+'%';});
  $('deleteObjectBtn').addEventListener('click',()=>{if(!state.selected)return;snapshot();state.objects=state.objects.filter(o=>o.id!==state.selected);state.selected=null;render();updateInspector();updateTimeline();});
  $('undoBtn').addEventListener('click',undo);$('redoBtn').addEventListener('click',redo);$('addKeyframeBtn').addEventListener('click',addKeyframe);
  $('zoomInBtn').addEventListener('click',()=>zoom(.1));$('zoomOutBtn').addEventListener('click',()=>zoom(-.1));$('fitBtn').addEventListener('click',()=>{state.zoom=1;applyZoom();});
  function zoom(d){state.zoom=Math.max(.5,Math.min(1.5,state.zoom+d));applyZoom();}
  function applyZoom(){document.querySelector('.canvas-board').style.width=(Math.min(86,86*state.zoom))+'%';$('zoomLabel').textContent=Math.round(state.zoom*100)+'%';}
  $('onionSkinBtn').addEventListener('click',()=>{
    state.onionSkin=!state.onionSkin;
    $('onionSkinBtn').textContent='Onion Skin: '+(state.onionSkin?'On':'Off');
    $('onionSkinBtn').classList.toggle('active',state.onionSkin);
    $('onionSkinBtn').setAttribute('aria-pressed',String(state.onionSkin));
    render();
    toast('Onion Skin '+(state.onionSkin?'enabled':'disabled'));
  });
  $('playbackSpeed').addEventListener('change',e=>{state.playbackSpeed=Math.max(.25,Math.min(4,Number(e.target.value)||1));if(state.playing){stop();play();}});
  $('loopPlayback').addEventListener('change',e=>{state.loop=e.target.checked;});
  $('keyframeEasing').addEventListener('change',e=>{const raw=state.objects.find(o=>o.id===state.selected);if(!raw||!Engine.getKeyframeAt(raw,state.frame))return;snapshot();state.objects=state.objects.map(o=>o.id===raw.id?Engine.setKeyframeEasing(o,state.frame,e.target.value):o);updateTimeline();toast('Keyframe easing updated');});
  $('playBtn').addEventListener('click',()=>play());$('firstFrameBtn').addEventListener('click',()=>setFrame(1));$('lastFrameBtn').addEventListener('click',()=>setFrame(state.total));$('prevFrameBtn').addEventListener('click',()=>setFrame(state.frame-1));$('nextFrameBtn').addEventListener('click',()=>setFrame(state.frame+1));
  $('addFrameBtn').addEventListener('click',()=>{if(state.total>=36000)return;snapshot();state.total=Math.min(36000,state.total+1);setFrame(state.total);updateHistoryControls();toast('Frame '+state.total+' added');});
  $('addAudioBtn').addEventListener('click',()=>$('audioFileInput').click());
  $('audioFileInput').addEventListener('change',async e=>{const files=Array.from(e.target.files||[]);if(!files.length)return;try{if(state.audioTracks.length+files.length>64)throw Error('A project can contain at most 64 audio clips');let added=0;for(const file of files){const track=await MotionForgeAudio.importFile(file,{role:$('audioImportRole').value,startFrame:state.frame});const embedded=state.audioTracks.reduce((n,t)=>n+(t.dataUrl?.length||0),0);if(embedded+track.dataUrl.length>42*1024*1024)throw Error('Embedded audio in a project is limited to 42 MB');if(!added)snapshot();state.audioTracks.push(track);audioMedia.set(track.id,track.dataUrl);state.selectedAudioId=track.id;state.total=Math.max(state.total,Math.min(36000,track.startFrame+Math.ceil(track.duration*state.fps)));added++;}updateTimeline();updateAudioInspector();updateHistoryControls();toast(added+' audio clip'+(added===1?'':'s')+' imported');}catch(err){toast(err.message||'Audio import failed');}e.target.value='';});
  ['audioRole','audioStartFrame','audioGain','audioTrimStart','audioTrimEnd','audioPan'].forEach(id=>$(id).addEventListener('change',e=>{const key={audioRole:'role',audioStartFrame:'startFrame',audioGain:'gain',audioTrimStart:'trimStart',audioTrimEnd:'trimEnd',audioPan:'pan'}[id],value=id==='audioRole'?e.target.value:Number(e.target.value);if(!Number.isFinite(value)&&typeof value==='number')return;updateAudioTrack({[key]:value});}));
  $('audioMuted').addEventListener('change',e=>updateAudioTrack({muted:e.target.checked}));
  $('audioSolo').addEventListener('change',e=>updateAudioTrack({solo:e.target.checked}));
  $('removeAudioBtn').addEventListener('click',()=>removeAudioTrack(state.selectedAudioId));
  $('fpsInput').addEventListener('change',e=>{const next=Math.max(1,Math.min(60,+e.target.value||24));if(next!==state.fps){snapshot();state.fps=next;}e.target.value=state.fps;if(state.playing){stop();play();}updateTimeline();updateHistoryControls();});
  $('exportBtn').addEventListener('click',()=>{const a=document.createElement('a');a.download='motionforge-frame-'+state.frame+'.png';a.href=canvas.toDataURL('image/png');a.click();toast('PNG frame exported');});
  CharacterStudio=window.MotionForgeCharacterEditor.init({getAssets:()=>state.characterAssets,setAssets:list=>{state.characterAssets=list;},setCurrentFrame:frame=>setFrame(Math.max(1,Math.min(state.total,frame))),onInsert:character=>{const left=(canvas.width-character.width)/2,top=(canvas.height-character.height)/2,parts=character.parts.slice().sort((x,y)=>x.order-y.order);snapshot();parts.forEach(part=>{const id=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():'part-'+Date.now()+'-'+Math.random().toString(36).slice(2);state.objects.push(normalizeLayerObject({id,type:part.type,x:left+part.x,y:top+part.y,w:part.w,h:part.h,fill:part.fill,stroke:part.stroke,width:part.width,opacity:part.opacity,rotation:part.rotation,cornerRadius:part.cornerRadius||0,name:character.name+' / '+part.name,visible:part.visible,locked:false,keyframes:[]},state.objects.length));});state.selected=state.objects[state.objects.length-1]?.id||null;render();updateInspector();updateTimeline();toast('Character inserted as '+parts.length+' editable parts');}});
  window.MotionForgeAPI=Object.freeze({
    version:'1.0',
    capabilities:['project.read','characters.list','character.create','timeline.setFrame','character.face.expression','character.face.viseme','character.face.keyframe','audio.track.create','audio.track.read','audio.track.update','audio.track.remove','audio.playback.preview'],
    getProject:()=>clone(projectData()),
    createCharacter:name=>{const asset=window.MotionForgeCharacterEditor.createTemplate();if(typeof name==='string'&&name.trim())asset.name=name.trim().slice(0,80);state.characterAssets.push(asset);CharacterStudio.setAssets(state.characterAssets);return clone(asset);},
    listCharacters:()=>clone(state.characterAssets.map(a=>({id:a.id,name:a.name,type:a.type}))),
    getCharacter:id=>{const found=state.characterAssets.find(a=>a.id===id);return found?clone(found):null;},
    getAudioTracks:()=>clone(state.audioTracks),
    addAudioTrack:raw=>{if(state.audioTracks.length>=64)throw Error('Audio track limit reached');const track=MotionForgeAudio.normalizeTrack(raw);if(!track.dataUrl)throw Error('Audio track requires an embedded audio data URL');snapshot();state.audioTracks.push(track);audioMedia.set(track.id,track.dataUrl);state.selectedAudioId=track.id;state.total=Math.max(state.total,Math.min(36000,track.startFrame+Math.ceil(track.duration*state.fps)));updateTimeline();updateAudioInspector();return clone(track);},
    updateAudioTrack:(id,patch)=>{const index=state.audioTracks.findIndex(t=>t.id===id);if(index<0)throw Error('Audio track not found');const allowed={name:1,role:1,startFrame:1,trimStart:1,trimEnd:1,gain:1,pan:1,muted:1,solo:1};const clean=Object.fromEntries(Object.entries(patch||{}).filter(([k])=>allowed[k]));snapshot();state.audioTracks[index]=MotionForgeAudio.normalizeTrack({...state.audioTracks[index],...clean});updateTimeline();updateAudioInspector();if(state.playing)syncAudio();return clone(state.audioTracks[index]);},
    removeAudioTrack:id=>{if(!state.audioTracks.some(t=>t.id===id))return false;removeAudioTrack(id);return true;},
    previewAudio:async frame=>MotionForgeAudio.play(state.audioTracks,{frame:frame||state.frame,fps:state.fps,speed:state.playbackSpeed}),

    setFrame:frame=>{setFrame(Math.max(1,Math.min(state.total,Math.floor(Number(frame)||1))));return{frame:state.frame};},
    characterFace:(assetId,command)=>{if(assetId&&!CharacterStudio.selectAsset(assetId))throw Error('Character asset not found: '+assetId);return CharacterStudio.applyFaceCommand(command||{});}
  });
  $('characterStudioBtn').addEventListener('click',()=>CharacterStudio.open());
  function projectData(){const project=ProjectModel.createProject({width:canvas.width,height:canvas.height,fps:state.fps,totalFrames:state.total,objects:state.objects,audioTracks:state.audioTracks});project.name='MotionForge Animation';project.currentFrame=state.frame;project.assets=state.characterAssets;return project;}
  $('saveProjectBtn').addEventListener('click',()=>{const blob=new Blob([ProjectModel.serialize(projectData())],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='motionforge-project.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('saveState').textContent='Saved locally';toast('Animation project saved');});
  $('openProjectBtn').addEventListener('click',()=>$('projectFileInput').click());
  $('projectFileInput').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>50*1024*1024)throw Error('Project file exceeds 50 MB');const raw=JSON.parse(await file.text()),data=ProjectModel.deserialize(raw),scene=ProjectModel.getActiveScene(data);stop();canvas.width=scene.width;canvas.height=scene.height;state.characterAssets=Array.isArray(data.assets)?data.assets.filter(asset=>asset&&asset.type==='character'):[];CharacterStudio.setAssets(state.characterAssets);audioMedia.clear();state.audioTracks=Array.isArray(scene.audioTracks)?scene.audioTracks.map(t=>{const track=MotionForgeAudio.normalizeTrack(t);if(track.dataUrl)audioMedia.set(track.id,track.dataUrl);return track;}):[];state.selectedAudioId=null;state.objects=scene.objects.map((o,i)=>normalizeLayerObject(o,i));state.fps=scene.fps;state.total=scene.durationFrames;state.frame=Math.max(1,Math.min(state.total,Math.floor(Number(raw.currentFrame)||1)));$('fpsInput').value=state.fps;state.history=[];state.future=[];state.selected=null;updateHistoryControls();render();updateInspector();updateTimeline();$('saveState').textContent=file.name;toast('Project opened');}catch(err){toast('Could not open this project file');}e.target.value='';});
  $('newProjectBtn').addEventListener('click',()=>{if(state.objects.length&&!confirm('Start a new project? Unsaved changes will be lost.'))return;stop();state.objects=[];state.audioTracks=[];audioMedia.clear();state.selectedAudioId=null;state.characterAssets=[];CharacterStudio.setAssets([]);state.history=[];state.future=[];state.selected=null;state.frame=1;state.total=48;state.fps=24;$('fpsInput').value=24;updateHistoryControls();render();updateInspector();updateTimeline();$('saveState').textContent='Local project';toast('New project ready');});
  $('ruler').addEventListener('click',e=>{const r=$('timelineScroll').getBoundingClientRect();setFrame(Math.floor((e.clientX-r.left+$('timelineScroll').scrollLeft)/28)+1);});
  document.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA'].includes(document.activeElement.tagName)||document.activeElement.isContentEditable)return;const mod=e.ctrlKey||e.metaKey;if(mod&&e.key.toLowerCase()==='z'){e.preventDefault();if(e.shiftKey)redo();else undo();return;}if(mod&&e.key.toLowerCase()==='y'){e.preventDefault();redo();return;}if(e.code==='Space'){e.preventDefault();if(state.playing)stop();else play();}if(e.key==='Delete'||e.key==='Backspace')$('deleteObjectBtn').click();if(e.key.toLowerCase()==='i')addKeyframe();const keys={v:'select',p:'pencil',r:'rect',o:'ellipse',l:'line',t:'text'};if(keys[e.key.toLowerCase()])selectTool(keys[e.key.toLowerCase()]);});
  render();updateInspector();updateTimeline();updateHistoryControls();selectTool('select');
})();