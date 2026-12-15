/* MotionForge 2D animation core — deterministic frame evaluation and keyframe interpolation. */
(() => {
  const PROPERTIES = ['x','y','w','h','rotation','opacity'];
  const clamp = (v,min,max)=>Math.max(min,Math.min(max,v));
  const clone = value => JSON.parse(JSON.stringify(value));
  const interpolate = (a,b,t,easing='linear') => {
    if(easing==='ease-in') t=t*t;
    else if(easing==='ease-out') t=1-(1-t)*(1-t);
    else if(easing==='ease-in-out') t=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
    return a+(b-a)*t;
  };
  function normalizeObject(object){
    const o=clone(object);
    o.rotation=Number.isFinite(o.rotation)?o.rotation:0;
    o.opacity=Number.isFinite(o.opacity)?o.opacity:1;
    o.keyframes=Array.isArray(o.keyframes)?o.keyframes:[];
    if(!o.keyframes.some(k=>k.frame===1)) o.keyframes.push({id:'kf-'+o.id+'-1',frame:1,values:{x:o.x||0,y:o.y||0,w:o.w||0,h:o.h||0,rotation:o.rotation,opacity:o.opacity},easing:'linear'});
    o.keyframes.sort((a,b)=>a.frame-b.frame);
    return o;
  }
  function evaluateObject(object,frame){
    const o=normalizeObject(object), keys=o.keyframes;
    let left=keys[0],right=keys[keys.length-1];
    for(let i=0;i<keys.length;i++){
      if(keys[i].frame<=frame)left=keys[i];
      if(keys[i].frame>=frame){right=keys[i];break;}
    }
    const span=right.frame-left.frame, t=span===0?0:clamp((frame-left.frame)/span,0,1);
    const result={...o};
    for(const prop of PROPERTIES){
      const fallback=Number.isFinite(o[prop])?o[prop]:0;
      const a=Number.isFinite(left.values?.[prop])?left.values[prop]:fallback;
      const b=Number.isFinite(right.values?.[prop])?right.values[prop]:a;
      result[prop]=interpolate(a,b,t,left.easing||'linear');
    }
    return result;
  }
  function recordKeyframe(object,frame,values){
    const o=normalizeObject(object), existing=o.keyframes.find(k=>k.frame===frame);
    const snapshot={};
    for(const prop of PROPERTIES)snapshot[prop]=Number.isFinite(values[prop])?values[prop]:(Number.isFinite(o[prop])?o[prop]:0);
    if(existing){existing.values=snapshot;}
    else o.keyframes.push({id:'kf-'+o.id+'-'+frame,frame,values:snapshot,easing:'linear'});
    o.keyframes.sort((a,b)=>a.frame-b.frame);
    return o;
  }
  function removeKeyframe(object,frame){
    const o=normalizeObject(object);
    if(frame===1)return o;
    o.keyframes=o.keyframes.filter(k=>k.frame!==frame);
    return o;
  }
  window.MotionForgeAnimation = {PROPERTIES,normalizeObject,evaluateObject,recordKeyframe,removeKeyframe,interpolate};
})();