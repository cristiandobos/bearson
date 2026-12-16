'use strict';
const EMBEDDED=window.parent!==window;
if(EMBEDDED)document.body.classList.add('is-embedded');
const HEAD_IMAGE='../assets/arcade/neutral.webp',LOGO_IMAGE='../assets/logo-ursu-simple.webp';
const FACE_IMAGES={effort:'../assets/arcade/effort.webp',happy:'../assets/arcade/happy.webp',angry:'../assets/arcade/angry.webp'};
'use strict';
const ROUND_MS=20000;
const SUCCESS_SCORES={squat:35,run:60,curl:24};
function successfulRound(round){return round.score>=(SUCCESS_SCORES[round.mode]??35);}
function finalMessage(round){return successfulRound(round)?'EXCELENT!':'Se putea totuși un pic mai bine';}
class ArcadeRound {
  constructor(mode='squat'){this.reset(mode);}
  reset(mode=this.mode){
    this.mode=mode;this.phase='preview';this.score=0;this.reps=0;this.combo=0;this.bestCombo=0;this.misses=0;this.perfects=0;
    this.position=0;this.motion=null;this.taps=0;this.visualTurns=0;this.lastTap=null;this.speed=0;this.maxSpeed=0;this.distance=0;this.steps=0;this.nextFoot='left';
    this.lastActionAt=null;this.idlePrompted=false;this.mood='focused';this.missStreak=0;this.momentum=0;this.tapTimes=[];this.tapRate=0;this.streakAt=null;this.lastGoodAt=null;this.streakBurstDone=false;this.curlReaction=null;this.finishPose=0;this.finishedAt=0;this.lastStep=-Infinity;this.lastCycle=-1;this.events=[];this.startAt=0;this.endAt=0;this.lastTime=0;this.pausedAt=null;
  }
  emit(type,text=''){this.events.push({type,text});}
  isIdle(now){return ['playing','paused'].includes(this.phase)&&(this.pausedAt??now)-(this.lastActionAt??this.startAt)>=3000;}
  clearStreak(){this.streakAt=null;this.streakBurstDone=false;}
  checkStreak(now){
    if(this.momentum>0&&this.streakAt!==null&&!this.streakBurstDone&&now-this.streakAt>=3000){
      this.streakBurstDone=true;this.emit('streak','BRAVO! Ține ritmul!');
    }
  }
  good(now,level){
    const previous=this.momentum;this.missStreak=0;this.lastGoodAt=now;this.momentum=level;
    this.mood=level?'happy':this.mode!=='curl'&&(previous>0||this.mood==='angry')?'angry':'focused';
    if(this.mode==='curl'||level>0){if(this.streakAt===null)this.streakAt=now;}else if(previous>0)this.clearStreak();
    this.checkStreak(now);
  }
  bad(){this.missStreak++;this.momentum=0;this.mood='angry';this.clearStreak();}
  start(now,countdown=3000){const mode=this.mode;this.reset(mode);this.phase='countdown';this.startAt=now+countdown;this.endAt=this.startAt+ROUND_MS;this.lastTime=this.startAt;}
  advance(now){
    if(this.phase==='paused')return;
    if(this.phase==='countdown'&&now>=this.startAt){this.phase='playing';this.emit('go','START!');}
    if(this.phase!=='playing')return;
    const time=Math.min(now,this.endAt);
    if(this.mode==='run'){
      const seconds=Math.max(0,time-this.lastTime)/1000,decay=Math.exp(-.85*seconds);
      this.distance+=this.speed/3.6*(1-decay)/.85;this.speed*=decay;this.score=this.distance;
      if(this.speed<7&&this.momentum){this.clearStreak();this.momentum=0;if(this.mood==='happy')this.mood='angry';}
    }
    if(this.mode==='squat'){this.visualTurns=this.squatTurnsAt(time);if(this.lastTap!==null&&time-this.lastTap>600){this.clearStreak();this.momentum=0;this.combo=0;this.tapRate=0;if(this.mood==='happy')this.mood='angry';}}
    if(this.mode==='curl'&&this.lastGoodAt!==null&&time-this.lastGoodAt>1500){this.clearStreak();this.momentum=0;if(this.mood==='happy')this.mood='focused';}
    if(time<this.endAt)this.checkStreak(time);
    if(this.isIdle(time)&&!this.idlePrompted&&time<this.endAt){this.idlePrompted=true;this.emit('idle','Alo, ne mai mișcăm și noi?');}
    this.lastTime=time;
    if(now>=this.endAt){this.finishPose=this.mode==='curl'?this.pose(this.endAt-.001):0;this.phase='finished';this.finishedAt=this.endAt;this.motion=null;this.position=0;this.emit('finish','Timpul a expirat!');}
  }
  input(now,side){
    this.advance(now);
    if(this.phase!=='playing')return false;
    this.lastActionAt=now;this.idlePrompted=false;
    if(this.mode==='squat'){
      const from=this.squatTurnsAt(now),interval=this.lastTap===null?160:now-this.lastTap;
      this.lastTap=now;this.taps++;this.position=this.taps%2;
      this.motion={from,to:this.taps,start:now,end:now+Math.max(22,Math.min(140,interval*.85))};
      if(this.position===0){this.reps++;this.score=this.reps;this.emit('rep','Încă una! Mai repede!');}
      else this.emit('move','JOS!');
      this.tapTimes=this.tapTimes.filter(t=>now-t<=1000);this.tapTimes.push(now);this.tapRate=this.tapTimes.length;
      this.combo=interval<=260?this.combo+1:1;this.bestCombo=Math.max(this.bestCombo,this.combo);
      this.good(now,this.combo>=6&&this.tapRate>=5?Math.min(3,1+Math.floor((this.tapRate-5)/2)):0);
      return true;
    }
    if(this.mode==='curl'){
      const elapsed=now-this.startAt,cycle=Math.floor(elapsed/1170),phase=(elapsed%1170)/1170;
      if(this.lastCycle===cycle){this.emit('wait','O singură încercare pe ridicare.');return false;}
      this.lastCycle=cycle;
      if(phase>=.86){
        const perfect=phase>=.95;this.reps++;this.combo++;this.bestCombo=Math.max(this.bestCombo,this.combo);
        this.score+=perfect?3:1;if(perfect)this.perfects++;
        this.curlReaction={type:perfect?'perfect':'hit',at:now};
        this.emit(perfect?'perfect':'hit',perfect?'PERFECT! +3':'Bine prins! +1');this.good(now,this.combo>=3?Math.min(3,1+Math.floor((this.combo-3)/2)):0);return true;
      }
      this.curlReaction={type:'miss',at:now};this.misses++;this.combo=0;this.bad();this.emit('miss','Prea devreme. Prinde zona portocalie!');return false;
    }
    if(side!=='left'&&side!=='right')return false;
    if(now-this.lastStep<75){this.emit('wait','Alternează pașii, fără apăsări simultane.');return false;}
    if(side!==this.nextFoot){this.speed*=.75;this.combo=0;this.misses++;this.bad();this.emit('miss','Schimbă piciorul! Stânga–dreapta.');return false;}
    this.lastStep=now;this.steps++;this.combo++;this.bestCombo=Math.max(this.bestCombo,this.combo);this.speed=Math.min(24,this.speed+2.8);this.maxSpeed=Math.max(this.maxSpeed,this.speed);
    this.nextFoot=side==='left'?'right':'left';this.emit('step',this.combo%8===0?'Ai prins viteza!':'Ține ritmul!');this.good(now,this.combo>=6&&this.speed>=10?Math.min(3,1+Math.floor((this.speed-10)/6)):0);return true;
  }
  squatTurnsAt(now){
    if(!this.motion)return this.visualTurns;
    const t=Math.max(0,Math.min(1,(now-this.motion.start)/(this.motion.end-this.motion.start)));
    return this.motion.from+(this.motion.to-this.motion.from)*t;
  }
  effort(now){
    const time=this.pausedAt??now;
    return ['preview','countdown'].includes(this.phase)?0:Math.max(0,Math.min(1,(time-this.startAt)/ROUND_MS));
  }
  pose(now){
    if(this.phase==='finished'){const t=Math.max(0,Math.min(1,(now-this.finishedAt)/950)),ease=t*t*(3-2*t);return this.finishPose*(1-ease);}
    if(this.mode==='curl'&&this.phase==='playing')return (1-Math.cos(2*Math.PI*((now-this.startAt)%1170)/1170))/2;
    return (1-Math.cos(Math.PI*this.squatTurnsAt(this.pausedAt??now)))/2;
  }
  curlPhase(now){return this.phase==='playing'?((now-this.startAt)%1170)/1170:0;}
  remaining(now){return this.phase==='preview'?ROUND_MS:Math.max(0,Math.min(ROUND_MS,this.endAt-(this.pausedAt??now)));}
  pause(now){
    this.advance(now);if(!['countdown','playing'].includes(this.phase))return;
    this.beforePause=this.phase;this.phase='paused';this.pausedAt=now;
  }
  resume(now){
    if(this.phase!=='paused')return;const delta=now-this.pausedAt;
    this.startAt+=delta;this.endAt+=delta;this.lastTime+=delta;
    if(this.motion){this.motion.start+=delta;this.motion.end+=delta;}
    if(this.lastTap!==null)this.lastTap+=delta;
    if(this.lastActionAt!==null)this.lastActionAt+=delta;
    this.tapTimes=this.tapTimes.map(t=>t+delta);if(this.streakAt!==null)this.streakAt+=delta;if(this.lastGoodAt!==null)this.lastGoodAt+=delta;
    if(this.curlReaction)this.curlReaction.at+=delta;
    if(Number.isFinite(this.lastStep))this.lastStep+=delta;
    this.phase=this.beforePause;this.pausedAt=null;
  }
}

