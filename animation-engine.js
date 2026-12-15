/* MotionForge 2D Animation Engine 2.0
 * Deterministic keyframe evaluation, validated timing, and editable easing.
 * Keeps the v1 keyframe JSON format fully compatible.
 */
(() => {
  const PROPERTIES = ['x','y','w','h','rotation','opacity'];
  const EASINGS = ['linear','hold','ease-in','ease-out','ease-in-out','ease-in-cubic','ease-out-cubic','ease-in-out-cubic','smoothstep'];
  const clamp = (v,min,max)=>Math.max(min,Math.min(max,v));
  const clone = value => JSON.parse(JSON.stringify(value));
  const validFrame = value => Number.isFinite(Number(value)) && Number(value)>=1;
  function applyEasing(t,easing='linear'){
    t=clamp(t,0,1);
    switch(easing){
      case 'hold': return t<1?0:1;
      case 'ease-in': return t*t;
      case 'ease-out': return 1-(1-t)*(1-t);
      case 'ease-in-out': return t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
      case 'ease-in-cubic': return t*t*t;
      case 'ease-out-cubic': return 1-Math.pow(1-t,3);
      case 'ease-in-out-cubic': return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
      case 'smoothstep': return t*t*(3-2*t);
      default: return t;
    }
  }
  const interpolate=(a,b,t,easing='linear')=>a+(b-a)*applyEasing(t,easing);
  function normalizeObject(object){
    const o=clone(object||{});
    o.rotation=Number.isFinite(o.rotation)?o.rotation:0;
    o.opacity=Number.isFinite(o.opacity)?o.opacity:1;
    const source=Array.isArray(o.keyframes)?o.keyframes:[];
    const byFrame=new Map();
    for(const raw of source){
      if(!raw||!validFrame(raw.frame))continue;
      const frame=Math.floor(Number(raw.frame));
      const values={};
      for(const prop of PROPERTIES){
        const value=Number(raw.values?.[prop]);
        if(Number.isFinite(value))values[prop]=value;
      }
      byFrame.set(frame,{id:typeof raw.id==='string'?raw.id:'kf-'+o.id+'-'+frame,frame,values,easing:EASINGS.includes(raw.easing)?raw.easing:'linear'});
    }
    if(!byFrame.has(1))byFrame.set(1,{id:'kf-'+o.id+'-1',frame:1,values:{x:o.x||0,y:o.y||0,w:o.w||0,h:o.h||0,rotation:o.rotation,opacity:o.opacity},easing:'linear'});
    o.keyframes=[...byFrame.values()].sort((a,b)=>a.frame-b.frame);
    return o;
  }
  function evaluateObject(object,frame){
    const o=normalizeObject(object),keys=o.keyframes;
    frame=Math.max(1,Number.isFinite(Number(frame))?Number(frame):1);
    let left=keys[0],right=keys[keys.length-1];
    for(let i=0;i<keys.length;i++){
      if(keys[i].frame<=frame)left=keys[i];
      if(keys[i].frame>=frame){right=keys[i];break;}
    }
    const span=right.frame-left.frame,t=span===0?0:clamp((frame-left.frame)/span,0,1);
    const result={...o};
    for(const prop of PROPERTIES){
      const fallback=Number.isFinite(o[prop])?o[prop]:0;
      const a=Number.isFinite(left.values[prop])?left.values[prop]:fallback;
      const b=Number.isFinite(right.values[prop])?right.values[prop]:a;
      result[prop]=interpolate(a,b,t,left.easing);
    }
    return result;
  }
  function recordKeyframe(object,frame,values){
    const o=normalizeObject(object);
    frame=Math.max(1,Math.floor(Number(frame)||1));
    const existing=o.keyframes.find(k=>k.frame===frame);
    const snapshot={};
    for(const prop of PROPERTIES)snapshot[prop]=Number.isFinite(values?.[prop])?values[prop]:(Number.isFinite(o[prop])?o[prop]:0);
    if(existing)existing.values=snapshot;
    else o.keyframes.push({id:'kf-'+o.id+'-'+frame,frame,values:snapshot,easing:'linear'});
    o.keyframes.sort((a,b)=>a.frame-b.frame);
    return o;
  }
  function setKeyframeEasing(object,frame,easing){
    if(!EASINGS.includes(easing))throw new Error('Unsupported easing: '+easing);
    const o=normalizeObject(object),key=o.keyframes.find(k=>k.frame===Number(frame));
    if(!key)return o;
    key.easing=easing;
    return o;
  }
  function getKeyframeAt(object,frame){
    const key=normalizeObject(object).keyframes.find(k=>k.frame===Number(frame));
    return key?clone(key):null;
  }
  function moveKeyframe(object,fromFrame,toFrame){
    const o=normalizeObject(object),from=Math.max(1,Math.floor(Number(fromFrame)||1)),to=Math.max(1,Math.floor(Number(toFrame)||1));
    if(from===1||from===to||o.keyframes.some(k=>k.frame===to))return o;
    const key=o.keyframes.find(k=>k.frame===from);if(!key)return o;
    key.frame=to;key.id='kf-'+o.id+'-'+to;o.keyframes.sort((a,b)=>a.frame-b.frame);return o;
  }
  function removeKeyframe(object,frame){
    const o=normalizeObject(object);
    if(Number(frame)===1)return o;
    o.keyframes=o.keyframes.filter(k=>k.frame!==Number(frame));
    return o;
  }
  window.MotionForgeAnimation={PROPERTIES,EASINGS,normalizeObject,evaluateObject,recordKeyframe,setKeyframeEasing,getKeyframeAt,moveKeyframe,removeKeyframe,interpolate,applyEasing};
})();