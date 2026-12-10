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
      latte={temperature:Math.round(temperature),air,coarse,shot:volume,shotTaste:taste};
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
function serveLatte(){
  clearInterval(timer);timer=null;setMotor(null);phase='done';
  outcome=volume>=cup.size?'A brimful latte':'Your café latte';
  taste=latteNotes();
  const entry=journal.find(item=>item.date===servedAt);
  if(entry){Object.assign(entry,{drink:'Café latte',shotMl:Math.round(latte.shot),milkTemperature:latte.temperature,volume:Math.round(volume),taste,outcome,shotTaste:latte.shotTaste});save('journal',journal)}
  showBrew();note(670);
}
function milkCounter(){
  const pouring=phase==='milkPour';
  heading('STEAMED MILK',pouring?'Finish the <em>pour.</em>':'Milk meets <em>espresso.</em>');
  $('objectActions').innerHTML='<button id="appliance" class="scene-act"></button>';
  $('controls').innerHTML='<div class="dock-left"><span class="dock-label">'+summary()+'</span><h2 class="dock-title">'+Math.round(latte.shot)+' ml espresso</h2><p class="dock-copy">Stop the pour at the balance you like.</p></div><div class="dock-center"><strong class="read-volume" id="latteYield"></strong><p class="dock-copy">Cup capacity '+cup.size+' ml · Milk '+latte.temperature+' °C</p></div><button class="cream-button" id="milkAction"></button>';
  function readYield(){$('latteYield').textContent=Math.round(volume)+' ml'}
  readYield();
  const label=pouring?'Finish latte':'Pour steamed milk';
  $('milkAction').textContent=$('appliance').textContent=label;
  $('milkAction').onclick=$('appliance').onclick=()=>{
    if(pouring){serveLatte();return}
    phase='milkPour';startTime=performance.now();startVolume=volume;showBrew();setMotor('liquid');
    timer=setInterval(()=>{if(pausedAt)return;volume=Math.min(cup.size,startVolume+(performance.now()-startTime)*.018);
      readYield();if(volume>=cup.size)serveLatte();else renderCup();
    },140);
  };
  renderCup();alignWorkbench();
}
