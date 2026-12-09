// The preparation bench owns its draft until the player seats the portafilter.
function openPreparationBench({target, grind, onSeat}) {
  const dialog = $('modal');
  const draft = {mass: 0, tilt: -3};
  let state = 'weigh';
  let lastTick = 0;
  let interval = null;
  let pressTimer = null;

  openModal('Prepare the espresso', 'THE PREPARATION BENCH', `
    <div class="prep-layout">
      <div class="prep-scene">
        <img id="benchModel" alt="">
        <img id="tamperModel" alt="" hidden><canvas id="groundView" aria-hidden="true"></canvas>
        <div class="scale-display" id="scaleDisplay"></div>
      </div>
      <div class="prep-panel" id="prepPanel"></div>
    </div>`);
  dialog.classList.add('prep-dialog');
  const showValue = () => draft.mass.toFixed(1)+' g';

  function stopGrinder() {
    clearInterval(interval);
    interval=null;
    setMotor(null);
  }
  function cleanUp() {
    stopGrinder();
    clearTimeout(pressTimer);
    dialog.classList.remove('prep-dialog');
    document.removeEventListener('visibilitychange', visibility);
  }
  function visibility() {
    if(document.hidden && interval) {
      stopGrinder();
      draw();
    }
  }
  function drawGrounds() {
    const view=$('groundView');
    const size=Math.max(1,Math.round(Math.min(view.clientWidth,view.clientHeight)*Math.min(window.devicePixelRatio||1,1.6)));
    if(view.width!==size||view.height!==size){view.width=size;view.height=size}
    const ctx=view.getContext('2d');
    ctx.setTransform(size,0,0,size,0,0);ctx.clearRect(0,0,1,1);
    if(state!=='weigh'||draft.mass<=0)return;
    const amount=draft.mass/24;
    const rx=.043+.077*Math.sqrt(amount),ry=.011+.021*amount,cy=.698-.020*amount;
    const grounds=ctx.createRadialGradient(.354,cy-.006,.002,.375,cy,rx);
    grounds.addColorStop(0,'#6e4934');grounds.addColorStop(.6,'#4d3326');grounds.addColorStop(1,'#33251f');
    ctx.save();ctx.beginPath();ctx.ellipse(.371,cy,rx,ry,-.06,0,Math.PI*2);ctx.clip();ctx.fillStyle=grounds;ctx.fillRect(.22,.6,.30,.18);
    for(let i=0;i<190;i++){
      const x=Math.sin(i*67.1)*rx,y=Math.cos(i*44.2)*ry;
      ctx.fillStyle=i%3===0?'#977050':'#35231c';
      ctx.fillRect(.371+x,cy+y,.0022,.0017);
    }
    ctx.restore();
    if(interval){
      const t=performance.now()*.0017;
      for(let i=0;i<20;i++){
        const travel=(t+i*.173)%1;
        ctx.fillStyle=i%2?'#5f3d2b':'#33271e';
        ctx.fillRect(.366+Math.sin(i*43.3)*(.002+travel*.011),.606+(cy-.606)*travel,.003,.0045);
      }
    }
  }
  function updateMass() {
    drawGrounds();
    $('scaleDisplay').textContent=showValue();
    $('massReadout').textContent=showValue();
    $('massProgress').value=draft.mass;
    $('toTamp').disabled=draft.mass<8 || interval!==null;
    $('skim').disabled=draft.mass<=0 || interval!==null;
    $('topUp').disabled=draft.mass>=24 || interval!==null;
  }
  function grindCoffee() {
    if(interval) {stopGrinder();draw();return}
    lastTick=performance.now();
    interval=setInterval(()=>{
      const now=performance.now();
      draft.mass=Math.min(24,draft.mass+(now-lastTick)*.0029);
      lastTick=now;
      if(draft.mass>=24){stopGrinder();draw();return}
      updateMass();
    },45);
    setMotor('grinder');draw();
  }
  function setTilt(value) {
    draft.tilt=Number(value);
    $('tampAngle').value=draft.tilt;
    $('tiltReadout').textContent=draft.tilt===0?'Level':Math.abs(draft.tilt)+'° '+(draft.tilt<0?'left':'right');
    $('tamperModel').style.setProperty('--angle',draft.tilt+'deg');
  }
  function press() {
    if(state!=='align')return;
    state='pressing';
    $('tamperModel').classList.add('pressed');
    $('pressTamp').disabled=true;
    $('pressTamp').textContent='Pressing the puck…';
    $('tampAngle').disabled=true;
    $('centerTamp').disabled=true;
    note(260,.12);
    pressTimer=setTimeout(()=>{state='seated';draw()},420);
  }
  function draw() {
    const panel=$('prepPanel'),scale=$('scaleDisplay'),tamper=$('tamperModel');
    const weighing=state==='weigh';
    $('benchModel').src=asset(weighing?'prep-grinder':'prep-basket');
    tamper.hidden=weighing;
    $('groundView').hidden=!weighing;
    tamper.src=asset('prep-tamper');
    tamper.classList.toggle('pressed',state==='seated');
    if(weighing) {
      panel.innerHTML=`<h3>Weigh the grounds</h3><p>Stop the grinder near <strong>${target} g</strong>. Use a short pulse or skim a little off to fine-tune the dose.</p>
      <div class="prep-measure"><output id="massReadout"></output><span>${grind} grind</span></div>
      <progress id="massProgress" max="24" aria-label="Ground coffee in grams"></progress>
      <div class="prep-small"><button id="skim" class="choice">Skim 0.2 g</button><button id="topUp" class="choice">Pulse 0.2 g</button></div>
      <button id="runGrinder" class="primary">${interval?'Stop grinding':'Start grinder'}</button>
      <button id="toTamp" class="secondary-action">Move to the tamping mat</button>`;
      $('runGrinder').onclick=grindCoffee;
      $('runGrinder').disabled=draft.mass>=24 && !interval;
      $('skim').onclick=()=>{draft.mass=Math.max(0,draft.mass-.2);draw()};
      $('topUp').onclick=()=>{draft.mass=Math.min(24,draft.mass+.2);draw()};
      $('toTamp').onclick=()=>{draft.mass=Number(draft.mass.toFixed(1));state='align';draw()};
      updateMass();
    } else if(state==='align') {
      scale.textContent=showValue();
      panel.innerHTML=`<h3>Level the tamper</h3><p>Line the tamper up with the basket rim, then press the grounds into an even puck.</p>
      <label class="label" for="tampAngle">Tamper angle <output id="tiltReadout"></output></label>
      <input type="range" min="-8" max="8" value="${draft.tilt}" step="0.5" id="tampAngle">
      <div class="meter-caption"><span>Left</span><span>Right</span></div>
      <button id="centerTamp" class="secondary-action">Set level</button>
      <button id="pressTamp" class="primary">Press the puck</button>`;
      $('tampAngle').oninput=e=>setTilt(e.target.value);
      $('centerTamp').onclick=()=>setTilt(0);
      $('pressTamp').onclick=press;
      setTilt(draft.tilt);
    } else {
      scale.textContent=showValue();
      panel.innerHTML=`<h3>The puck is ready</h3><p>${showValue()} of ${grind.toLowerCase()} ground coffee. ${Math.abs(draft.tilt)<=1?'The bed is level.':'The bed slopes '+Math.abs(draft.tilt)+'° to one side.'}</p>
      <button id="seatBasket" class="primary">Seat the portafilter</button><button id="retamp" class="secondary-action">Adjust the tamp</button>`;
      $('retamp').onclick=()=>{state='align';draw()};
      $('seatBasket').onclick=()=>{
        const puck={mass:draft.mass,tilt:draft.tilt,grind};
        dialog.close();
        onSeat(puck);
      };
    }
  }
  dialog.addEventListener('close',cleanUp,{once:true});
  document.addEventListener('visibilitychange',visibility);
  draw();
}