let sweatDrops=[],nextSweatAt=0;
function resetSweat(){sweatDrops=[];nextSweatAt=0;}
function updateSweat(now,x,y,active,exhausted,intensity=0){
  sweatDrops=sweatDrops.filter(drop=>now-drop.born<drop.life);
  if(!active){nextSweatAt=0;return;}
  if(nextSweatAt===0){nextSweatAt=now+300+Math.random()*650;return;}
  intensity=Math.max(0,Math.min(1,intensity));
  const gap=(exhausted?430:700)-330*intensity,jitter=(exhausted?650:950)-500*intensity;
  if(intensity>0)nextSweatAt=Math.min(nextSweatAt,now+gap+jitter);
  if(now<nextSweatAt)return;
  nextSweatAt=now+gap+Math.random()*jitter;
  const count=1+(Math.random()<(exhausted?.18:0)+intensity*.72?1:0)+(Math.random()<intensity*.45?1:0);
  const maximum=3+Math.ceil(intensity*9);
  for(let n=0;n<count&&sweatDrops.length<maximum;n++){
    const side=Math.random()<.5?-1:1;
    sweatDrops.push({born:now,life:570+Math.random()*260,x:x+side*(48+Math.random()*7),y:y-24+Math.random()*35,vx:side*(55+Math.random()*70+intensity*40),vy:-25-Math.random()*(60+intensity*35),size:3.5+Math.random()*2.5});
  }
}
function faceExpression(round,now=round.lastTime||0){
  if(round.phase==='finished')return successfulRound(round)?'happy':'angry';
  if(round.isIdle&&round.isIdle(now))return 'angry';
  if(['playing','paused'].includes(round.phase)&&round.remaining(now)<=5000)return 'effort';
  if(['playing','paused','countdown'].includes(round.phase))return round.mood==='happy'?'happy':round.mood==='angry'?'angry':'effort';
  return 'neutral';
}
function faceImage(round,now){
  const expression=faceExpression(round,now),candidate=expressionHeads[expression];
  return candidate&&candidate.complete&&candidate.naturalWidth?candidate:head;
}
function stroke(points, color, width) {
  ctx.beginPath(); ctx.moveTo(...points[0]);
  for (const p of points.slice(1)) ctx.lineTo(...p);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke();
}
function circle(x, y, r, color) { ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fillStyle=color; ctx.fill(); }
function knee(hip, foot, side) {
  const a=88,b=94,dx=foot[0]-hip[0],dy=foot[1]-hip[1];
  const actual=Math.hypot(dx,dy),d=Math.min(actual,a+b-0.01), ux=dx/actual,uy=dy/actual;
  const along=(a*a-b*b+d*d)/(2*d), out=Math.sqrt(Math.max(0,a*a-along*along));
  return [hip[0]+along*ux+side*out*uy,hip[1]+along*uy-side*out*ux];
}
function draw(pose=0, now=0) {
  const ratio=Math.min(devicePixelRatio||1,2);
  const width=canvas.clientWidth,height=canvas.clientHeight;
  if (canvas.width!==Math.round(width*ratio)||canvas.height!==Math.round(height*ratio)) { canvas.width=Math.round(width*ratio); canvas.height=Math.round(height*ratio); }
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);
  const overhead=game.mode==='squat',sceneHeight=overhead?565:495,topRoom=overhead?70:0;
  const scale=Math.min(width/(width<500?460:600),height/sceneHeight);
  ctx.translate((width-600*scale)/2,(height-sceneHeight*scale)/2+topRoom*scale);ctx.scale(scale,scale);
  const running=game.mode==='run',curling=game.mode==='curl';
  const finished=game.phase==='finished',effort=game.effort(now),animTime=game.pausedAt??now;
  const finishMs=finished?Math.max(0,now-(game.finishedAt||0)):0;
  const smooth=value=>{const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t);};
  const settle=finished?(reducedMotion.matches?1:smooth(finishMs/800)):0,raise=finished?(reducedMotion.matches?1:smooth((finishMs-450)/1100)):0;
  const exerting=['playing','paused'].includes(game.phase),inactive=exerting&&game.isIdle&&game.isIdle(now),exhausted=exerting&&!inactive&&game.remaining(now)<=5000,sweating=exhausted;
  const breathe=sweating&&!reducedMotion.matches?Math.sin(animTime/(exhausted?90:115))*(exhausted?3:1.8):0;
  const shirt=running?'#e76817':curling?'#ef832b':'#f47a20';
  const p=reducedMotion.matches||running||curling?0:pose;
  const runPhase=game.distance*2.8, stride=running&&!reducedMotion.matches?Math.sin(runPhase)*(1-settle):0;
  const bob=running&&!reducedMotion.matches?Math.abs(Math.sin(runPhase))*-7*(1-settle):0;
  const lean=0;
  const leftLift=Math.max(0,stride),rightLift=Math.max(0,-stride);
  const leftBack=Math.max(0,-stride),rightBack=Math.max(0,stride);
  const x=300+14*p,y=250+87*p+bob,shoulderX=300-15*p-lean,shoulderY=154+87*p+bob+breathe;
  const leftHip=[x-27,y],rightHip=[x+27,y];
  const leftFoot=running?[258-8*leftLift,427-112*leftLift-36*leftBack]:[244,427];
  const rightFoot=running?[342+8*rightLift,427-112*rightLift-36*rightBack]:[356,427];
  const leftKnee=running?[263-8*leftLift,340-52*leftLift+7*leftBack]:knee(leftHip,leftFoot,-1),rightKnee=running?[337+8*rightLift,340-52*rightLift+7*rightBack]:knee(rightHip,rightFoot,1);
  if(!running){
    const bend=Math.min(1,p*3);
    for(const [hip,foot,k] of [[leftHip,leftFoot,leftKnee],[rightHip,rightFoot,rightKnee]]){
      const straight=[hip[0]+(foot[0]-hip[0])*.49,hip[1]+(foot[1]-hip[1])*.49];
      k[0]=straight[0]+(k[0]-straight[0])*bend;k[1]=straight[1]+(k[1]-straight[1])*bend;
    }
  }

  // Local warning aura follows Alex; the canvas corners stay untouched.
  if(exerting&&(game.momentum>0||game.remaining(now)<5000)){
    const glow=reducedMotion.matches?.20:.15+.20*(1+Math.sin(animTime*Math.PI*2/1300))/2;
    ctx.save();ctx.translate(shoulderX,195+bob);ctx.scale(.78,1.15);
    const aura=ctx.createRadialGradient(0,0,15,0,0,175);
    aura.addColorStop(0,'rgba(255,170,65,'+glow+')');aura.addColorStop(.52,'rgba(244,122,32,'+(glow*.65)+')');aura.addColorStop(1,'rgba(244,122,32,0)');
    ctx.fillStyle=aura;ctx.beginPath();ctx.arc(0,0,175,0,Math.PI*2);ctx.fill();ctx.restore();
  }

  // Quiet training-space cues and floor.
  ctx.strokeStyle='#ffffff0a';ctx.lineWidth=1;
  [80,180,420,520].forEach(v=>{ctx.beginPath();ctx.moveTo(v,55);ctx.lineTo(v,420);ctx.stroke();});
  ctx.fillStyle='#0a0a0a';ctx.beginPath();ctx.ellipse(300,451,153,24,0,0,Math.PI*2);ctx.fill();
  if(running){
    // Front-facing treadmill: the belt recedes behind Alex, with rails on both sides.
    ctx.beginPath();ctx.moveTo(229,316);ctx.lineTo(371,316);ctx.lineTo(416,461);ctx.quadraticCurveTo(300,485,184,461);ctx.closePath();ctx.fillStyle='#24282b';ctx.fill();
    ctx.strokeStyle='#505050';ctx.lineWidth=3;ctx.stroke();
    ctx.save();ctx.beginPath();ctx.moveTo(240,322);ctx.lineTo(360,322);ctx.lineTo(396,455);ctx.lineTo(204,455);ctx.closePath();ctx.clip();
    ctx.fillStyle='#131516';ctx.fillRect(200,315,200,150);
    const beltOffset=(game.distance*22)%26;
    for(let stripe=0;stripe<7;stripe++){
      const depth=(stripe*26+beltOffset)/170,yy=321+depth*146,half=59+depth*38;
      stroke([[300-half,yy],[300+half,yy]],'#3a3e40',1.5);
    }
    ctx.restore();
    stroke([[229,321],[189,458]],'#f47a20',4);stroke([[371,321],[411,458]],'#f47a20',4);
    stroke([[183,451],[203,279]],'#4c5154',12);stroke([[417,451],[397,279]],'#4c5154',12);
    stroke([[207,279],[230,260]],'#777b7b',9);stroke([[393,279],[370,260]],'#777b7b',9);
    ctx.fillStyle='#272a2c';ctx.beginPath();ctx.roundRect(180,451,240,22,8);ctx.fill();
    ctx.fillStyle='#f47a20';ctx.fillRect(202,463,31,3);ctx.fillRect(367,463,31,3);
  }else{
    ctx.fillStyle='#252321';ctx.beginPath();ctx.roundRect(160,426,280,32,12);ctx.fill();
    ctx.strokeStyle='#f47a2055';ctx.lineWidth=1.5;ctx.stroke();
    ctx.fillStyle='#f47a20';ctx.fillRect(193,441,24,3);ctx.fillRect(383,441,24,3);
  }

  // Legs retain their segment lengths as the knees bend.
  for(const [hip,k,foot] of [[leftHip,leftKnee,leftFoot],[rightHip,rightKnee,rightFoot]]){
    stroke([hip,k], '#e1ab85',37);stroke([k,foot],'#cf956d',28);
    stroke([hip,[hip[0]+(k[0]-hip[0])*.55,hip[1]+(k[1]-hip[1])*.55]],'#1c2228',46);
    if(running){
      const forward=foot===leftFoot?leftLift:rightLift,back=foot===leftFoot?leftBack:rightBack;
      stroke([[foot[0],foot[1]-18],foot],'#f0eee8',22);
      ctx.save();ctx.translate(foot[0],foot[1]+6);ctx.rotate((foot===leftFoot?-1:1)*(.08+back*.32));
      ctx.scale(1+forward*.13,1-back*.28);
      stroke([[-12,0],[13,5]],'#101315',29);stroke([[-18,14],[19,14]],'#f47a20',5);
      if(forward>.35)stroke([[-10,-6],[8,-3]],'#666c70',3);
      ctx.restore();
      // A moving knee highlight makes the front/back cycle easy to read.
      circle(k[0],k[1],10,'#e4af89');
    }else{
      stroke([[foot[0],foot[1]-22],foot],'#f0eee8',23);
      stroke([[foot[0]-6,foot[1]+3],[foot[0]+(foot===leftFoot?-19:19),foot[1]+7]],'#111111',28);
      stroke([[foot[0]-15,foot[1]+17],[foot[0]+18,foot[1]+17]],'#f47a20',5);
    }
  }

  // Orange technical top with charcoal side panels and matching running shorts.
  ctx.beginPath();ctx.moveTo(shoulderX-43,shoulderY-3);ctx.quadraticCurveTo(shoulderX,shoulderY-15,shoulderX+43,shoulderY-3);
  ctx.lineTo(x+36,y+8);ctx.quadraticCurveTo(x,y+20,x-36,y+8);ctx.closePath();ctx.fillStyle=shirt;ctx.fill();
  ctx.strokeStyle='#fca462';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#22272c';ctx.beginPath();ctx.moveTo(shoulderX-42,shoulderY+12);ctx.lineTo(shoulderX-27,shoulderY+24);ctx.lineTo(x-21,y+4);ctx.lineTo(x-35,y+7);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(shoulderX+42,shoulderY+12);ctx.lineTo(shoulderX+27,shoulderY+24);ctx.lineTo(x+21,y+4);ctx.lineTo(x+35,y+7);ctx.closePath();ctx.fill();
  stroke([[x-30,y+6],[x+30,y+6]],'#171717',13);
  ctx.save();ctx.translate(shoulderX,shoulderY+53);ctx.rotate(-.11*p);ctx.textAlign='center';
  ctx.font='700 16px "Roboto Condensed",sans-serif';ctx.fillStyle='#171b1e';ctx.fillText('ALEX URSU',0,0);
  ctx.font='700 7px "Noto Sans",sans-serif';ctx.fillStyle='#27221d';ctx.fillText('#TEAMALEXURSU',0,19);ctx.restore();

  let le=[233-18*p,213+40*p],lw=[237+21*p,278-20*p],re=[367-20*p,213+40*p],rw=[363-97*p,278-20*p];
  if(overhead&&!finished){le=[shoulderX-90,65+87*p];re=[shoulderX+90,65+87*p];lw=[shoulderX-80,-30+87*p];rw=[shoulderX+80,-30+87*p];}
  if(curling){
    const curl=reducedMotion.matches?0:pose;le=[233,215];re=[367,215];lw=[233+18*curl,294-136*curl];rw=[367-18*curl,294-136*curl];
    if((exerting||finished)&&game.curlReaction&&!reducedMotion.matches){
      const age=animTime-game.curlReaction.at,t=Math.max(0,Math.min(1,age/650)),pulse=Math.sin(Math.PI*t)*(1-settle);
      if(game.curlReaction.type==='miss'){
        const shake=Math.sin(age*.085)*8*(1-t)*(1-settle);lw[0]+=shake;rw[0]-=shake;lw[1]+=18*pulse;rw[1]+=14*pulse;
      }else{
        const power=game.curlReaction.type==='perfect'?50:32;
        lw[1]-=power*pulse;rw[1]-=power*pulse;le[1]-=6*pulse;re[1]-=6*pulse;
      }
    }
  }
  if(running){le=[shoulderX-63,207+bob+stride*10];re=[shoulderX+63,207+bob-stride*10];lw=[shoulderX-36,228+bob+stride*31];rw=[shoulderX+36,228+bob-stride*31];}
  if(finished&&!curling&&successfulRound(game)){
    for(const [point,target] of [[le,[225,139]],[lw,[243,89]],[re,[375,139]],[rw,[357,89]]]){
      point[0]+=(target[0]-point[0])*raise;point[1]+=(target[1]-point[1])*raise;
    }
  }
  const ls=[shoulderX-41,shoulderY+3],rs=[shoulderX+41,shoulderY+3];
  stroke([rs,re,rw],'#d69c75',26);stroke([rs,[rs[0]+(re[0]-rs[0])*.36,rs[1]+(re[1]-rs[1])*.36]],shirt,35);
  stroke([ls,le,lw],'#e3ad87',28);stroke([ls,[ls[0]+(le[0]-ls[0])*.36,ls[1]+(le[1]-ls[1])*.36]],shirt,35);
  // Bare forearm; keep only the orange watch.
  circle(lw[0],lw[1],13,'#dfa57d');circle(rw[0],rw[1],13,'#dfa57d');
  circle(rw[0]-1,rw[1]-11,10,'#f47a20');circle(rw[0]-1,rw[1]-11,6,'#151515');
  if(curling){
    for(const hand of [lw,rw]){ctx.save();ctx.translate(...hand);stroke([[-25,0],[25,0]],'#d2cec6',7);ctx.fillStyle='#f47a20';ctx.beginPath();ctx.roundRect(-31,-17,12,34,3);ctx.roundRect(19,-17,12,34,3);ctx.fill();ctx.fillStyle='#a44810';ctx.fillRect(-27,-15,3,30);ctx.fillRect(23,-15,3,30);ctx.restore();}
  }
  if(overhead){
    const barY=finished?456:-30+87*p,barX=finished?300:shoulderX;
    stroke([[barX-178,barY],[barX+178,barY]],'#c8d1d5',8);
    for(const side of [-1,1]){
      for(let disk=0;disk<2;disk++){
        const cx=barX+side*(133+disk*19),hh=disk?52:68;
        ctx.fillStyle='#181b1d';ctx.beginPath();ctx.roundRect(cx-9,barY-hh/2,18,hh,5);ctx.fill();
        ctx.fillStyle='#f47a20';ctx.beginPath();ctx.roundRect(cx-6,barY-hh/2+4,12,hh-8,3);ctx.fill();
        stroke([[cx-2,barY-hh/2+10],[cx-2,barY+hh/2-10]],'#ffb064',2);
      }
      stroke([[barX+side*166,barY-10],[barX+side*166,barY+10]],'#7a858b',6);
    }
  }
  stroke([[shoulderX,shoulderY-10],[shoulderX-3*p,shoulderY-28]],'#d6a27d',25);

  // Original photo remains intact; comic expression marks are separate animated overlays.
  const headX=shoulderX-5*p,headY=shoulderY-70;
  ctx.save();ctx.translate(headX,headY);const glance=running&&exerting&&!reducedMotion.matches?Math.sin(runPhase*.21)*.055:0;
  ctx.translate(0,exhausted?3+Math.sin(animTime/280):0);ctx.rotate(-.08*p+glance+(exhausted?.055:0));ctx.scale(1.18,1.18);
  const face=faceImage(game,now);
  if(face.complete&&face.naturalWidth){const h=96*face.naturalHeight/face.naturalWidth;ctx.drawImage(face,-48,-68,96,h);}
  else {circle(0,8,35,'#dfa57d');ctx.fillStyle='#292929';ctx.fillRect(-40,-43,80,30);}
  if(exhausted){
    // Soft cheek blush stays on skin and leaves the approved mouth intact.
    for(const cheekX of [-29,29]){
      const blush=ctx.createRadialGradient(cheekX,12,1,cheekX,12,19);
      blush.addColorStop(0,'rgba(220,61,43,.24)');blush.addColorStop(1,'rgba(220,61,43,0)');
      ctx.fillStyle=blush;ctx.beginPath();ctx.ellipse(cheekX,12,19,14,0,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.restore();

  if(running){
    // Console in the foreground leaves the face, arms and alternating knees visible.
    ctx.save();
    stroke([[203,254],[397,254]],'#42484a',13);
    ctx.fillStyle='#272c2f';ctx.beginPath();ctx.roundRect(215,234,170,38,8);ctx.fill();
    ctx.strokeStyle='#60696d';ctx.lineWidth=1.5;ctx.stroke();
    ctx.fillStyle='#0d171b';ctx.beginPath();ctx.roundRect(255,240,90,26,4);ctx.fill();
    ctx.fillStyle='#f47a20';ctx.font='700 18px "Roboto Condensed",sans-serif';ctx.textAlign='center';ctx.fillText((game.speed*(1-settle)).toFixed(1)+' km/h',300,259);
    circle(235,253,5,'#f47a20');circle(365,253,5,'#657575');
    ctx.restore();
  }

  updateSweat(animTime,headX,headY,sweating&&game.phase==='playing'&&!reducedMotion.matches,exhausted,Math.max(0,1-game.remaining(now)/3000));
  for(const drop of sweatDrops){
    const age=animTime-drop.born,t=age/1000,alpha=Math.max(0,1-age/drop.life);
    if(alpha<=0)continue;
    ctx.save();ctx.globalAlpha=.85*alpha;ctx.translate(drop.x+drop.vx*t,drop.y+drop.vy*t+155*t*t);
    ctx.rotate(Math.atan2(drop.vy+310*t,drop.vx)+Math.PI/2);
    const size=drop.size;ctx.fillStyle='#b4e6f2';ctx.beginPath();ctx.moveTo(0,-size*1.4);
    ctx.bezierCurveTo(-size,0,-size*.7,size,size*0,size);ctx.bezierCurveTo(size*.7,size,size,0,0,-size*1.4);ctx.fill();ctx.restore();
  }
  if(sweating&&!reducedMotion.matches){
    const breath=(Math.sin(animTime/260)+1)/2;
    ctx.save();ctx.globalAlpha=.22*breath;stroke([[headX+35,headY+34],[headX+70+breath*16,headY+28]],'#f2e9dc',2);stroke([[headX+36,headY+43],[headX+70+breath*20,headY+49]],'#f2e9dc',1.5);ctx.restore();
  }
  if(inactive||(finished&&finishMs>=1100)){
    const praise=finished&&successfulRound(game);
    ctx.save();ctx.globalAlpha=inactive||reducedMotion.matches?1:smooth((finishMs-1100)/350);ctx.fillStyle='#f47a20';
    ctx.beginPath();ctx.roundRect(330,26,200,praise?52:78,13);ctx.fill();ctx.beginPath();ctx.moveTo(348,praise?77:102);ctx.lineTo(333,praise?95:119);ctx.lineTo(373,praise?77:102);ctx.fill();
    ctx.fillStyle='#121212';ctx.textAlign='center';ctx.font='700 '+(praise?26:23)+'px "Roboto Condensed",sans-serif';
    if(praise)ctx.fillText('EXCELENT!',430,61);
    else if(inactive){ctx.fillText('Alo, ne mai',430,55);ctx.fillText('mișcăm și noi?',430,83);}
    else{ctx.fillText('Se putea totuși',430,55);ctx.fillText('un pic mai bine',430,83);}
    ctx.restore();
  }

  successPops=successPops.filter(q=>now-q.born<900);
  for(const pop of successPops){
    const t=(now-pop.born)/900;
    ctx.save();ctx.globalAlpha=Math.min(1,(1-t)*2);ctx.translate(425,170-(reducedMotion.matches?0:t*35));
    ctx.fillStyle='#111c';ctx.beginPath();ctx.roundRect(-70,-23,140,46,12);ctx.fill();
    ctx.fillStyle=pop.perfect?'#ffe2a1':'#f7a24e';ctx.textAlign='center';ctx.font='700 27px "Roboto Condensed",sans-serif';ctx.fillText(pop.perfect?'PERFECT +3':'+1 BRAVO!',0,9);ctx.restore();
  }
  particles=particles.filter(q=>now-q.born<(q.life||1000));
  if(!reducedMotion.matches){
    for(const q of particles){const t=(now-q.born)/(q.life||1000);ctx.globalAlpha=q.kind==='rain'?Math.min(1,(1-t)*2):1-t;ctx.fillStyle=q.color;ctx.save();ctx.translate(q.x+q.vx*t,q.y+q.vy*t+(q.kind==='rain'?290:110)*t*t);ctx.rotate(q.angle+t*(q.kind==='rain'?2:4));if(q.kind==='star'||q.kind==='rain'){
      ctx.beginPath();for(let point=0;point<10;point++){const angle=point*Math.PI/5-Math.PI/2,rr=point%2?4:10;const px=Math.cos(angle)*rr,py=Math.sin(angle)*rr;if(point===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);}ctx.closePath();ctx.fill();
    }else ctx.fillRect(-3,-3,6,6);ctx.restore();}ctx.globalAlpha=1;
  }
}

'use strict';
const MODES={
 squat:{title:'Genuflexiuni',tag:'VITEZĂ',heading:'Tap, tap. Mai repede!',description:'Apasă cât de repede poți.',key:'Space',action:'TAP! MAI REPEDE!',unit:'repetări complete',share:'genuflexiuni',coach:'Nu sări peste picioare!'},
 curl:{title:'Gantere',tag:'PRECIZIE',heading:'Prinde momentul. Ridică scorul.',description:'Apasă în zona portocalie. PERFECT = 3 puncte.',key:'Space',action:'Prinde momentul!',unit:'puncte',share:'puncte la gantere',coach:'Timing bun. Nu apăsări la întâmplare.'},
 run:{title:'Bandă',tag:'COORDONARE',heading:'Stânga. Dreapta. Mai repede.',description:'Alternează stânga–dreapta ca să accelerezi.',key:'← / → sau A / D',action:'Alternează pașii!',unit:'metri',share:'metri pe bandă',coach:'Ajută-l să prindă viteză!'}
};
const game=new ArcadeRound();
const FINAL_LOCK_MS=2400;
let endControlsUnlocked=true;
const $=id=>document.getElementById(id);
const canvas=$('avatar'),ctx=canvas.getContext('2d');
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)'),head=new Image(),logo=new Image();
const expressionHeads=Object.fromEntries(Object.keys(FACE_IMAGES).map(mood=>[mood,new Image()]));
let assetsReady=false;
let frameId=0,particles=[],successPops=[],celebrationShown=false,finishedShown=false,feedbackUntil=0,lastAnnouncedSecond=-1;
const memoryBest={};
const BEST_KEY='alex-ursu-arcade-20s-v3-';
function bestFor(mode){try{const n=Number(localStorage.getItem(BEST_KEY+mode));if(Number.isFinite(n)&&n>=0)return Math.max(n,memoryBest[mode]||0);}catch{}return memoryBest[mode]||0;}
function saveBest(mode,n){memoryBest[mode]=Math.max(bestFor(mode),n);try{localStorage.setItem(BEST_KEY+mode,String(memoryBest[mode]));}catch{}}
function formatted(n,mode=game.mode){return mode==='run'?n.toFixed(1).replace('.',','):String(Math.floor(n)).padStart(2,'0');}
function announce(text){$('announcer').textContent=text;}
function feedback(event,now){
 $('coach').textContent=event.text;$('coach').dataset.grade=event.type;feedbackUntil=now+900;
 if(['rep','perfect','hit','miss','go','streak','idle'].includes(event.type))announce(event.text);
 if(event.type==='miss')successPops=[];
 if(event.type==='streak')burstStars(now);
 if(game.mode==='curl'&&['perfect','hit'].includes(event.type)){
  const perfect=event.type==='perfect';successPops.push({born:now,perfect});

 }

}
function burstStars(now){
 if(reducedMotion.matches)return;
 for(let n=0;n<16;n++){
  const angle=n*Math.PI*2/16;
  particles.push({kind:'star',x:300+Math.cos(angle)*60,y:170+Math.sin(angle)*55,vx:Math.cos(angle)*105,vy:Math.sin(angle)*85-30,angle:Math.random()*6,born:now,life:700,color:n%3?'#f47a20':'#fff1c2'});
 }
}
function selectMode(mode){
 if(game.phase==='finished'&&performance.now()-game.finishedAt<FINAL_LOCK_MS)return;
 endControlsUnlocked=true;
 cancelAnimationFrame(frameId);frameId=0;game.reset(mode);resetSweat();particles=[];successPops=[];celebrationShown=false;finishedShown=false;feedbackUntil=0;lastAnnouncedSecond=-1;
 document.body.classList.remove('is-active');
 document.querySelectorAll('[data-mode]').forEach(b=>{b.disabled=false;b.setAttribute('aria-pressed',String(b.dataset.mode===mode));});
 const info=MODES[mode];$('modeTag').textContent=info.tag;$('stageTitle').textContent=info.title.toUpperCase();
 $('introTitle').textContent=info.heading;$('introDescription').textContent=info.description;$('keyboardLabel').textContent=info.key;
 $('coach').textContent=info.coach;$('coach').dataset.grade='';
 $('unit').textContent=info.unit;$('score').textContent=formatted(0);$('timeLeft').textContent='20,0';$('best').textContent=formatted(bestFor(mode));
 $('introPanel').hidden=false;$('controlsPanel').hidden=true;$('finishPanel').hidden=true;$('countdownCover').hidden=true;$('pauseCover').hidden=true;
 $('singleControl').hidden=mode==='run';$('runControl').hidden=mode!=='run';$('timingArea').hidden=mode!=='curl';
 $('shareStatus').textContent='';
 $('start').disabled=!assetsReady;$('clockFill').style.width='100%';$('clockFill').classList.remove('last-seconds');
 $('rep').textContent=info.action;$('rep').classList.remove('is-busy');$('rep').setAttribute('aria-disabled','false');
 draw(0,performance.now());
}
function startRound(){
 if(!assetsReady||!['preview','finished'].includes(game.phase))return;
 if(game.phase==='finished'&&performance.now()-game.finishedAt<FINAL_LOCK_MS)return;
 const mode=game.mode;game.start(performance.now());resetSweat();finishedShown=false;celebrationShown=false;particles=[];successPops=[];lastAnnouncedSecond=-1;$('shareStatus').textContent='';
 endControlsUnlocked=false;document.body.classList.add('is-active');document.querySelectorAll('[data-mode]').forEach(b=>b.disabled=true);
 $('introPanel').hidden=true;$('finishPanel').hidden=true;$('controlsPanel').hidden=false;$('countdownCover').hidden=false;
 $('best').textContent=formatted(bestFor(mode));$('coach').textContent='Prinde ritmul după START!';$('coach').dataset.grade='';
 const primary=mode==='run'?$('stepLeft'):$('rep');primary.focus({preventScroll:true});announce('Pregătește-te. Runda durează 20 de secunde.');schedule();
}
function input(side){
 if(game.phase!=='playing')return;
 game.input(performance.now(),side);schedule();
}
function paint(now){
 const info=MODES[game.mode],active=game.phase==='playing';
 canvas.dataset.face=faceExpression(game,now);canvas.dataset.exhausted=String(active&&game.remaining(now)<=5000);
 canvas.dataset.effort=game.phase==='finished'?'victory':game.effort(now)>=.88?'strain':game.effort(now)>=.75?'sweat':game.effort(now)>=.25?'focused':'fresh';
 $('score').textContent=formatted(game.score);$('timeLeft').textContent=(game.remaining(now)/1000).toFixed(1).replace('.',',');
 $('clockFill').style.width=game.remaining(now)/ROUND_MS*100+'%';$('clockFill').classList.toggle('last-seconds',active&&game.remaining(now)<3000);
 $('countdownCover').hidden=game.phase!=='countdown';
 if(game.phase==='countdown'){
  const left=Math.ceil((game.startAt-now)/1000);$('countdownNumber').textContent=String(Math.max(1,left));
  if(left!==lastAnnouncedSecond){lastAnnouncedSecond=left;announce(String(left));}
 }
 $('pauseCover').hidden=game.phase!=='paused';
 if(game.mode==='squat'){
  $('rep').textContent='TAP! MAI REPEDE!';
  $('rep').classList.remove('is-busy');$('rep').setAttribute('aria-disabled',String(!active));
 }else if(game.mode==='curl'){
  const phase=game.curlPhase(now),cycle=Math.floor(Math.max(0,now-game.startAt)/1170),used=game.lastCycle===cycle;
  $('timingCursor').style.left=Math.min(99,phase*100)+'%';$('timingArea').classList.toggle('is-target',active&&phase>=.86&&!used);
  $('rep').textContent=used?'Următoarea ridicare…':phase>=.86&&active?'ACUM!':'Prinde momentul!';
  $('rep').classList.toggle('is-busy',used);$('rep').setAttribute('aria-disabled',String(!active));
 }else{
  $('stepLeft').classList.toggle('next-foot',game.nextFoot==='left');$('stepRight').classList.toggle('next-foot',game.nextFoot==='right');
  $('stepLeft').setAttribute('aria-disabled',String(!active));$('stepRight').setAttribute('aria-disabled',String(!active));
 }
 if(active&&game.isIdle(now)){$('coach').textContent='Alo, ne mai mișcăm și noi?';$('coach').dataset.grade='idle';}
 else if(active&&now>feedbackUntil){const effort=game.effort(now);$('coach').textContent=effort>=.85?'Haa… încă puțin!':effort>=.75?'Respiră! Ultimele cinci secunde!':effort>=.25?'Hai că începe să se simtă!':game.mood==='angry'?(game.missStreak>=3?'Hai, concentrare! Prinde următoarea.':'Of! Refacem ritmul.') :game.momentum?'BRAVO! Ține streak-ul!':game.mode==='squat'?'Tap, tap. Cât de repede poți!':game.mode==='curl'?'Așteaptă zona portocalie.':'Stânga–dreapta. Ține ritmul!';$('coach').dataset.grade='';}
 if(game.phase==='finished'&&!finishedShown)finish(now);
 if(game.phase==='finished'&&!celebrationShown&&now-game.finishedAt>=1100)celebrate(now);
 if(game.phase==='finished'&&!endControlsUnlocked&&now-game.finishedAt>=FINAL_LOCK_MS)setEndControls(false);
}
function tick(now){
 frameId=0;game.advance(now);const events=game.events.splice(0);
 for(const event of events)if(event.type!=='finish'&&event.type!=='step')feedback(event,now);
 if(events.some(e=>e.type==='step')&&now>feedbackUntil)feedback(events.findLast(e=>e.type==='step'),now);
 paint(now);draw(game.pose(now),now);
 if(['countdown','playing'].includes(game.phase)||particles.length||successPops.length||(game.phase==='finished'&&now-game.finishedAt<FINAL_LOCK_MS+100))frameId=requestAnimationFrame(tick);
}
function schedule(){if(!frameId)frameId=requestAnimationFrame(tick);}
function finish(now){
 finishedShown=true;$('controlsPanel').hidden=true;$('finishPanel').hidden=false;$('countdownCover').hidden=true;$('pauseCover').hidden=true;
 setEndControls(true);
 const value=game.mode==='run'?Math.round(game.score*10)/10:game.score,old=bestFor(game.mode);game.score=value;saveBest(game.mode,value);
 $('best').textContent=formatted(bestFor(game.mode));$('resultBadge').textContent=value>old?'RECORD PERSONAL!':'RUNDA S-A ÎNCHEIAT';
 $('resultTitle').textContent='Timpul a expirat';
 $('coach').textContent='Respiră…';$('coach').dataset.grade='';
 announce(`Rundă completă: ${formatted(value)} ${MODES[game.mode].unit}.`);
 canvas.tabIndex=0;canvas.focus({preventScroll:true});

}
function setEndControls(locked){
 endControlsUnlocked=!locked;
 document.querySelectorAll('#restart,#changeFromResult,#share,#saveCard,[data-mode]').forEach(b=>b.disabled=locked);
 $('restart').textContent=locked?'Un moment…':'Încearcă din nou';
}
function celebrate(now){
 celebrationShown=true;const message=finalMessage(game);$('resultTitle').textContent=message;$('coach').textContent=message;$('coach').dataset.grade=successfulRound(game)?'perfect':'idle';announce(message);
 if(successfulRound(game))burstStars(now);
}
function shareText(){return `Am făcut ${formatted(game.score)} ${MODES[game.mode].share} în 20 de secunde cu Alex Ursu. Mă bați? 💪 #TeamAlexUrsu`;}
function shareUrl(){return location.protocol==='https:'&&!/localhost|127\.0\.0\.1/.test(location.hostname)?new URL('../index.html#provocare',location.href).href:'';}
async function share(){
 const text=shareText(),url=shareUrl();
 if(navigator.share){try{await navigator.share({title:'Provocarea de 20 de secunde · Alex Ursu',text,...(url?{url}:{})});return;}catch(e){if(e.name==='AbortError')return;}}
 const full=text+(url?'\n'+url:'');
 if(navigator.clipboard&&window.isSecureContext){try{await navigator.clipboard.writeText(full);$('shareStatus').textContent='Provocare copiată! O poți trimite unui prieten.';return;}catch{}}
 $('shareText').value=full;$('shareDialog').showModal();$('shareText').focus();$('shareText').select();
}
async function saveCard(){
 await document.fonts.ready;const card=document.createElement('canvas');card.width=1080;card.height=1080;const c=card.getContext('2d');
 c.fillStyle='#111110';c.fillRect(0,0,1080,1080);c.strokeStyle='#f47a20';c.lineWidth=3;c.strokeRect(40,40,1000,1000);
 if(logo.complete&&logo.naturalWidth)c.drawImage(logo,78,72,112,112);c.fillStyle='#f5f2eb';c.font='700 48px "Roboto Condensed",sans-serif';c.fillText('ALEX URSU',214,123);
 c.fillStyle='#aaa69e';c.font='20px "Noto Sans",sans-serif';c.fillText('PROVOCAREA DE 20 DE SECUNDE',214,158);
 c.fillStyle='#f47a20';c.font='700 43px "Roboto Condensed",sans-serif';c.fillText(MODES[game.mode].title.toUpperCase(),84,272);
 c.fillStyle='#f5f2eb';c.font='700 190px "Roboto Condensed",sans-serif';c.fillText(formatted(game.score),84,466);
 c.fillStyle='#c5beb1';c.font='28px "Noto Sans",sans-serif';c.fillText(MODES[game.mode].unit+' în 20 de secunde',90,520);
 const fit=Math.min(540/canvas.width,430/canvas.height),portraitWidth=canvas.width*fit,portraitHeight=canvas.height*fit;
 c.drawImage(canvas,490+(540-portraitWidth)/2,280+(430-portraitHeight)/2,portraitWidth,portraitHeight);
 c.fillStyle='#f47a20';c.fillRect(84,752,912,3);c.fillStyle='#f5f2eb';c.font='700 80px "Roboto Condensed",sans-serif';c.fillText('MĂ BAȚI?',84,871);
 c.fillStyle='#c5beb1';c.font='25px "Noto Sans",sans-serif';c.fillText('#TEAMALEXURSU · #MISCATEINCONTINUU',84,938);
 card.toBlob(blob=>{if(!blob){$('shareStatus').textContent='Nu am putut crea imaginea. Poți copia provocarea.';return;}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`Alex_Ursu_${game.mode}_${formatted(game.score).replace(',','-')}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);$('shareStatus').textContent='Imaginea cu scorul este pregătită pentru descărcare.';},'image/png');
}
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>selectMode(b.dataset.mode)));
$('start').addEventListener('click',startRound);$('restart').addEventListener('click',startRound);$('rep').addEventListener('click',()=>input());
$('stepLeft').addEventListener('click',()=>input('left'));$('stepRight').addEventListener('click',()=>input('right'));
$('changeGame').addEventListener('click',()=>selectMode(game.mode));$('changeFromResult').addEventListener('click',()=>{selectMode(game.mode);document.querySelector('[data-mode]').focus({preventScroll:true});});
$('resume').addEventListener('click',()=>{game.resume(performance.now());schedule();});
$('share').addEventListener('click',share);$('saveCard').addEventListener('click',saveCard);$('closeShare').addEventListener('click',()=>$('shareDialog').close());
document.addEventListener('keydown',e=>{
 if(game.phase==='finished'&&(e.code==='Space'||(!endControlsUnlocked&&e.code==='Enter'))){e.preventDefault();return;}
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,textarea,select,a,[contenteditable=true],dialog'))return;
 const protectedButton=e.target.closest('button:not(#rep):not(#stepLeft):not(#stepRight)');
 if(protectedButton&&e.code==='Space')return;
 if(game.phase==='playing'&&game.mode==='run'&&['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){e.preventDefault();input(['ArrowLeft','KeyA'].includes(e.code)?'left':'right');}
 else if(e.code==='Space'&&game.phase==='playing'&&game.mode!=='run'){e.preventDefault();input();}
});
document.addEventListener('keyup',e=>{if(game.phase==='finished'&&e.code==='Space')e.preventDefault();});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){game.pause(performance.now());cancelAnimationFrame(frameId);frameId=0;}
 else {paint(performance.now());draw(game.pose(game.pausedAt??performance.now()),performance.now());}
});
new ResizeObserver(()=>draw(game.pose(game.pausedAt??performance.now()),performance.now())).observe(canvas);
head.src=HEAD_IMAGE;logo.src=LOGO_IMAGE;
for(const [mood,img] of Object.entries(expressionHeads))img.src=FACE_IMAGES[mood];
selectMode('squat');$('start').textContent='Se încarcă expresiile…';
Promise.allSettled([head.decode(),...Object.values(expressionHeads).map(img=>img.decode())]).then(()=>{
 assetsReady=true;$('start').disabled=false;$('start').textContent='Începe provocarea';draw(game.pose(performance.now()),performance.now());
});

document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&EMBEDDED&&!$('shareDialog').open){
  event.preventDefault();window.parent.postMessage({type:'alex-arcade-close'},location.origin);
 }
});
