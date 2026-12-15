(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('artboard'), ctx = canvas.getContext('2d');
  const state = { tool:'select', fill:'#8b7cff', stroke:'#e9e7f2', width:4, opacity:1, zoom:1, frame:1, total:48, fps:24, objects:[], selected:null, drawing:null, history:[], future:[], playing:false, playTimer:null };
  const clone = value => JSON.parse(JSON.stringify(value));
  const toast = message => { const el=$('toast'); el.textContent=message; el.classList.add('show'); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.remove('show'),2100); };
  const hex = value => value.toUpperCase();
  function snapshot(){ state.history.push(JSON.stringify(state.objects)); if(state.history.length>60)state.history.shift(); state.future=[]; }
  function restore(list){ state.objects=JSON.parse(list); state.selected=null; render(); updateInspector(); updateTimeline(); }
  function undo(){ if(!state.history.length)return; state.future.push(JSON.stringify(state.objects)); restore(state.history.pop()); }
  function redo(){ if(!state.future.length)return; state.history.push(JSON.stringify(state.objects)); restore(state.future.pop()); }
  function drawObject(o, target=ctx, selected=false){
    target.save(); target.globalAlpha=o.opacity??1; target.lineWidth=o.width||1; target.strokeStyle=o.stroke||'#e9e7f2'; target.fillStyle=o.fill||'#8b7cff'; target.lineCap='round'; target.lineJoin='round';
    if(o.type==='pencil'){target.beginPath();o.points.forEach((p,i)=>i?target.lineTo(p.x,p.y):target.moveTo(p.x,p.y));target.stroke();}
    if(o.type==='line'){target.beginPath();target.moveTo(o.x,o.y);target.lineTo(o.x2,o.y2);target.stroke();}
    if(o.type==='rect'){target.beginPath();target.rect(o.x,o.y,o.w,o.h);target.fill();target.stroke();}
    if(o.type==='ellipse'){target.beginPath();target.ellipse(o.x+o.w/2,o.y+o.h/2,Math.abs(o.w/2),Math.abs(o.h/2),0,0,Math.PI*2);target.fill();target.stroke();}
    if(o.type==='text'){target.font='bold 34px Manrope, sans-serif';target.fillText(o.text||'Text',o.x,o.y);}
    target.restore();
    if(selected){target.save();target.setLineDash([5,4]);target.strokeStyle='#6f5ff0';target.lineWidth=1;target.strokeRect(o.x-5,o.y-5,(o.w||40)+10,(o.h||40)+10);target.restore();}
  }
  function render(){ctx.clearRect(0,0,canvas.width,canvas.height);state.objects.forEach(o=>drawObject(o,ctx,o.id===state.selected));if(state.drawing)drawObject(state.drawing);$('canvasHint').style.display=state.objects.length?'none':'block';$('objectCount').textContent=state.objects.length+' OBJECT'+(state.objects.length===1?'':'S');}
  function point(event){const r=canvas.getBoundingClientRect();return{x:(event.clientX-r.left)*canvas.width/r.width,y:(event.clientY-r.top)*canvas.height/r.height};}
  function bounds(o){return{x:o.x,y:o.y,w:o.w||45,h:o.h||45};}
  function hit(p,o){const b=bounds(o);return p.x>=b.x-8&&p.x<=b.x+b.w+8&&p.y>=b.y-8&&p.y<=b.y+b.h+8;}
  function selectTool(tool){state.tool=tool;document.querySelectorAll('.tool-btn[data-tool]').forEach(b=>b.classList.toggle('active',b.dataset.tool===tool));$('activeToolName').textContent=tool.toUpperCase();canvas.style.cursor=tool==='select'?'default':tool==='text'?'text':'crosshair';}
  function pointerDown(e){if(e.button!==0)return;const p=point(e);canvas.setPointerCapture(e.pointerId);
    if(state.tool==='select'){const found=[...state.objects].reverse().find(o=>hit(p,o));state.selected=found?.id??null;updateInspector();render();return;}
    if(state.tool==='text'){const value=prompt('Text to add:','Hello, world!');if(value){snapshot();state.objects.push({id:crypto.randomUUID(),type:'text',x:p.x,y:p.y,text:value,fill:state.fill,stroke:state.stroke,width:state.width,opacity:state.opacity});render();updateTimeline();}return;}
    snapshot();const base={id:crypto.randomUUID(),type:state.tool,x:p.x,y:p.y,w:0,h:0,fill:state.fill,stroke:state.stroke,width:state.width,opacity:state.opacity};
    state.drawing=state.tool==='pencil'?{...base,points:[p]}:base;
  }
  function pointerMove(e){const p=point(e);$('cursorPosition').textContent='X: '+Math.round(p.x)+'   Y: '+Math.round(p.y);if(!state.drawing)return;const o=state.drawing;if(o.type==='pencil')o.points.push(p);else{o.w=p.x-o.x;o.h=p.y-o.y;}render();}
  function pointerUp(){if(!state.drawing)return;const o=state.drawing;state.drawing=null;if(o.type==='pencil'||Math.abs(o.w)>2||Math.abs(o.h)>2){state.objects.push(o);state.selected=o.id;updateTimeline();updateInspector();}else{state.history.pop();}render();}
  canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerup',pointerUp);canvas.addEventListener('pointercancel',pointerUp);
  function updateInspector(){const o=state.objects.find(x=>x.id===state.selected);$('selectionInfo').innerHTML=o?'<span class="selection-icon">◇</span><p>'+o.type.toUpperCase()+'</p><small>Object selected · '+Math.round(o.x)+', '+Math.round(o.y)+'</small>':'<span class="selection-icon">◇</span><p>No object selected</p><small>Select an object on the canvas to inspect it.</small>';$('deleteObjectBtn').disabled=!o;}
  function updateTimeline(){const ruler=$('ruler'),lane=$('objectLane'),keys=$('keyframeLane');ruler.innerHTML='';lane.innerHTML='';keys.innerHTML='';const width=state.total*28;ruler.style.width=lane.style.width=keys.style.width=width+'px';for(let i=1;i<=state.total;i++){const tick=document.createElement('div');tick.className='ruler-tick';if(i===1||i%5===0){const label=document.createElement('span');label.textContent=String(i).padStart(2,'0');tick.append(label);}ruler.append(tick);}const playhead=document.createElement('div');playhead.className='playhead';playhead.style.left=((state.frame-1)*28)+'px';ruler.append(playhead);const p2=playhead.cloneNode();lane.append(p2);const p3=playhead.cloneNode();keys.append(p3);state.objects.forEach((o,i)=>{const bar=document.createElement('div');bar.style.cssText='position:absolute;left:0;top:'+(5+i*4%20)+'px;height:7px;width:'+Math.max(14,Math.min(width,Math.abs(o.w||55)))+'px;border-radius:3px;background:'+(o.fill||'#8b7cff')+';opacity:.8';lane.append(bar);});const key=document.createElement('button');key.className='keyframe';key.style.left=((state.frame-1)*28+9)+'px';key.title='Keyframe at '+state.frame;key.onclick=()=>toast('Keyframe at frame '+state.frame);keys.append(key);$('currentFrameLabel').textContent=String(state.frame).padStart(2,'0');$('totalFramesLabel').textContent=String(state.total).padStart(2,'0');$('timecode').textContent='00:00:'+String(Math.floor((state.frame-1)/state.fps)).padStart(2,'0');}
  function setFrame(n){state.frame=Math.max(1,Math.min(state.total,n));updateTimeline();}
  function stop(){state.playing=false;clearInterval(state.playTimer);$('playBtn').textContent='▶';}
  function play(){if(state.playing){stop();return;}state.playing=true;$('playBtn').textContent='Ⅱ';state.playTimer=setInterval(()=>{if(state.frame>=state.total){setFrame(1);}else setFrame(state.frame+1);},1000/state.fps);}
  document.querySelectorAll('.tool-btn[data-tool]').forEach(b=>b.addEventListener('click',()=>selectTool(b.dataset.tool)));
  $('fillColor').addEventListener('input',e=>{state.fill=e.target.value;$('fillHex').textContent=hex(state.fill);});
  $('strokeColor').addEventListener('input',e=>{state.stroke=e.target.value;$('strokeHex').textContent=hex(state.stroke);});
  $('strokeWidth').addEventListener('input',e=>{state.width=+e.target.value;$('strokeWidthValue').textContent=state.width+' px';});
  $('opacity').addEventListener('input',e=>{state.opacity=+e.target.value/100;$('opacityValue').textContent=e.target.value+'%';});
  $('deleteObjectBtn').addEventListener('click',()=>{if(!state.selected)return;snapshot();state.objects=state.objects.filter(o=>o.id!==state.selected);state.selected=null;render();updateInspector();updateTimeline();});
  $('undoBtn').addEventListener('click',undo);$('redoBtn').addEventListener('click',redo);
  $('zoomInBtn').addEventListener('click',()=>zoom(.1));$('zoomOutBtn').addEventListener('click',()=>zoom(-.1));$('fitBtn').addEventListener('click',()=>{state.zoom=1;applyZoom();});
  function zoom(delta){state.zoom=Math.max(.5,Math.min(1.5,state.zoom+delta));applyZoom();}
  function applyZoom(){document.querySelector('.canvas-board').style.width=(Math.min(86,86*state.zoom))+'%';$('zoomLabel').textContent=Math.round(state.zoom*100)+'%';}
  $('playBtn').addEventListener('click',play);$('firstFrameBtn').addEventListener('click',()=>setFrame(1));$('lastFrameBtn').addEventListener('click',()=>setFrame(state.total));$('prevFrameBtn').addEventListener('click',()=>setFrame(state.frame-1));$('nextFrameBtn').addEventListener('click',()=>setFrame(state.frame+1));
  $('addFrameBtn').addEventListener('click',()=>{state.total=Math.min(240,state.total+1);setFrame(state.total);updateTimeline();toast('Frame '+state.total+' added');});
  $('fpsInput').addEventListener('change',e=>{state.fps=Math.max(1,Math.min(60,+e.target.value||24));e.target.value=state.fps;if(state.playing){stop();play();}});
  $('exportBtn').addEventListener('click',()=>{const a=document.createElement('a');a.download='motionforge-frame.png';a.href=canvas.toDataURL('image/png');a.click();toast('PNG frame exported');});
  function projectData(){return{format:'MotionForge2D',version:1,width:canvas.width,height:canvas.height,fps:state.fps,totalFrames:state.total,objects:state.objects};}
  $('saveProjectBtn').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(projectData(),null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='motionforge-project.json';a.click();URL.revokeObjectURL(a.href);$('saveState').textContent='Saved locally';toast('Project saved as JSON');});
  $('openProjectBtn').addEventListener('click',()=>$('projectFileInput').click());
  $('projectFileInput').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{const data=JSON.parse(await file.text());if(data.format!=='MotionForge2D'||!Array.isArray(data.objects))throw new Error('Invalid project');stop();state.objects=data.objects;state.fps=data.fps||24;state.total=data.totalFrames||48;state.frame=1;$('fpsInput').value=state.fps;state.history=[];state.future=[];render();updateInspector();updateTimeline();$('saveState').textContent=file.name;toast('Project opened');}catch(err){toast('Could not open this project file');}e.target.value='';});
  $('newProjectBtn').addEventListener('click',()=>{if(state.objects.length&&!confirm('Start a new project? Unsaved changes will be lost.'))return;stop();state.objects=[];state.history=[];state.future=[];state.selected=null;state.frame=1;state.total=48;render();updateInspector();updateTimeline();$('saveState').textContent='Local project';toast('New project ready');});
  $('timelineScroll').addEventListener('click',e=>{const r=$('timelineScroll').getBoundingClientRect();const x=e.clientX-r.left+$('timelineScroll').scrollLeft;setFrame(Math.floor(x/28)+1);});
  document.addEventListener('keydown',e=>{if(['INPUT','TEXTAREA'].includes(document.activeElement.tagName))return;if(e.code==='Space'){e.preventDefault();play();}if(e.key==='Delete'||e.key==='Backspace')$('deleteObjectBtn').click();if(e.ctrlKey&&e.key.toLowerCase()==='z'){e.preventDefault();undo();}if(e.ctrlKey&&e.key.toLowerCase()==='y'){e.preventDefault();redo();}const keys={v:'select',p:'pencil',r:'rect',o:'ellipse',l:'line',t:'text'};if(keys[e.key.toLowerCase()])selectTool(keys[e.key.toLowerCase()]);});
  render();updateInspector();updateTimeline();selectTool('select');
})();