// A single lens and a single animal, from the last window to the play floor.
window.createNearScene = function(frame, motion) {
  'use strict';
  const $ = s => frame.querySelector(s);
  const root=$('.near'), floor=$('.sill'), shade=$('.paw-shadow');
  const portrait=$('.portrait'), play=$('.pastime'), touch=$('#touch'), fly=$('.butterfly');
  const canvas=touch.querySelector('canvas'), wings=fly.querySelector('canvas');
  const choices=[...play.querySelectorAll('button')];
  const clips=window.nearClips, caption=$('.rest-copy');
  let quiet=0, fade=0, wakeLabel='', pendingActivity='', lastPose=null;
  const bed=['fold','yawn','sink','sleep','wake','doze','asleep','stir'];
  const sleeping=()=>phase==='sleep'||phase==='asleep';
  const mix=(a,b,t)=>a+(b-a)*t, clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
  function ease(t,a=0,b=1) { const f=clamp((t-a)/(b-a));return f*f*(3-2*f) }
  const px=v=>v+'px';
  // WebKit may rasterize a decoded WebP on its first draw. Prepare the
  // bitmap before the playhead reaches it, including in local file previews.
  // The six small butterfly sheets loop faster than a single cat action.
  const pages=new Map(), wingPages=new Map();
  function discard(cache,key){
    cache.get(key).img?.close?.();
    cache.delete(key);
  }
  function clearPages(){
    for(const cache of [pages,wingPages])for(const key of cache.keys())discard(cache,key);
  }
  async function preparePage(cache,key,entry){
    const source=new Image();
    source.decoding='async';
    source.src='assets/near/'+key+'.webp';
    try{
      await source.decode();
      if(cache.get(key)!==entry)return;
      let img=source;
      if(window.createImageBitmap){
        try{img=await createImageBitmap(source)}catch{/* Decoded image remains usable. */}
      }
      if(cache.get(key)!==entry){img.close?.();return}
      entry.img=img;
      entry.ready=true;
    }catch{
      if(cache.get(key)!==entry)return;
      entry.failed=true;
    }
    request();
  }
  function load(name,i=0){
    const key=name+Math.floor(i/12),cache=name==='wing'?wingPages:pages;
    let entry=cache.get(key);
    if(entry)cache.delete(key);
    else{
      entry={ready:false};
      preparePage(cache,key,entry);
    }
    cache.set(key,entry);
    if(cache===pages&&pages.size>4)discard(pages,pages.keys().next().value);
    return entry;
  }
  // Use the filmed rise of the ribs, but keep the paws, chin and tail on
  // the final settled frame. Coordinates are in the unmirrored 1280×720 shot.
  const ribs={x:460,y:320,w:320,h:228};
  const inhaleFrame={down:66,doze:60};
  let breathLayer, breathMask, paintedBreath=0;
  function breathe(ctx,name,amount){
    const [clip,rest]=ranges[name==='down'||name==='wake'?'sleep':'asleep'];
    const frame=mix(rest,inhaleFrame[clip],amount);
    const lo=Math.floor(frame), hi=Math.ceil(frame);
    const a=load(clip,lo), b=hi===lo?a:load(clip,hi);
    if(!a.ready||!b.ready)return false;
    const {x,y,w,h}=ribs;
    if(!breathLayer){
      const layer=()=>Object.assign(document.createElement('canvas'),{width:w,height:h});
      breathLayer=layer().getContext('2d');
      breathMask=layer();
      const mask=breathMask.getContext('2d');
      mask.scale(w/2,h/2);
      const feather=mask.createRadialGradient(1,1,.48,1,1,1);
      feather.addColorStop(0,'black');
      feather.addColorStop(1,'transparent');
      mask.fillStyle=feather;
      mask.fillRect(0,0,2,2);
    }
    const [left,top,width,height]=clips[clip];
    function sampleRibs(img,i,weight){
      const sw=img.width/4, sh=img.height/3;
      breathLayer.globalAlpha=weight;
      breathLayer.drawImage(img,(i%4+(x-left)/width)*sw,(Math.floor(i%12/4)+(y-top)/height)*sh,
        w*sw/width,h*sh/height,0,0,w,h);
    }
    // Interpolate adjacent frames in premultiplied alpha, including the fine
    // fur against the paper. Replace only the feathered area, even when flipped.
    breathLayer.globalCompositeOperation='copy';
    sampleRibs(a.img,lo,1-(frame-lo));
    if(hi!==lo){
      breathLayer.globalCompositeOperation='lighter';
      sampleRibs(b.img,hi,frame-lo);
    }
    breathLayer.globalAlpha=1;
    breathLayer.globalCompositeOperation='destination-in';
    breathLayer.drawImage(breathMask,0,0);
    ctx.globalCompositeOperation='destination-out';
    ctx.drawImage(breathMask,x,y);
    ctx.globalCompositeOperation='lighter';
    ctx.drawImage(breathLayer.canvas,x,y);
    return true;
  }
  function draw(node,name,index,flip=false,breath=0) {
    const key=name+index+flip;
    const same=node.dataset.frame===key;
    if(same&&(node!==canvas||paintedBreath===breath))return true;
    const [x,y,w,h,count]=clips[name], entry=load(name,index);
    if(entry.failed){
      if(node===wings){fly.hidden=true;return true}
      if(name!=='blink')return draw(node,'blink',0,flip);
      return false;
    }
    if(!entry.ready)return false;
    if(!motion.matches && !sleeping() && index%12>=2 && index+12-index%12<count)load(name,index+12);
    if(name==='peek'&&index>=64)load('peek',0);
    const img=entry.img, sw=img.width/4, sh=img.height/3;
    const ctx=node.getContext('2d');
    if(!same)ctx.clearRect(0,0,node.width,node.height);
    ctx.save();
    if(flip){ctx.translate(node.width,0);ctx.scale(-1,1)}
    if(same){
      // Only the breathing region changed. Keep all contact pixels untouched.
      const {x,y,w,h}=ribs;
      ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
      ctx.clearRect(x,y,w,h);
    }
    if(name==='tail'){ctx.translate(0,678);ctx.scale(1,-1)}
    const area=node===wings?[0,0,node.width,node.height]:[x,y,w,h];
    ctx.drawImage(img,index%4*sw,Math.floor(index%12/4)*sh,sw,sh,...area);
    // Upscaling can sample the next cell's tail root in the clear margin above the tip.
    if(name==='tail')ctx.clearRect(x,y+h-3,w,3);
    if(node===canvas)paintedBreath=breath&&breathe(ctx,name,breath)?breath:0;
    ctx.restore();
    node.dataset.frame=key;
    node.dataset.action=name;
    return true;
  }
  const day=['wash','groom','itch'];
  // Draw once per forward visit, including direct links. Crossing a scroll
  // threshold twice within the same visit must not change her pose.
  let seatedVisit=0, slot=0, loungeAt=0, activity=null, lastWasSide=false;
  function chooseActivity() {
    if(slot===0)loungeAt=lastWasSide?1+Math.floor(Math.random()*2):Math.floor(Math.random()*3);
    lastWasSide=slot===loungeAt;
    slot=(slot+1)%3;
    return lastWasSide?'lower':day[seatedVisit++%day.length];
  }
  // The middle of rest_side_v2 matches both ends of watch, swat and softTilt.
  // Retain its forward sit-down and get-up, including the returning tail.
  // Down[30] is the resting chest pose at both ends of the yawn.
  // The standing and reclining films each have their own matching wake-up.
  const ranges={
    lower:['recline',0,56], reclined:['recline',37,19], up:['recline',56,40],
    fold:['down',0,31], sink:['down',30,53], sleep:['down',82,1],
    asleep:['doze',71,1], stir:['stir',0,83]
  };
  const sidePoses=['lower','reclined','watch','swat','softTilt','up'];
  const restPose={wake:35,stir:64,lower:55,watch:44,softTilt:29,swat:48,sight:63,wash:39,tilt:34,wave:31,spot:27,leap:38,yarn:75,itch:35,groom:95};
  const durations={fold:1.11,yawn:2.06,sink:1.89,sleep:3.8,wake:2.45,doze:2.36,asleep:3.8,stir:2.64,
    rise:1.25,sit:1.32,turn:1.54,spot:1.96,leap:1.8,probe:1.9,
    tilt:1.55,wave:1.68,blink:1.95,tail:2.48,peek:4.65,
    wash:3.3,groom:4.9,listen:4.55,finish:4.05,itch:4.85,shake:4.05,
    lower:1.77,reclined:1.04,watch:3.86,swat:3.5,softTilt:1.95,up:1.06,sight:3.92};
  let active=false, id=0, previous=0, seconds=0, idle=0, phase='blink', elapsed=0;
  let reaction='', toy='fly', facing=1;
  let close=0,wide=0,mode='',layout, wing=0, aimX=0, aimY=0, mouse=null;
  let hideSide=1, retreat=null, plate=null, paneSource=null, slip=0, settleSide=-1;
  // Seconds against the original 720p stage. Move the body behind the edge
  // independently of the filmed ear, eyelid and tail-tip movements.
  const hidingTracks={
    peek:{
      // Begin mid-tilt with one ear leading. Frames 71 and 0 meet eyes open.
      frames:[[0,46],[.45,49],[1.12,59],[1.48,61],[2.04,71],[2.42,78],
        [2.87,94],[3.45,114],[3.89,121],[4.55,139]],
      dip:[[0,448],[.28,353],[.48,368],[.94,183],[1.25,179],[1.48,296],
        [1.66,287],[2.08,120],[2.37,111],[2.75,27],[3.76,27],[4.06,126],
        [4.21,118],[4.58,448]],
      shift:[[0,48],[1.15,14],[1.5,37],[2.18,-31],[2.72,-44],[3.84,-44],[4.6,-12]]
    },
    tail:{
      // The curl opens after the root rises, twitches back, then trails the descent.
      frames:[[0,1],[.46,12],[.66,14],[1.19,34],[1.57,45],[1.78,40],[2.38,70]],
      dip:[[0,650],[.34,394],[.53,427],[1.08,94],[1.43,102],[1.77,168],
        [1.94,154],[2.37,650]],
      shift:[[0,-26],[.61,-12],[1.06,34],[1.75,-24],[2.34,12]]
    }
  };
  function trackValue(points,time){
    for(let i=1;i<points.length;i++){
      const [end,to]=points[i];
      if(time>end)continue;
      const [begin,from]=points[i-1];
      return mix(from,to,ease(time,begin,end));
    }
    return points[points.length-1][1];
  }
  function withdraw(){
    if(retreat||!hidingTracks[phase]||lastPose?.phase!==phase)return;
    retreat=lastPose;
    elapsed=0;
    warmed=false;
  }
  function hidePose(t){
    if(motion.matches)return {index:46,dip:112,shift:0};
    if(retreat){
      const {index,dip,shift}=retreat;
      const tail=phase==='tail';
      return {index:(index+Math.round((tail?9:5)*ease(t)))%clips[phase][4],
        dip:mix(dip,tail?650:448,ease(t,.12,.94)),shift};
    }
    const track=hidingTracks[phase], time=t*durations[phase];
    return {index:Math.round(trackValue(track.frames,time))%clips[phase][4],
      dip:trackValue(track.dip,time),shift:trackValue(track.shift,time)};
  }
  // Short blink behind the same edge before/after hide and seek.
  function duck(direction) {
    slip=direction;
    start('blink');
  }
  const runningClips=['rise','spot','leap','probe','turn','sit'];
  const atRest=['sight','blink','wash','tilt','wave','groom','listen','finish','itch','shake'];
  const duration=()=>retreat ? .36 : slip ? .52 : (durations[phase]||clips[phase][4]/24);
  function sample(t){
    if(hidingTracks[phase])return {name:phase,...hidePose(t)};
    const [name,first,count]=ranges[phase]||[phase,0,clips[phase][4]];
    const offset=motion.matches ? restPose[phase]||0 : Math.min(count-1,Math.floor(t*count));
    let breath=0;
    if(!motion.matches){
      if(sleeping())breath=ease(t,0,.38)*(1-ease(t,.38,.95));
      else if(phase==='wake'||phase==='stir')breath=wakeBreath*(1-ease(t,0,.11));
    }
    return {name,index:first+offset,breath};
  }
  // Warm the adjoining frames close to the seam, after the earlier sheets
  // have left the cache. Use the same range as the player.
  let warmed=false, wakeBreath=0;
  const following={fold:'yawn',yawn:'sink',sink:'sleep',doze:'asleep',
    groom:'listen',listen:'finish',itch:'shake',leap:'probe',probe:'turn',
    spot:'leap',turn:'leap',rise:'spot',up:'rise',wake:'sit',stir:'reclined'};
  function prepareNext(){
    let next=following[phase];
    if(hidingTracks[phase]){
      if(mode!=='play'||toy!=='find')return load('blink');
      return phase==='tail'?load('peek',hidingTracks.peek.frames[0][1]):load('tail');
    }
    if(phase==='blink')next=pendingActivity;
    if(phase==='lower')next=mode==='nap'?'doze':'reclined';
    if(mode==='nap'){
      if(runningClips.includes(phase))next=phase==='sit'?'lower':'fold';
      if(phase==='yarn')next='lower';
    }else if(mode==='play'&&phase==='wake')next=toy==='fly'?'spot':'sit';
    if(!next)return;
    const [name,index]=ranges[next]||[next,0];
    load(name,index);
  }
  function start(name) {
    if(name==='wake'||name==='stir')wakeBreath=paintedBreath;
    phase=name;elapsed=0;retreat=null;root.dataset.action=name;
    touch.setAttribute('aria-label',mode==='nap'?wakeLabel:mode==='play'?
      choices.find(b=>b.dataset.toy===toy).textContent:touch.dataset.pet);
    warmed=false;
    const first=sample(0);
    load(first.name,first.index);
    // A return from the box can skip the descent that normally warmed this page.
    if(sleeping()&&!motion.matches)load(first.name,inhaleFrame[first.name]);
    request();
  }
  function select(kind) {
    toy=kind;
    choices.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.toy===kind)));
    touch.setAttribute('aria-label',mode==='play'?choices.find(b=>b.dataset.toy===kind).textContent:touch.dataset.pet);
    if(mode==='play')load(({fly:'rise',yarn:'yarn',find:'tail'})[kind]);
    if(motion.matches)start(({fly:'leap',yarn:'yarn',find:'peek'})[kind]);
    request();
  }
  function standStill(){
    settleSide=phase==='leap'||phase==='probe'?1:-1;
    start('sit');
  }
  // Leave the toy only at a supported frame. The scroll drives the camera,
  // while the cat's landing, weight transfer and breathing run on real time.
  function windDown(){
    if(phase==='fold')return start('yawn');
    if(phase==='yawn')return start('sink');
    if(phase==='sink'||phase==='sleep')return start('sleep');
    if(phase==='doze'||phase==='asleep')return start('asleep');
    if(phase==='wake')return standStill();
    if(phase==='stir')return start('reclined');
    if(phase==='turn')facing*=-1;
    if(runningClips.includes(phase)&&phase!=='sit'){
      settleSide=phase==='leap'||phase==='probe'?1:-1;
      return start('fold');
    }
    if(phase==='peek'||phase==='tail')return duck(1);
    if(phase==='groom'||phase==='listen')return start('finish');
    if(phase==='itch')return start('shake');
    if(sidePoses.includes(phase)&&phase!=='up')return start('doze');
    return start('lower');
  }
  function next() {
    if(mode==='nap'){
      if(slip){const returning=slip>0;slip=0;return returning?start('lower'):duck(1)}
      return windDown();
    }
    if(bed.includes(phase)){
      if(phase==='fold'||phase==='yawn')return start('sink');
      if(phase==='stir')return start('up');
      if(phase==='wake'){
        if(mode==='play'&&toy==='fly')return start('spot');
        return standStill();
      }
      return start(phase==='doze'||phase==='asleep'?'stir':'wake');
    }
    if(mode==='approach'&&(phase==='blink'||phase==='reclined'))return start(phase);
    if(mode==='meet'&&runningClips.includes(phase)&&phase!=='sit'){
      if(phase==='turn')facing*=-1;
      return standStill();
    }
    if(mode==='meet'&&(hidingTracks[phase]||slip<0))return duck(1);
    if(mode==='meet'&&pendingActivity&&(phase==='blink'||phase==='sit'||phase==='yarn')){
      const action=pendingActivity;pendingActivity='';slip=0;
      return start(action);
    }
    if(slip){
      if(mode==='meet'){slip=0;return start('blink')}
      const leaving=slip<0;
      slip=0;
      if(leaving) return toy==='find'?start('tail'):duck(1);
      return toy==='fly'?start('rise'):toy==='find'?duck(-1):start('yarn');
    }
    if(sidePoses.includes(phase)){
      if(phase==='up'){
        if(mode==='play')return toy==='fly'?start('rise'):toy==='find'?duck(-1):start('yarn');
        return start('blink');
      }
      if(mode==='play')return start('up');
      if(reaction){reaction='';return start('softTilt')}
      if(phase==='lower'||phase==='softTilt'||phase==='swat')return start('reclined');
      return start(phase==='watch'?'swat':'watch');
    }
    if(mode==='play'&&atRest.includes(phase)&&phase!=='blink'){
      if(phase==='groom'||phase==='listen')return start('finish');
      if(phase==='itch')return start('shake');
      return toy==='fly'?start('rise'):toy==='find'?duck(-1):start('yarn');
    }
    if(mode!=='play') {
      if(phase==='groom') {reaction='';return start('listen')}
      if(phase==='listen')return start('finish');
      if(phase==='itch')return start('shake');
      if(reaction){const name=reaction;reaction='';return start(name)}
      if(phase!=='sight'&&idle>2.8)return start('sight');
      return start('blink');
    }
    // Exit only at a supported pose. All sitting clips share the same endpoint.
    if(phase==='turn')facing*=-1;
    if(['rise','spot','probe','leap','turn'].includes(phase)) {
      if(toy!=='fly')return standStill();
      if(phase==='rise')return start('spot');
      if(phase==='spot'||phase==='turn')return start('leap');
      if(phase==='leap')return start('probe');
      return start('turn');
    }
    if((phase==='peek'||phase==='tail')&&toy!=='find')return duck(1);
    if(phase==='tail' && toy==='find')return start('peek');
    if(phase==='peek'&&toy==='find'){hideSide*=-1;return start('tail')}
    if(phase==='yarn' && toy==='yarn')return start('blink');
    if(toy==='find')return duck(-1);
    if(toy==='yarn')return start('yarn');
    return start('rise');
  }
  function pet(click) {
    if(mode==='nap'){
      if(click&&sleeping())start(phase==='sleep'?'wake':'stir');
      else if(click&&motion.matches)start('sleep');
      return;
    }
    if(mode==='play') {
      if(toy==='find'){
        if(motion.matches)hideSide*=-1;
        else withdraw();
      }
      if(toy==='yarn'&&phase==='blink'&&!slip)start('yarn');
      if(toy==='fly'&&phase==='spot')elapsed=Math.max(elapsed,duration()*.58);
      if(motion.matches)start(toy==='fly'?(phase==='leap'?'spot':'leap'):toy==='yarn'?'yarn':'peek');
      request();return;
    }
    if(mode!=='meet')return;
    idle=0;pendingActivity='';
    reaction=sidePoses.includes(phase)?'softTilt':click?'wave':'tilt';
    if(phase==='reclined'){start('softTilt');reaction='';return}
    if((phase==='blink'&&!slip)||motion.matches){start(reaction);reaction=''}
    request();
  }
  touch.onclick=()=>pet(true);
  touch.onpointerenter=e=>{if(e.pointerType==='mouse'&&mode==='meet'&&idle>1.2)pet(false)};
  fly.onclick=()=>pet(true);
  choices.forEach(btn=>btn.onclick=()=>select(btn.dataset.toy));
  root.addEventListener('pointermove',e=>{
    if(mode==='play'&&toy==='fly'&&e.pointerType==='mouse')
      mouse={x:e.clientX,y:e.clientY,at:seconds};
  });
  touch.dataset.pet=touch.getAttribute('aria-label');
  function request(){
    if(!id&&active&&!document.hidden)id=requestAnimationFrame(tick);
  }
  function tick(now) {
    id=0;
    if(!active||document.hidden)return;
    const dt=previous?clamp((now-previous)/1000,0,.06):0;
    previous=now;seconds+=dt;
    if(mode==='meet')idle+=dt;
    const less=motion.matches;
    if(!less&&(mode!=='play'||toy!=='find'))withdraw();
    const t=clamp(elapsed/duration());
    const pose=sample(t), {name,index}=pose;
    const ready=draw(canvas,name,index,hidingTracks[phase]?hideSide>0:facing<0,pose.breath);
    if(ready){
      if(!lastPose)touch.hidden=shade.hidden=false;
      lastPose={t,phase,...pose};
      position(lastPose,dt);
    }
    if(less)return;
    if(ready){
      const finish=mode==='play'&&(toy!=='fly'&&['rise','leap','turn','probe','spot'].includes(phase)
        ||toy!=='yarn'&&phase==='yarn');
      let rate=finish?1.65:1;
      if(mode==='nap'){
        if(phase==='yarn')rate=1+1.65*ease(1-t,0,.38);
        else if(phase==='spot'||phase==='probe')rate=1.22;
        else if(phase==='blink'&&!slip)rate=1.5;
      }
      if(reaction&&['wash','itch','shake','groom','finish'].includes(phase))rate=1.9;
      if(reaction&&['watch','swat','sight','listen'].includes(phase))rate=2;
      if(mode==='play'&&sidePoses.includes(phase)&&phase!=='up')rate=1.6;
      if(mode==='approach'&&phase==='up')rate=1.6;
      if(mode==='play'&&atRest.includes(phase)&&phase!=='blink')rate=1+1.3*ease(duration()-elapsed,0,.65);
      if(mode==='play'&&phase==='blink'&&toy!=='yarn'&&!slip)rate=3;
      if(!warmed&&duration()-elapsed<.38*rate){
        warmed=true;
        prepareNext();
      }
      elapsed+=dt*rate;
      if(elapsed>=duration())next();
    }
    request();
  }
  document.addEventListener('visibilitychange',()=>{previous=0;request()});
  function position({t,index,dip:depth,shift},dt) {
    const {w,h,x,y,travel}=layout;
    // Leave space for the stretched tail and the reaching paw on narrow screens.
    const inBed=bed.includes(phase);
    const lying=phase==='lower' ? (motion.matches ? 1 : ease(t,0,.54))
      : phase==='up' ? 1-ease(t,.35,1) : +sidePoses.includes(phase);
    // Bring a returning jump back to window size before pushing in again.
    const sideScale=Math.min(layout.scale,w/(w<=760 ? 1280 : 1900));
    const carrying=mode==='meet'&&(runningClips.includes(phase)||phase==='yarn');
    const exitScale=carrying?Math.min(layout.scale,w/1320,h*.44/680):layout.scale;
    const recover=phase==='sit'?ease(t,.24,1):phase==='yarn'?ease(t,.76,1):0;
    const s=mix(mix(exitScale,layout.scale,recover),sideScale,lying);
    const copyReady=['yawn','sink','sleep','doze','asleep','reclined'].includes(phase);
    caption.style.opacity=copyReady?1:0;
    touch.inert=fade>=.99||(mode==='nap'&&!sleeping()&&!motion.matches);
    touch.style.opacity=1-fade;
    const ground=y-Math.min(58,h*.065)*lying*(1-wide)*(w<=760?1:0);
    root.style.setProperty('--floor',px(ground));
    const hiding=phase==='tail'||phase==='peek';
    // Only the airborne interval translates the root. Forepaw and hindpaw
    // contacts, anticipation, turning and recovery are baked into the frames.
    const hop=phase==='leap'?ease(t,.48,.68):['probe','turn'].includes(phase)?1:0;
    const push=phase==='rise'?ease(t):phase==='sit'?1-ease(t):1;
    const running=runningClips.includes(phase);
    let cx=x+(running?facing*(phase==='sit'?settleSide:2*hop-1)*travel*push:0);
    if(phase==='fold')cx+=facing*settleSide*travel*(1-ease(t));
    if(phase==='wake')cx-=facing*travel*ease(t);
    const lift=phase==='leap'?clamp((678-clips.leap[5][index])/130):0;
    const scale=s*(hiding?.92:1);
    let dip=slip?566*(slip<0?ease(t):1-ease(t)):0;
    if(hiding){
      dip=depth;
      cx=x+hideSide*(w*.19*(phase==='peek'?1:-1)+shift*scale);
    }
    // The button only covers the cat. The wide transparent animation cell
    // around her is outside the hit area so it never blocks scroll or tabs.
    const half=inBed?594:phase==='tail'?288:hiding?225:running?402:phase==='yarn'?460:mix(225,482,lying);
    const top=sleeping()?262:inBed?462:hiding?Math.max(44/scale,(phase==='tail'?632:444)-dip):mix(548,420,lying);
    touch.style.width=px(half*2*scale);
    touch.style.height=px(top*scale);
    touch.style.transform='translate3d('+px(cx-half*scale)+','+px(ground-top*scale)+',0)';
    canvas.style.width=px(1280*scale);canvas.style.height=px(720*scale);
    // Keep the contact plane under the paws as the shoulder and hip settle.
    let contact=hiding?678:running?673:phase==='yarn'?670:mix(658,647,lying);
    if(phase==='rise')contact=mix(658,673,ease(t));
    if(phase==='sit')contact=mix(673,658,ease(t));
    if(phase==='yarn')contact=mix(658,670,ease(t,0,.09)*(1-ease(t,.90,1)));
    if(inBed){
      contact=642;
      if(phase==='fold')contact=mix(673,658,ease(index,23,30));
      if(phase==='yawn')contact=658;
      if(phase==='sink')contact=mix(658,642,ease(index,30,43));
      if(phase==='wake')contact=mix(642,673,ease(index,33,57));
      if(phase==='doze')contact=mix(647,642,ease(index,32,47));
      if(phase==='stir')contact=mix(642,647,ease(index,50,66));
    }
    canvas.style.left=px((half-640)*scale);canvas.style.top=px((top-contact+dip)*scale);
    canvas.style.clipPath=hiding||slip?'inset(0 0 '+px((720-contact+dip)*scale)+' 0)':'';
    let width=running?656:mix(440,960,lying);
    if(phase==='rise')width=mix(440,656,ease(t));
    if(phase==='sit')width=mix(656,440,ease(t));
    if(inBed)width=phase==='fold'?mix(656,930,ease(t)):phase==='wake'?mix(1120,656,ease(t)):
      phase==='yawn'?930:phase==='sink'?mix(930,1120,ease(t)):phase==='doze'?mix(960,1120,ease(t)):
      phase==='stir'?mix(1120,960,ease(t)):1120;
    const sw=width*s;
    shade.style.width=px(sw);shade.style.height=px(36*s);
    shade.style.transform='translate3d('+px(cx-sw*.5)+','+px(ground-12*s)+',0)';
    shade.style.opacity=hiding?0:(1-fade)*(.94-.7*lift)*(1-ease(dip,0,100));
    butterfly(cx,t,dt,s,ground);
  }
  // Lead the cat through take-off, so the butterfly clears her ears.
  function travelLead(t){return layout.travel*1.3*(ease(t,.27,.51)-ease(t,.51,.69))}
  // Butterfly positions are relative to the eyes and paws in the source
  // clips. Its turn leads the corresponding head movement by a few frames.
  const gaze={
    sight:[[0,415,345],[.14,365,327],[.26,304,368],[.42,338,476],[.63,293,555],[.78,349,580],[1,490,635]],
    listen:[[0,388,395],[.16,322,401],[.39,293,506],[.61,338,536],[.83,430,530],[1,501,533]],
    watch:[[0,702,339],[.18,575,207],[.37,477,76],[.49,502,86],[.58,554,223],[.73,570,390],[1,623,382]],
    swat:[[0,620,384],[.13,533,268],[.29,509,122],[.355,523,97],[.445,642,176],[.58,702,248],[.78,630,375],[1,716,441]]
  };
  const entrySide=()=>phase==='listen'?-facing:facing;
  let wingSide=1;
  function butterfly(cx,t,dt,s,y) {
    const {w,h}=layout;
    const less=motion.matches;
    const track=mode==='meet'&&gaze[phase];
    const show=toy==='fly'&&mode!=='nap'&&!bed.includes(phase)&&(mode==='play'||wide>.035||
      (track&&!reaction&&idle>2.3&&t<(phase==='watch'?1:.80)));
    if(!wing&&show){wingSide=entrySide();aimX=0}
    if(mode==='play'&&show)wingSide=facing;
    wing=less?+show:clamp(wing+dt*(show?1.85:-1.6));
    fly.hidden=wing===0;
    if(fly.hidden)return;
    const time=less?0:seconds;
    draw(wings,'wing',Math.floor(time*42)%72,wingSide>0);
    const bob=Math.sin(time*3.6), drift=Math.cos(time*1.74);
    let dx=340+drift*58,dy=493+bob*45;
    if(track){
      const lead=Math.min(1,t+.025);
      const i=track.findIndex(point=>point[0]>=lead);
      const [a,x0,y0]=track[i-1], [b,x1,y1]=track[i];
      const u=ease(lead,a,b);
      dx=mix(x0,x1,u)+drift*12;
      dy=mix(y0,y1,u)+bob*11;
    }
    if(mode==='play') {
      dx=455+drift*70;
      if(phase==='probe'){dy=300-210*Math.sin(t*Math.PI);dx=462+drift*36}
      if(phase==='leap'){dy=462+44*Math.sin(t*Math.PI)-191*ease(t,.39,.68);dx=507+128*ease(t,.35,.66)}
      if(phase==='turn'){dx=490*Math.cos(t*Math.PI);dy=495+94*Math.sin(t*Math.PI)}
    }
    const influence=mouse&&!less?1-ease(seconds-mouse.at,.3,1.7):0;
    const lead=phase==='leap'?travelLead(t):0;
    let a=clamp(cx+wingSide*(dx*s+lead),30,w-30);
    const b=clamp(y-dy*s,h*.28,y-30);
    // Keep the insect on the cat's side of the desktop headline.
    if(mode==='meet'&&w>760){
      const clearance=ease(Math.abs(b-h*.46),.075*h,.16*h);
      a=mix(Math.min(a,w*.60-50),a,clearance);
    }
    const tx=mix(a,clamp(mouse?.x||a,36,w-36),.45*influence);
    const ty=mix(b,clamp(mouse?.y||b,h*.29,y-30),.55*influence);
    const smooth=less||!aimX?1:1-Math.exp(-dt*(track?13:7));
    aimX=mix(aimX,tx,smooth);aimY=mix(aimY,ty,smooth);
    const edge=wingSide>0?w+52:-52;
    // Arc above the caption when entering from the outer edge.
    const pathY=track&&w>760&&wingSide>0 ? mix(h*.245,aimY,ease(wing,.32,1))
      : aimY-(1-wing)*.14*h;
    fly.style.opacity=ease(wing,0,.55);
    fly.style.transform='translate3d('+px(mix(edge,aimX,ease(wing)))+','+
      px(pathY)+',0) translate(-50%,-50%) rotate('+(bob*13-4)+'deg)';
  }
  function update(c,p,visible,state,resting=false,nap=0,tail=0) {
    const fromBox=fade===1;
    quiet=nap;fade=ease(tail,.08,.36);
    root.style.setProperty('--quiet',quiet);
    touch.style.opacity=1-fade;
    const less=motion.matches;
    if(less)p=+(p>=.5);
    close=less?+(c>=.5):c;wide=less?+(p>=.5):ease(p,.07,.9);
    active=visible&&close>.015&&fade<1;
    root.hidden=close<=.015;
    root.inert=close<.65;
    root.style.opacity=ease(close,.015,.17);
    if(fade===1){
      if(!fromBox)clearPages();
      // A direct jump to the box skips the sleeping film entirely.
      shade.style.opacity=0;play.inert=true;touch.inert=true;fly.hidden=true;wing=aimX=0;
      if(mode!=='nap'||!sleeping()){
        mode='';slip=0;lastPose=null;pendingActivity='';
      }
    }
    if(!active) {
      previous=0;
      if(root.hidden&&mode){mode='';wing=idle=aimX=0;clearPages();fly.hidden=true}
      if(root.hidden){activity=null;lastPose=null;pendingActivity=''}
      if(!lastPose)touch.hidden=shade.hidden=true;
      if(root.hidden&&state.index>0&&visible&&!less)load(resting?'recline':'blink',resting?37:0);
      return;
    }
    const box=frame.getBoundingClientRect(),w=box.width,h=box.height;
    const pane=$(state.index===2?'.note-pane':'.photo-pane');
    const win=pane.getBoundingClientRect(), mount=$('#cat-mount').getBoundingClientRect();
    const small=w<=760;
    const zoom=ease(close,.17,.94);
    const perch=win.top-box.top;
    const from=clamp(mount.left+mount.width*.485,win.left+32,win.right-32);
    const startSize=clamp(mount.height*.81,70,156)/514;
    const nearSize=Math.min(h*(small?.36:.422),w*(small?.68:.39),505)/514;
    const farSize=Math.min(h*.288,w*(small?.405:.352),337)/514;
    const x=mix(from,mix(w*(small?.5:.36),w*.5,wide),zoom);
    const y=mix(perch,mix(h*(small?.69:.707),h*mix(.668,.59,quiet),wide),zoom);
    const sleepSize=Math.min(420/1172,w*(small?.73:.55)/1172,h*.19/300);
    const scale=mix(startSize,mix(nearSize,mix(farSize,sleepSize,quiet),ease(p,.015,.63)),zoom);
    layout={x,y,w,h,scale,travel:(1-quiet)*Math.min(w*.092,Math.max(0,w*.47-517*scale))};
    root.style.setProperty('--wide',wide);
    root.style.setProperty('--floor',px(y));
    root.classList.toggle('paper',state.index===2);
    // Keep the original title bar, photo or handwritten note in frame until
    // the lens has moved close enough for the details to fall out of focus.
    if(paneSource!==pane){
      plate=document.createElement('div');
      plate.className='through';
      plate.innerHTML=pane.innerHTML;
      floor.querySelector('.through')?.remove();
      floor.append(plate);
      paneSource=pane;
    }
    plate.style.width=px(win.width);plate.style.height=px(win.height);
    const magnify=1+zoom*(1.1*w/win.width-1);
    const anchoredLeft=x-(from-win.left)*magnify;
    const left=mix(anchoredLeft,-.05*w,ease(zoom,.32,1));
    plate.style.transform='scale('+magnify+')';
    plate.style.opacity=1-ease(zoom,.38,.98);
    floor.style.height=px(win.height*magnify);
    floor.style.left=px(left);
    floor.style.width=px(mix(win.width,1.1*w,zoom));
    floor.style.opacity=1-ease(wide,.18,.94);
    portrait.style.opacity=ease(close,.57,.9)*(1-ease(wide,0,.36));
    play.style.opacity=ease(wide,.49,.92)*(1-ease(quiet,0,.45));
    play.inert=wide<.67||quiet>.18;
    const target=quiet>(mode==='nap'?.10:.18)?'nap':wide>(mode==='play' ? .39 : .58) ? 'play'
      : close>(mode==='meet' ? .64 : .78) ? 'meet' : 'approach';
    const matchSill = mode==='approach' && target==='approach' && !less &&
      (resting ? phase!=='reclined' : phase==='reclined');
    if(target!==mode||matchSill||less!==root.classList.contains('still')) {
      const was=mode;
      mode=target;warmed=false;root.dataset.scene=mode;root.classList.toggle('still',less);
      mouse=null;reaction='';pendingActivity='';
      const crossingEdge=!less&&(slip||hidingTracks[phase])&&
        (was==='play'&&mode==='meet'||was==='meet'&&mode==='play');
      if(was!=='nap'&&mode!=='nap'&&!crossingEdge)slip=0;
      if(!was||mode==='approach')facing=state.facing<0?-1:1;
      if(mode==='nap'){
        touch.setAttribute('aria-label',wakeLabel);
        if(less||fromBox||fade>0){slip=0;start('sleep')}
        else if(was!=='play'&&was!=='meet') {slip=0;settleSide=-1;start('fold')}
        else if(phase==='blink'&&!slip)start('lower');
        else if(phase==='reclined')start('doze');
        else load(runningClips.includes(phase)?'down':'recline');
      }else if(mode==='play'&&was==='nap'&&!less){
        if(sleeping())start(phase==='sleep'?'wake':'stir');
        else if(phase==='reclined')start('up');
        else if(!bed.includes(phase))select(toy);
      }else if(mode==='play'&&was==='play'&&toy==='find'){
        // Switching the motion preference keeps the selected game.
        if(less)start('peek');
        else withdraw();
      }else if(mode==='play'&&crossingEdge){
        select('fly');
      }else if(mode==='play'){
        select('fly');
        if(less||!was)start('leap');
        else if(sidePoses.includes(phase)){
          if(phase==='lower'&&elapsed<.16)start('rise');
          else if(phase==='reclined')start('up');
        }else if(phase==='blink'||elapsed<.18||!atRest.includes(phase))start('rise');
      }else{
        select('fly');
        if(mode==='meet'){
          if(resting && was!=='play')activity='reclined';
          else if(!activity)activity=chooseActivity();
          idle=0;
          // Continue the blink already in progress as the lens arrives.
          if(!less&&was==='approach'&&phase==='blink'&&activity!=='reclined'){
            pendingActivity=activity;
            load((ranges[activity]||[activity])[0]);
          }else if(!less&&was==='approach'&&phase==='reclined'&&activity==='reclined'){
            load('watch');
          }else if(crossingEdge||!less&&was==='play'&&(runningClips.includes(phase)||phase==='yarn')){
            // On the way back, finish the landing and sit before grooming.
            pendingActivity=activity==='reclined'?'lower':activity;
          }else start(activity);
        }else{
          idle=wing=aimX=0;
          fly.hidden=true;
          const getUp=was==='meet'&&sidePoses.includes(phase)&&!less;
          start(resting && !less ? 'reclined' : getUp?'up':'blink');
        }
      }
    }
    // Never apply a new clip's geometry to the previous clip's pixels.
    if(lastPose&&lastPose.phase===phase)position(lastPose,0);
    request();
  }
  function translate(wake){
    wakeLabel=wake;
    touch.dataset.pet=touch.getAttribute('aria-label');
    if(mode==='nap')touch.setAttribute('aria-label',wake);
    if(mode==='play')touch.setAttribute('aria-label',choices.find(b=>b.dataset.toy===toy).textContent);
  }
  return {update,translate};
};
