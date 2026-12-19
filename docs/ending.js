// The final shot shares navigation and sleep with the six-chapter stage.
window.createEnding = function(stage, still, requestUpdate) {
  'use strict';
  const $ = s=>stage.querySelector(s);
  const face=$('.peek .strip'), peek=$('.peek'), scene=$('.scene'), yarn=$('.yarn');
  const clamp=t=>Math.min(1,Math.max(0,t));
  function smooth(x,a,b){
   const f=clamp((x-a)/(b-a));
   return f*f*(3-2*f);
  }
  const mix=(x,y,t)=>x+(y-x)*t;
  // Each page contains 4 × 3 frames. Keep the last painted frame until both
  // the next pose and its contact point can be presented on the same refresh.
  const pages=new Map();
  function sheet(key,n){
   const id=key+Math.floor(n/12);
   let page=pages.get(id);
   if(page)pages.delete(id);
   else{
     page={};
     const src=new Image();
     src.decoding='async';
     src.src='assets/ending/'+id+'.webp';
     src.decode().then(async()=>{
       if(pages.get(id)!==page)return;
       let img=src;
       if(window.createImageBitmap){
         try{img=await createImageBitmap(src)}catch{}
       }
       if(pages.get(id)!==page){img.close?.();return}
       page.img=img;
       animate();
     }).catch(()=>{page.failed=true;animate()});
   }
   pages.set(id,page);
   if(pages.size>6){
     const oldest=pages.keys().next().value;
     pages.get(oldest).img?.close?.();
     pages.delete(oldest);
   }
   return page;
  }
  const lengths={arrival:84,press:96,emerge:108,peek:132};
  function pose(el,key,n){
   if(el.dataset.pose===key+n){el.hidden=false;return true}
   const page=sheet(key,n);
   if(page.failed){el.hidden=true;return true}
   if(!page.img)return false;
   if(!still.matches&&n%12>=2&&n+12-n%12<lengths[key])sheet(key,n+12);
   const cols=4,rows=3;
   const img=page.img,sw=img.width/cols,sh=img.height/rows,c=el.firstElementChild;
   // Cap the backing surface to the largest displayed pose at this pixel density.
   const ratio=Math.min(1,window.devicePixelRatio*view.box*.56/332);
   const dw=el===face?sw:Math.ceil(sw*ratio),dh=el===face?sh:Math.ceil(sh*ratio);
   if(c.width!==dw||c.height!==dh){c.width=dw;c.height=dh}
   const ctx=c.getContext('2d',{willReadFrequently:true});
   ctx.clearRect(0,0,dw,dh);
   ctx.drawImage(img,n%cols*sw,Math.floor(n%(rows*cols)/cols)*sh,sw,sh,0,0,dw,dh);
   // On the last pull, the shoulders rise past the chest crop. Blend
   // into the planted pose at the lip, keeping the head and paws moving.
   if(key==='emerge'&&n>=84&&n<105){
     const rest=sheet(key,107).img;
     // Use the first pose of this page if the resting pose is still decoding.
     const x=rest?3*sw:0,y=rest?2*sh:0;
     const fade=ctx.createLinearGradient(0,312,0,358);
     fade.addColorStop(0,'transparent');
     fade.addColorStop(1,'black');
     ctx.save();
     ctx.globalCompositeOperation='destination-out';
     ctx.globalAlpha=smooth(n,84,89);
     ctx.fillStyle=fade;
     // End at row 380. Only the original paws may cover the front panel.
     ctx.fillRect(80,312,238,68);
     ctx.globalAlpha=1;
     ctx.globalCompositeOperation='destination-over';
     ctx.drawImage(rest||img,x+80,y+312,238,68,80,312,238,68);
     ctx.restore();
   }
   lightFur(ctx,el===face,key,n);
   el.hidden=false;
   el.dataset.pose=key+n;
   return true;
  }
  const px=v=>v+'px';
  const grasp=$('.grasp'),traveller=$('.traveller'),tread=$('.tread');
  const light=$('.window-light'),windowShade=$('.shade'),boxBack=$('.back'),front=$('.box');
  const ground=$('.ground'),wool=$('.wool'),invite=$('.invite'),playArea=$('.play');
  const ENTER=.85, CONTACT=ENTER+.5, CLIMB=ENTER+1.4, INSIDE=CLIMB+3.42, REVEAL=INSIDE+.22, END=REVEAL+1.8;
  let time=0,goal=0,last=0,frame=0,reaction=null,exit=0;
  let view, covered=false, paused=false;
  // Keep a small, soft projection on the *inside* surfaces only. The
  // projection uses the exact pose and transform being presented this frame.
  const cast=$('.box-light canvas').getContext('2d',{willReadFrequently:true});
  const matte=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
  const openingWidth=1.1735, lidHeight=.2856;
  function project(strip,paint){
    const ctx=cast, {width,height}=ctx.canvas;
    ctx.clearRect(0,0,width,height);
    if(strip.hidden)return;
    ctx.save();
    ctx.scale(width/openingWidth,height/lidHeight);
    ctx.translate(.094,lidHeight+.057);
    paint(ctx,strip.firstElementChild);
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation='source-in';
    ctx.fillStyle='#2f1b0e';
    ctx.fillRect(0,0,width,height);
    ctx.restore();
  }
  // Blend the edge with the warm lining. Work on alpha only, with no
  // per-frame pixel readbacks and no filtering of the eyes or whiskers.
  function lightFur(ctx,portrait,key,n){
    const {width:w,height:h}=ctx.canvas;
    if(matte.canvas.width!==w||matte.canvas.height!==h){
      matte.canvas.width=w;matte.canvas.height=h;
    }
    matte.fillStyle='#50311c';
    matte.fillRect(0,0,w,h);
    matte.globalCompositeOperation='destination-out';
    matte.drawImage(ctx.canvas,0,0);
    matte.globalCompositeOperation='source-over';
    ctx.save();
    ctx.globalCompositeOperation='source-atop';
    const edge=portrait?2.4:w/260;
    ctx.globalAlpha=portrait ? .33 : .48;
    ctx.drawImage(matte.canvas,-edge,-edge);
    ctx.globalAlpha=portrait ? .18 : .34;
    ctx.drawImage(matte.canvas,edge,-edge*.6);
    ctx.globalAlpha=1;
    if(portrait){
      // Portrait atlas: the cardboard cuts across row 380 of 432. The
      // wrists turn forward over the edge and stay in the window light.
      const weight=key==='peek'?1:smooth(n,52,95);
      const bounce=ctx.createLinearGradient(60,140,355,240);
      bounce.addColorStop(0,'#ffe5bc13');
      bounce.addColorStop(.45,'#ffe0b000');
      bounce.addColorStop(1,'#41240e25');
      ctx.fillStyle=bounce;
      ctx.fillRect(0,0,w,h);
      const depth=ctx.createLinearGradient(0,252,0,383);
      depth.addColorStop(0,'#32180b00');
      depth.addColorStop(.45,'#3a1d101a');
      depth.addColorStop(.85,'#381b0d56');
      depth.addColorStop(1,'#211006b5');
      ctx.globalAlpha=.72+.28*weight;
      ctx.fillStyle=depth;
      ctx.beginPath();
      ctx.moveTo(0,252);ctx.lineTo(w,252);ctx.lineTo(w,343);
      ctx.lineTo(323,343);ctx.quadraticCurveTo(278,345,272,381);
      ctx.lineTo(123,381);ctx.quadraticCurveTo(114,342,75,343);
      ctx.lineTo(0,343);ctx.fill();
    }else if(key==='press'){
      ctx.globalAlpha=smooth(n,61,93)*.35;
      ctx.fillStyle='#321b0e';ctx.fillRect(0,0,w,h);
    }
    ctx.restore();
  }
  // Portrait frames already include rim occlusion. Each paw casts its
  // own shadow as the wrist turns over the lip and takes weight.
  function showPortrait(key,n){
   if(!pose(face,key,n))return false;
   const f=key==='peek'?107:n;
   playArea.style.setProperty('--chest',smooth(f,21,88));
   playArea.style.setProperty('--left-paw',smooth(f,56,68));
   playArea.style.setProperty('--right-paw',smooth(f,71,83));
   const size=view.portrait ? .85 : .81;
   project(face,(ctx,img)=>ctx.drawImage(img,.515-.275*size,-.5034*size,.55*size,.5684*size));
   return true;
  }
  function revealPortrait(at){
   const n=Math.max(0,Math.round((at-REVEAL)*60));
   if(n>=74&&n<84)sheet('emerge',107);
   if(n>=94)sheet('peek',0);
   return n>=107?showPortrait('peek',0):showPortrait('emerge',n);
  }
  function react(kind,elapsed){
   if(still.matches)return showPortrait('peek',elapsed<.48?52:0);
   if(kind==='yarn'){
     // Let go, duck inside, then look over the rim again.
     if(elapsed<.76){
       const f=Math.round(106*(1-smooth(elapsed,0,.76)));
       if(f>12)sheet('emerge',f-12);
       return showPortrait('emerge',f);
     }
     return revealPortrait(REVEAL+Math.max(0,elapsed-.9));
   }
   // The response already contains the blink, the ear lead and the slower
   // motion of the chest. A second easing curve here would stop the turn.
   const n=Math.min(lengths.peek-1,Math.round(elapsed*60));
   if(n>=lengths.peek-24)sheet('peek',0);
   return showPortrait('peek',n);
  }
  function measure(){
   const w=stage.clientWidth,h=stage.clientHeight,portrait=w<=h;
   const box=$('.box-size').getBoundingClientRect().width;
   const startSize=Math.min(box*.90,w*.332);
   const startLeft=startSize*1.5;
   const endLeft=w*(portrait?.46:w<780?.27:.30)-box/2;
   const endY=h*(portrait?(h<640?.33:.36):.50);
   view={w,h,box,portrait,startSize,startLeft,endLeft,endY};
   delete traveller.dataset.pose;
  }
  function animate(){
   if(!frame&&!stage.hidden&&!paused&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  // Positions are relative to the box corner. The airborne centre follows
  // a gravity arc. From front-paw contact the source film carries the weight.
  const landingOffsets=[
  [-1522.53,-582.16],[-1491.05,-577.81],[-1459.98,-573.34],[-1430.68,-568.48],[-1401.82,-562.81],[-1373.81,-556.59],
  [-1346.14,-549.79],[-1319.4,-542.91],[-1292.77,-535.24],[-1266.71,-527.02],[-1241.33,-518.29],[-1217.06,-509.38],
  [-1193.36,-499.97],[-1169.95,-490.01],[-1146.69,-480.2],[-1124.83,-469.54],[-1102.91,-458.83],[-1081.22,-448.0],
  [-1059.72,-437.45],[-1039.39,-425.83],[-1018.65,-414.76],[-999.09,-403.48],[-980.26,-392.45],[-964.94,-381.57],
  [-947.21,-371.36],[-930.68,-360.56],[-915.16,-349.87],[-900.89,-340.49],[-885.84,-329.89],[-871.49,-319.81],
  [-858.0,-310.0],[-843.47,-310.0],[-828.95,-310.0],[-814.42,-310.0],[-799.37,-310.0],[-785.16,-310.0],
  [-773.79,-310.0],[-764.11,-310.0],[-755.32,-310.0],[-747.11,-310.0],[-738.89,-310.0],[-730.68,-310.0],
  [-722.47,-310.0],[-714.68,-310.0],[-707.74,-310.0],[-702.21,-310.0],[-697.58,-310.0],[-695.05,-310.0],
  [-692.89,-310.0],[-691.0,-310.0],[-690.44,-310.0],[-690.12,-310.0],[-690.69,-310.0],[-692.0,-310.0],
  [-694.25,-310.0],[-696.12,-310.0],[-697.81,-310.0],[-699.0,-310.0],[-700.12,-310.0],[-701.25,-310.0],
  [-702.19,-310.0],[-702.75,-310.0],[-703.0,-310.0],[-703.0,-310.0],[-703.0,-310.0],[-703.0,-310.0],
  [-703.0,-310.0],[-703.0,-310.0],[-703.0,-310.0],[-703.0,-310.0],[-703.18,-310.0],[-703.82,-310.0],
  [-704.45,-310.0],[-705.09,-310.0],[-705.73,-310.0],[-706.36,-310.0],[-707.0,-310.0],[-707.14,-310.0],
  [-707.29,-310.0],[-707.43,-310.0],[-707.57,-310.0],[-707.71,-310.0],[-707.86,-310.0],[-708.0,-310.0]
  ];
  function arrive(at,k){
   const n=Math.min(landingOffsets.length-1,Math.round((at-ENTER)*60));
   if(!pose(traveller,'arrival',n))return false;
   if(n>=56)sheet('press',0);
   const [x,y]=landingOffsets[n];
   const lead=1-clamp(n/30);
   traveller.style.width=px(704*k);
   traveller.style.height=px(656*k);
   traveller.style.transform='translate3d('+px((x-65*lead*lead)*k)+','+px(y*k)+',0)';
   // The shadow first gathers under the front paws, then under the hind paws.
   const approach=smooth(n,7,31),rear=smooth(n,34,54);
   const center=-315-340*(1-approach)-21*rear;
   const spread=1.34-.72*approach+.38*rear;
   tread.style.transform='translate3d('+px(center*k)+',0,0) scale('+spread+','+(1.9-.9*approach)+')';
   tread.style.opacity=approach*(.72+.28*rear);
   grasp.style.opacity=0;
   return true;
  }
  function enterBox(at){
   const k=view.box*.56/332;
   if(at<CLIMB)return arrive(at,k);
   const phase=104*(at-CLIMB)/(INSIDE-CLIMB);
   const f=Math.min(95,Math.round(phase));
   if(!pose(traveller,'press',f))return false;
   const crop=Math.round(480*Math.max(0,f-45)/50);
   const x=crop,y=64;
   const turn=smooth(phase,64,97);
   const sink=smooth(phase,80,107);
   // Her rear paws finish the climb outside the near wall. Once over the
   // lip, tip into the opening and let the opaque front panel hide her.
   const pivotX=65*smooth(phase,76,98);
   const pivotY=354*sink;
   traveller.style.width=px(768*k);
   traveller.style.height=px(640*k);
   traveller.style.transform='translate3d('+px(pivotX*k)+','+px(pivotY*k)+',0) rotate('+turn*57+'deg) translate('+px((x-702)*k)+','+px((y-350)*k)+')';
   tread.style.transform='translate3d('+px((-336+52*smooth(phase,13,31))*k)+',0,0) scale('+(1-.52*smooth(phase,16,36))+',1)';
   tread.style.opacity=1-smooth(phase,59,68);
   grasp.style.opacity=smooth(phase,28,36)*(1-smooth(phase,81,93));
   project(traveller,(ctx,img)=>{
     ctx.scale(k/view.box,k/view.box);
     ctx.translate(pivotX,pivotY);
     ctx.rotate(turn*57*Math.PI/180);
     ctx.drawImage(img,x-702,y-350,768,640);
   });
   return true;
  }
  // The shortcut joins the same portrait film as the long, scrolled arrival.
  const PARCEL=REVEAL-1.08;
  const lid=$('.lid'),leftWing=$('.flap.left'),rightWing=$('.flap.right');
  let parcel=false;
  function clearParcel(){
   scene.classList.remove('unwrapping');
   for(const el of [lid,leftWing,rightWing,wool])el.removeAttribute('style');
   yarn.style.transform='';
  }

  // A raised-cosine velocity envelope avoids a snap when the folds
  // start to move. The small rebound belongs to the paper, not the cat.
  const easeFold=(t,a,b)=>{
   const u=clamp((t-a)/(b-a));
   return u-Math.sin(2*Math.PI*u)/(2*Math.PI);
  };
  function swing(t,start,end,rest){
   const u=clamp((t-end)/.47);
   return rest*easeFold(t,start,end)+.085*Math.sin(2*Math.PI*u)*Math.sin(Math.PI*u)*(1-u);
  }
  function foldWing(el,side,angle){
   const dx=side*.235*Math.cos(angle),dy=-.235*Math.sin(angle);
   el.style.setProperty('--dx',dx);
   el.style.setProperty('--dy',dy);
   el.style.setProperty('--light',1-.14*Math.max(0,Math.sin(angle)));
  }
  const nudge=t=>.048*(easeFold(t,.43,.61)-easeFold(t,.61,.81));
  const leftAngle=t=>nudge(t)+.39*easeFold(t,.72,1.25)+swing(t,1.02,2.16,2.916);
  function openParcel(t){
   if(t>=2.65){
     if(scene.classList.contains('unwrapping'))clearParcel();
     return;
   }
   scene.classList.add('unwrapping');
   const left=leftAngle(t);
   foldWing(leftWing,1,left);
   foldWing(rightWing,-1,.35*nudge(t)+swing(t,.69,2.01,3.484));
   // Rotate the long flap around its back crease and shade the underside.
   const angle=.64*nudge(t)+swing(t,.76,1.87,1.66);
   const folded=1-easeFold(t,1.37,2.24);
   const dx=.175*Math.cos(angle)*folded;
   const dy=(.124*Math.cos(angle)-.216*Math.sin(angle))*folded-.1624*(1-folded);
   lid.style.transform='matrix(1,0,'+dx/.1624+','+(-dy/.1624)+','+(.016*view.box*folded)+',0)';
   lid.style.zIndex=dy>0?'1':'';
   // Keep the rear corners inside the crease as the lid rotates up.
   lid.style.clipPath=dy>0?'inset(0 1% 9.375% 0)':
    'polygon(0 92%,5% 0,99% 0,'+(100-folded)+'% 92%)';
   lid.style.filter='brightness('+(1+(.09-.13*Math.sin(2*angle))*folded)+')';
   if(!folded)lid.removeAttribute('style');
   // The wool rests near the front of the left wing. Use the same hinge
   // geometry for the launch position and velocity as for the last contact.
   rollWool(t,left);
  }
  const release=1.17,flight=.49,land=release+flight;
  const radius=.086, run=.141, startRoll=.59, corner=.148;
  const coastTime=.58, vx=corner/(flight+coastTime/2);
  const speed=vx/Math.cos(leftAngle(release));
  const endSlope=speed*(release-startRoll)/run;
  const liftOff=.617+.026;
  const vertical=-speed*Math.sin(leftAngle(release));
  const gravity=2*(liftOff+vertical*flight)/(flight*flight);
  function rollWool(t,angle){
   const u=clamp((t-startRoll)/(release-startRoll));
   const remaining=run*(1-u*u*(3-endSlope+(endSlope-2)*u));
   const air=clamp((t-release)/flight)*flight;
   const rebound=(delay,duration)=>{
     const f=clamp((t-land-delay)/duration);
     return gravity*duration*duration*f*(1-f)/2;
   };
   const height=t<release ? liftOff+remaining*Math.sin(angle) :
     liftOff+air*(vertical-.5*gravity*air)+rebound(0,.178)+rebound(.178,.069);
   const coast=clamp((t-land)/coastTime);
   const x=t<release ? corner+remaining*Math.cos(angle) :
     (corner-vx*air)*(1-coast)*(1-coast);
   const travel=px(x*view.box),rise=px(-height*view.box);
   yarn.style.transform='translate3d('+travel+','+rise+',0) rotate('+(x/radius)+'rad)';
   wool.style.setProperty('--counter',(-x/radius)+'rad');
   wool.style.setProperty('--rest',smooth(t,land+.20,land+coastTime));
   wool.style.setProperty('--roll-x',travel);
   wool.style.setProperty('--surface-y',rise);
   wool.style.setProperty('--on-lid',1-smooth(t,release-.05,release+.055));
   wool.style.setProperty('--spread',1+Math.min(.5,height*1.85));
   wool.style.setProperty('--contact',smooth(t,land-.26,land)/(1+height*12));
   wool.style.setProperty('--loose',(14+94*smooth(t,land,land+.74))+'%');
   wool.style.setProperty('--thread',smooth(t,land,land+.14));
  }
  function render(at){
   const {h,box,portrait,startSize,startLeft,endLeft,endY}=view;
   // Keep the textured layers composited before they become visible.
   const reveal=Math.max(.001,smooth(at,.37,1.13));
   const moving=!parcel&&at>=ENTER&&at<INSIDE;
   const pan=parcel?1:smooth(at,CLIMB+1.66,INSIDE+.31);
   const left=mix(startLeft,endLeft,pan),y=mix(h*(portrait?.425:.48),endY,pan);
   const zoom=mix(startSize/box,1,pan);
   const invitation=parcel?1:smooth(at,INSIDE-(portrait?1.19:.24),INSIDE+.46);
   if(parcel)openParcel(at-PARCEL);
   if(moving&&!enterBox(at))return false;
   const ready=at<INSIDE||reaction||revealPortrait(at);
   if(!still.matches){
     if(at<ENTER)sheet('arrival',0);
     if(at>.08&&at<ENTER)sheet('arrival',12);
     if(at>.25&&at<ENTER)sheet('arrival',24);
     if((parcel||at>CLIMB+1.76)&&at<REVEAL)sheet('emerge',0);
     if(at>CLIMB+2.46&&at<REVEAL)sheet('emerge',12);
     if(at>INSIDE-.19&&at<REVEAL)sheet('emerge',24);
   }
   scene.style.transform='translate3d('+px(left)+','+px(y)+',0) scale('+zoom+')';
   traveller.style.visibility=tread.style.visibility=moving?'visible':'hidden';
   if(!moving)grasp.style.opacity=0;
   const hideCast=(parcel&&at<REVEAL)||at<CLIMB || (at>=INSIDE && at<REVEAL);
   if(cast.canvas.hidden!==hideCast)cast.canvas.hidden=hideCast;
   light.style.opacity=reveal;
   windowShade.style.opacity=.07+.83*reveal;
   boxBack.style.opacity=front.style.opacity=ground.style.opacity=wool.style.opacity=reveal;
   invite.style.opacity=invitation;
   invite.style.transform='translate(-50%,calc(-50% + '+(18*(1-invitation))+'px))';
   playArea.style.opacity=at>=REVEAL&&ready?1:0;
   stage.style.opacity=smooth(at,.02,.57)*(1-smooth(exit,0,.38));
   stage.inert=!goal||invitation<.42;
   peek.inert=yarn.inert=at<END||!ready;
   stage.dataset.beat=exit?'return':parcel&&at<REVEAL?'parcel':at<ENTER?'fade':at<CONTACT?'air':at<CLIMB?'land':at<CLIMB+.7?'look':at<INSIDE?'climb':at<REVEAL?'inside':'peek';
   // Only notify the shared camera when it can suspend/resume the sleep film.
   const opaque=at>=.57&&goal===END;
   if(covered!==opaque){covered=opaque;requestUpdate()}
   return !!ready;
  }
  function reset(){
   if(parcel)clearParcel();
   parcel=false;
   cancelAnimationFrame(frame);
   frame=time=goal=last=exit=0;
   reaction=null;
   stage.hidden=stage.inert=true;
   stage.style.opacity=0;
   delete stage.dataset.beat;
   covered=false;
   yarn.getAnimations().forEach(a=>a.cancel());
   for(const page of pages.values())page.img?.close?.();
   pages.clear();
  }
  // The header shortcut exposes the link while the box is still opening.
  // Let the cat finish emerging (or playing with the yarn) before reacting.
  let paperPending=false;
  const ticket=window.createTicket?.(stage, $('[data-download-dmg]'), still, ()=>{
   if(still.matches||!goal)return;
   paperPending=true;
   animate();
  });
  function tick(now){
   frame=0;
   if(document.hidden||paused||stage.hidden)return;
   const dt=last?Math.min(.05,(now-last)/1000):0;
   last=now;
   if(!goal){
     exit+=dt;
     if(exit>=.38)return reset();
   }else exit=Math.max(0,exit-dt);
   const next=goal?Math.min(END,time+dt):time;
   const ready=render(next);
   if(ready)time=next;
   if(reaction){
     const elapsed=reaction.elapsed+dt;
     const done=elapsed>=(still.matches ? .52 : reaction.kind==='yarn' ? 2.72 : lengths.peek/60);
     if(done){
       if(showPortrait('peek',0))reaction=null;
     }else if(react(reaction.kind,elapsed))reaction.elapsed=elapsed;
   }
   if(paperPending&&time===END&&!reaction){
     paperPending=false;
     play('tilt');
   }
   if(!ready||time!==goal||exit||reaction)animate();
   else last=0;
  }
  function play(kind){
   if(reaction||time<END||goal!==END)return;
   reaction={kind,elapsed:0};
   if(kind==='tilt'&&!still.matches)sheet('peek',12);
   if(kind==='yarn'&&!still.matches){
     sheet('emerge',106);sheet('emerge',94);
     yarn.animate({transform:['none','translateX(-19%) rotate(-23deg)','none']},{duration:1010,easing:'ease-in-out'});
   }
   animate();
  }
  peek.onclick=()=>play('tilt');
  yarn.onclick=()=>play('yarn');

  // Scroll selects a shot. Its action then runs on a clock, independent of
  // trackpad momentum. Backtracking far enough re-arms the entrance.
  function update(progress,direct,visible){
   const wasPaused=paused;
   paused=!visible;
   if(paused!==wasPaused)last=0;
   const wasGoal=goal;
   if(progress>.32)goal=END;
   else if(progress<.14)goal=0;
   if((wasGoal&&!goal)||direct){
     paperPending=false;
     ticket?.reset();
   }
   if(!goal){
     if(!stage.hidden){
       if(still.matches||!time){reset();return false}
       stage.inert=true;
       covered=false;
       animate();
     }
     return false;
   }
   const entering=stage.hidden;
   if(entering){
     stage.hidden=false;
     measure();
   }
   if(direct || (still.matches&&(time<END||exit))){
     reaction=null;
     if(parcel)clearParcel();
     parcel=direct==='parcel'&&!still.matches;
     time=parcel?PARCEL:END;
     last=exit=0;
     render(time);
   }else if(entering && !still.matches){
     sheet('arrival',0);
     sheet('arrival',12);
   }
   if(entering||wasGoal!==goal||wasPaused||direct||still.matches)animate();
   return covered;
  }
  window.addEventListener('resize',()=>{
   if(!stage.hidden){measure();animate()}
  });
  document.addEventListener('visibilitychange',()=>{last=0;animate()});
  still.addEventListener('change',()=>{reaction=null;paperPending=false;animate()});
  return {update};
};
