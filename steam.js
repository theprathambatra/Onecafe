// The pitcher is a draft until the player shuts the valve and accepts the milk.
let latte=null;
function milkStage(){return page==='brew'&&latte!==null}
function activeLayout(){return milkStage()?stationLayout['Filter kaapi']:stationLayout[recipe]}
function steamMilk(){
  const dialog=$('modal');
  let temperature=6,air=0,coarse=0,depth=.30,open=false,stopped=false;
  let clock=0,last=0,drag=null;
  openModal('Steam the milk','ESPRESSO MACHINE',`
    <div class="steam-bench"><div class="steam-scene">
      <div class="steam-model"><div class="jug-motion"><img class="steam-jug" alt="Steel milk pitcher" draggable="false"><i class="milk-surface" aria-hidden="true"></i></div>
      <img class="steam-arm" alt="" draggable="false"></div>
      <button class="pitcher-grip" aria-label="Move pitcher up or down"></button>
    </div><div class="steam-panel"><div class="steam-reading"><strong id="thermo">6 °C</strong><span id="texture">Cold milk</span></div>
      <p id="steamCue">Start with the tip near the surface. Lift the pitcher to roll the milk, then close the valve around 60–65 °C.</p>
      <div class="steam-depth"><button id="lowerJug">Lower pitcher</button><button id="liftJug">Lift pitcher</button></div>
      <button class="dark-button" id="valve">Open steam valve</button></div></div>`);
  const jug=dialog.querySelector('.steam-jug'),grip=dialog.querySelector('.pitcher-grip');
  jug.src=asset('steam-pitcher');dialog.querySelector('.steam-arm').src=asset('steam-arm');
  function move(value){
    depth=Math.max(0,Math.min(1,value));
    jug.parentElement.style.transform='translateY('+((.30-depth)*8)+'%)';
    $('texture').textContent=depth<.14?'Tip breaking the surface':depth<.49?'Stretching the milk':'Rolling the milk';
  }
  grip.onpointerdown=e=>{drag={y:e.clientY,depth};grip.setPointerCapture(e.pointerId)};
  grip.onpointermove=e=>{if(drag&&!stopped)move(drag.depth+(drag.y-e.clientY)/85)};
  grip.onpointerup=grip.onpointercancel=()=>{drag=null};
  grip.onkeydown=e=>{if(['ArrowUp','ArrowDown'].includes(e.key)&&!stopped){e.preventDefault();move(depth+(e.key==='ArrowUp'?.15:-.15))}};
  $('lowerJug').onclick=()=>move(depth-.25);$('liftJug').onclick=()=>move(depth+.25);
  function stop(){
    jug.parentElement.classList.remove('steaming');open=false;stopped=true;clearInterval(clock);setMotor(null);
    $('lowerJug').disabled=$('liftJug').disabled=grip.disabled=true;
    $('valve').textContent='Pour into my espresso';
    $('steamCue').textContent='Your shot is waiting in the same cup.';
  }
  function tick(){
    const now=performance.now(),dt=Math.min(.35,(now-last)/1000);last=now;
    if(document.hidden||!open)return;
    temperature=Math.min(80,temperature+dt*4.4);
    if(temperature<42&&depth<.49)air+=dt;
    if(depth<.14)coarse+=dt;
    $('thermo').textContent=Math.round(temperature)+' °C';
    if(temperature>=80)stop();
  }
  function visibility(){last=performance.now();if(open)setMotor(document.hidden?null:'liquid')}
  function cleanup(){
    if(dialog.open&&dialog.contains(grip))return;
    clearInterval(clock);setMotor(null);document.removeEventListener('visibilitychange',visibility);
    dialog.removeEventListener('close',cleanup);
  }
  dialog.addEventListener('close',cleanup);
  document.addEventListener('visibilitychange',visibility);
  $('valve').onclick=()=>{
    if(stopped){
      latte={temperature:Math.round(temperature),air,coarse,pour:{side:0,lower:0,mix:0,ink:new Float32Array(33*33),deposited:0},shot:volume,shotTaste:taste};
      dialog.close();phase='milkReady';showBrew();return;
    }
    if(open){stop();return}
    jug.parentElement.classList.add('steaming');open=true;last=performance.now();move(depth);setMotor('liquid');clock=setInterval(tick,100);
    $('valve').textContent='Close steam valve';
  };
}
function latteNotes(){
  if(volume-latte.shot<5)return 'Only a splash of milk reached the espresso.';
  if(latte.temperature>70)return 'The milk overheated and the finish tastes cooked. Close the valve sooner.';
  if(latte.temperature<55)return 'The milk cooled the shot. Let it warm longer during the rolling phase.';
  if(latte.coarse>1.5)return 'Large bubbles break across the crema. Keep the tip just under the surface.';
  if(latte.air<1.6)return 'Warm milk blends into the shot with very little foam. Introduce air before lifting the pitcher.';
  if(latte.air>5)return 'A thick foam cap sits above the espresso. Lift the pitcher earlier for finer texture.';
  return 'Glossy microfoam folds into the espresso with a soft, even finish.';
}
// The foam field is attached to the liquid plane, so the pattern turns with the cup.
function sampleFoam(pour,x,z){
  const u=Math.max(0,Math.min(31.999,(x+1)*16)),v=Math.max(0,Math.min(31.999,(z+1)*16));
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*33+i;
  return (1-b)*((1-a)*pour.ink[k]+a*pour.ink[k+1])+b*((1-a)*pour.ink[k+33]+a*pour.ink[k+34]);
}
function depositMilk(ml){
  const p=latte.pour;
  const fraction=(volume-latte.shot)/Math.max(1,volume);
  p.mix=Math.min(.72,fraction*.78);
  if(ml<=0||p.lower<.62||volume<cup.size*.42||latte.air<.8)return;
  const direction=renderer.getPourPose().angle;
  // A low spout floats microfoam. As more milk enters, earlier marks drift outwards.
  const flow=Math.min(1,(p.lower-.62)/.38)*Math.min(1,latte.air/2.8);
  if(p.deposited>0){
    const prior={ink:p.ink.slice()},drift=Math.min(.16,ml*.008);
    for(let j=0;j<33;j++)for(let i=0;i<33;i++){
      const behindX=(i-16)/16+drift*Math.sin(direction);
      const behindZ=(j-16)/16-drift*Math.cos(direction);
      p.ink[j*33+i]=sampleFoam(prior,behindX,behindZ);
    }
  }
  const x=16+16*p.side*Math.cos(direction),z=16+16*p.side*Math.sin(direction);
  const radius=2.0+flow*1.4;
  for(let j=Math.max(0,Math.floor(z-7));j<=Math.min(32,Math.ceil(z+7));j++){
    for(let i=Math.max(0,Math.floor(x-7));i<=Math.min(32,Math.ceil(x+7));i++){
      const k=j*33+i,d=(i-x)**2+(j-z)**2;
      const dose=1-Math.exp(-ml*.12*flow*Math.exp(-d/(radius*radius)));
      p.ink[k]+=dose*(1-p.ink[k]);
    }
  }
  p.deposited+=ml*flow;
}
function alignMilkPitcher(){
  const grip=$('pourGrip');
  if(!grip)return;
  const size=$('equipment').clientWidth,p=renderer.getPourPose();
  const {zoom}=projection(stage.clientWidth,stage.clientHeight,activeLayout());
  const dx=(p.x||0)*zoom,dy=(p.travel||0)*.91*zoom;
  $('pitcherArt').style.transform='translate('+dx+'px,'+dy+'px)';
  Object.assign(grip.style,{left:(stage.clientWidth/2+size*.254+dx)+'px',top:(stage.clientHeight*.46-size*.169+dy)+'px',width:Math.max(48,size*.29)+'px',height:Math.max(48,size*.28)+'px'});
}
function steerPitcher(){
  const grip=document.createElement('button');
  grip.id='pourGrip';grip.type='button';grip.setAttribute('aria-label','Move milk pitcher. Use the arrow keys to lower, lift or sweep.');
  $('objectActions').append(grip);
  const p=latte.pour;
  function move(side,lower){
    p.side=Math.max(-.73,Math.min(.73,side));p.lower=Math.max(0,Math.min(1,lower));
    renderCup();alignMilkPitcher();
  }
  let start;
  grip.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;start={x:e.clientX,y:e.clientY,side:p.side,lower:p.lower};grip.setPointerCapture(e.pointerId)};
  grip.onpointermove=e=>{if(!start)return;const size=$('equipment').clientWidth;move(start.side+(e.clientX-start.x)/(size*.12),start.lower+(e.clientY-start.y)/(size*.16))};
  grip.onpointerup=grip.onpointercancel=()=>{start=null};
  grip.onkeydown=e=>{
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    move(p.side+(e.key==='ArrowLeft'?-.13:e.key==='ArrowRight'?.13:0),p.lower+(e.key==='ArrowDown'?.17:e.key==='ArrowUp'?-.17:0));
  };
}
function serveLatte(){
  clearInterval(timer);timer=null;setMotor(null);phase='done';
  outcome=volume>=cup.size?'A brimful latte':'Your café latte';
  taste=latteNotes();
  if(latte.pour.deposited>=4)taste+=' The low pour left a white trace on the surface.';
  const entry=journal.find(item=>item.date===servedAt);
  if(entry){Object.assign(entry,{drink:'Café latte',shotMl:Math.round(latte.shot),milkTemperature:latte.temperature,surfaceFoamMl:Math.round(latte.pour.deposited),volume:Math.round(volume),taste,outcome,shotTaste:latte.shotTaste});save('journal',journal)}
  showBrew();
}
function milkCounter(){
  const pouring=phase==='milkPour';
  heading('Milk pitcher');
  $('objectActions').innerHTML='<button id="appliance" class="scene-act"></button>';
  $('controls').innerHTML='<div class="dock-left"><span class="dock-label">'+summary()+'</span><h2 class="dock-title">'+Math.round(latte.shot)+' ml espresso</h2><p class="dock-copy">Lower the pitcher and sweep across the cup to lay down microfoam.</p></div><div class="dock-center"><strong class="read-volume" id="latteYield"></strong><p class="dock-copy">Cup capacity '+cup.size+' ml · Milk '+latte.temperature+' °C</p></div><button class="cream-button" id="milkAction"></button>';
  function readYield(){$('latteYield').textContent=Math.round(volume)+' ml'}
  readYield();steerPitcher();
  const label=pouring?'Finish latte':'Pour steamed milk';
  $('milkAction').textContent=$('appliance').textContent=label;
  $('milkAction').onclick=$('appliance').onclick=()=>{
    if(pouring){serveLatte();return}
    phase='milkPour';startTime=performance.now();startVolume=volume;showBrew();setMotor('liquid');
    timer=setInterval(()=>{if(pausedAt)return;const previous=volume;volume=Math.min(cup.size,startVolume+(performance.now()-startTime)*.018);
      depositMilk(volume-previous);readYield();if(volume>=cup.size)serveLatte();else{renderCup();alignMilkPitcher()}
    },140);
  };
  renderCup();alignWorkbench();
}
