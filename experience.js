// Scene coordinates are fractions of the source photograph, including on cropped screens.
const shelfCups=[
  {type:'Espresso',x:.162,colour:'Terracotta',shape:'Straight'},
  {type:'Cappuccino',x:.367,colour:'Olive',shape:'Tulip'},
  {type:'Mug',x:.597,colour:'Chalk',shape:'Straight'},
  {type:'Tumbler',x:.829,colour:'Ink',shape:'Straight'}
];
let inspecting=false,sampleGroup='colour',placed=false,dragX=0,dragY=0;
function setView(view){
  closeCounter();$('roomNav').hidden=view!=='room';page=view;document.body.dataset.view=view;
  const roomView=view==='room'||view==='shelf';
  $('living').hidden=!roomView;$('work').hidden=roomView;
  if(stage.classList.contains('enlarged'))expand();
  window.scrollTo(0,0);
}
function showRoomScene(){resetBrew();setView('room');applyRoom()}
function applyRoom(){paintCounter()}
function startAtCounter(){
  if(!counterCup){showShelf();return}
  resetBrew();Object.assign(cup,counterCup);placed=false;dragX=dragY=0;showBrew();
}
function showShelf(){
  setView('shelf');
  $('roomPhoto').src=asset('cup-shelf');$('roomPhoto').alt='Four cups from left to right: a small espresso cup, olive cappuccino cup, stoneware mug and handleless tumbler.';
  $('roomTitle').textContent='Cup shelf';
  $('counterCaption').textContent='Pick up a cup to customise it.';$('changeCup').hidden=true;
  $('enterShelf').textContent='Back to counter';$('enterShelf').onclick=showRoomScene;
  $('roomObjects').innerHTML=shelfCups.map(({type})=>'<button class="shelf-cup" aria-label="Pick up '+type+'"><span>'+type+'</span></button>').join('');
  [...$('roomObjects').children].forEach((button,i)=>button.onclick=()=>{
    const preset=shelfCups[i];
    if(cup.type!==preset.type)Object.assign(cup,{type:preset.type,colour:preset.colour,shape:preset.shape,size:vessels[preset.type][1]});
    save('cup',cup);showStudio();
  });
  placePins();
}
function placePins(){
  if(page!=='room'&&page!=='shelf')return;
  const frame=$('roomFrame'),photo=$('roomPhoto'),w=frame.clientWidth,h=frame.clientHeight;
  if(!w||!h)return;
  if(page==='room'){paintCamera();return}
  const aspect=photo.naturalWidth/photo.naturalHeight||16/9,iw=Math.min(w,h*aspect),ih=iw/aspect;
  const left=(w-iw)*.5,top=(h-ih)*(w<661?.48:.5);
  [...$('roomObjects').children].forEach((b,i)=>{
    Object.assign(b.style,{left:(left+shelfCups[i].x*iw)+'px',top:(top+ih*.37)+'px',width:iw*.18+'px',height:ih*.4+'px'});
  });
}
function projection(w,h,station){
  if(inspecting&&page==='brew'&&phase==='done'){
    const zoom=Math.min(w*.27,h*.31);
    return {zoom,targetX:w*.5,targetY:h*.59,cx:w*.5,cy:h*.59};
  }
  const square=Math.min(w,h)*.98, photo=station===stationLayout.Espresso;
  const ih=Math.max(h,w/1.5);
  const zoom=photo?ih*groupheadLayout.zoom:station?square/station.scale*.79:Math.min(h*.204,w*.19);
  const targetX=photo?w*.5+ih*1.5*(groupheadLayout.cup[0]-.5):station?w*.5+(station.origin[0]-.5)*square:w*.52;
  const targetY=photo?h*.5+ih*(groupheadLayout.cup[1]-.5):station?h*.46+(station.origin[1]-.5)*square:h*.71;
  const loose=page==='brew'&&!placed;
  const direction=w<661&&targetX>w*.56?-1:1;
  const offset=loose?direction*Math.min(w*.22,205):0;
  return {zoom,targetX,targetY,cx:targetX+offset+(loose?dragX:0),cy:targetY+(loose?h*.025+dragY:0)};
}
function updatePressureGauge(){
  if(page!=='brew'||recipe!=='Espresso'||milkStage()||!groupheadLayout.gauge)return;
  const [pivot,right,up]=groupheadLayout.gauge;
  const w=stage.clientWidth,h=stage.clientHeight,plateH=Math.max(h,w/1.5),plateW=1.5*plateH;
  const settled={Fine:9.4,Medium:9,Coarse:7.5}[settings.grind]-.14*Math.abs(preparedPuck?.tilt??0);
  const pressure=phase==='pour'?settled*(1-Math.exp(-shotSeconds/2)):0;
  const angle=(-132+264*pressure/15)*Math.PI/180;
  const dx=plateW*((right[0]-pivot[0])*Math.sin(angle)+(up[0]-pivot[0])*Math.cos(angle));
  const dy=plateH*((right[1]-pivot[1])*Math.sin(angle)+(up[1]-pivot[1])*Math.cos(angle));
  Object.assign($('pressureNeedle').style,{left:(w*.5+(pivot[0]-.5)*plateW)+'px',top:(h*.5+(pivot[1]-.5)*plateH)+'px',width:Math.hypot(dx,dy)+'px',height:Math.max(1,plateH*.0024)+'px',transform:'translateY(-50%) rotate('+Math.atan2(dy,dx)+'rad)'});
}
function alignWorkbench(){
  if(page!=='studio'&&page!=='brew')return;
  const w=stage.clientWidth,h=stage.clientHeight,{zoom,cx,cy,targetX,targetY}=projection(w,h,page==='brew'?activeLayout():null);
  for(const [key,num] of Object.entries({cx,cy,cw:zoom*2.8,ch:zoom*.84}))stage.style.setProperty('--'+key,num+'px');
  function locate(id,x,y,width,height){const b=$(id);if(!b)return;b.style.left=x+'px';b.style.top=y+'px';if(width)b.style.width=width+'px';if(height)b.style.height=height+'px'}
  locate('dropMark',targetX,targetY,zoom*2.4,zoom*.68);
  locate('carryCup',cx,cy,zoom*2.9,zoom*1.96);
  const imageH=Math.max(h,w/1.5);
  const actionX=recipe==='Espresso'?w*.5+imageH*1.5*(groupheadLayout.control[0]-.5):w*.55;
  const actionY=recipe==='Espresso'?h*.5+imageH*(groupheadLayout.control[1]-.5):h*.43;
  locate('appliance',Math.max(77,Math.min(w-77,actionX)),Math.max(90,Math.min(h-45,actionY)));
  updatePressureGauge();
  if(phase==='whisk')alignWhisk();
  if($('pourGrip'))alignMilkPitcher();
  renderer.redraw();
}
function heading(title){$('sceneTitle').textContent=title}
function showStudio(){
  resetBrew();setView('studio');stationView();$('objectActions').replaceChildren();
  $('backRoom').onclick=showShelf;$('backRoom').innerHTML='Cup shelf';
  heading(cup.type+' · cup shelf');
  const trays={colour:Object.keys(colours),shape:shapes,material:materials,size:vessels[cup.type],finish:['Satin','Gloss']};
  const tabs=Object.keys(trays).map(k=>'<button class="type-tab" data-tray="'+k+'" aria-pressed="'+(sampleGroup===k)+'">'+({colour:'Glaze',shape:'Shape',material:'Material',size:'Size',finish:'Finish'}[k])+'</button>').join('');
  const samples=trays[sampleGroup].map(v=>sampleGroup==='colour'?'<button class="swatch" style="--c:'+colours[v]+'" aria-label="'+v+'" title="'+v+'" data-sample="'+v+'" aria-pressed="'+(cup.colour===v)+'"></button>':'<button class="sample" data-sample="'+v+'" aria-pressed="'+(cup[sampleGroup]===v)+'">'+v+(sampleGroup==='size'?' ml':'')+'</button>').join('');
  $('controls').innerHTML='<div class="dock-left"><h2 class="dock-title">'+cup.colour+' '+cup.shape+'</h2><p class="dock-copy">'+cup.material+' · '+cup.size+' ml · '+cup.finish+'</p></div><div class="dock-center"><div class="type-tabs">'+tabs+'</div><div class="sample-tray">'+samples+'</div></div><div class="dock-actions"><button class="cream-button" id="continue">Use this cup</button></div>';
  for(const b of document.querySelectorAll('[data-tray]'))b.onclick=()=>{sampleGroup=b.dataset.tray;showStudio();document.querySelector('[data-tray="'+sampleGroup+'"]').focus({preventScroll:true})};
  for(const b of document.querySelectorAll('[data-sample]'))b.onclick=()=>{const v=b.dataset.sample;cup[sampleGroup]=sampleGroup==='size'?Number(v):v;save('cup',cup);showStudio();document.querySelector('[data-sample="'+v+'"]').focus({preventScroll:true});};
  $('continue').onclick=()=>{counterCup={...cup};save('counterCup',counterCup);startAtCounter()};
  renderCup();alignWorkbench();
}
function stationView(){
  const counter=page==='brew';
  stage.classList.toggle('inspecting',counter&&phase==='done'&&inspecting);
  stage.classList.toggle('counter',counter);stage.classList.toggle('espresso',counter&&recipe==='Espresso'&&!milkStage());stage.classList.toggle('place-mode',counter&&!placed);
  stage.classList.toggle('whisking',counter&&phase==='whisk');
  stage.classList.toggle('latte-pour',counter&&milkStage());
  $('wandArt').hidden=$('milkSurface').hidden=phase!=='whisk'||!counter;
  if(!counter)return;
  $('pitcherArt').style.transform='';
  if(milkStage()){$('pitcherArt').src=asset('milk-pitcher');$('pitcherArt').hidden=phase==='done';return}
  if(recipe!=='Espresso')$('machineArt').src=asset(phase==='whisk'?'frothing-pitcher':equipment[recipe]);
  $('pitcherArt').hidden=!(recipe!=='Espresso'&&['pour','decoction'].includes(phase));
  if(!$('pitcherArt').hidden)$('pitcherArt').src=asset(phase==='decoction'?'decoction-pitcher':'milk-pitcher');
}
function alignWhisk(){
  const grip=$('immersion');
  if(!grip)return;
  const size=$('equipment').clientWidth;
  const travel=(whiskDepth-24)*.0011;
  // The tip disappears below the measured milk plane as the handle descends.
  $('wandArt').style.transform='translateY('+(travel*100)+'%)';
  $('wandArt').style.clipPath='inset(0 0 '+((1-frothingLayout.surface[1]+travel)*100)+'% 0)';
  Object.assign(grip.style,{
    left:(stage.clientWidth/2+(frothingLayout.grip[0]-.5)*size)+'px',
    top:(stage.clientHeight*.46+(frothingLayout.grip[1]-.5+travel)*size)+'px',
    width:Math.max(48,size*.09)+'px',height:Math.max(52,size*.22)+'px'
  });
}
function seatCup(){placed=true;dragX=dragY=0;showBrew();$('appliance')?.focus({preventScroll:true})}
function bindCarry(){
  const el=$('carryCup');let start=null;
  el.onpointerdown=e=>{start=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId);stage.classList.add('carrying')};
  el.onpointermove=e=>{if(start){dragX=e.clientX-start[0];dragY=e.clientY-start[1];alignWorkbench()}};
  el.onpointerup=e=>{
    if(!start)return;stage.classList.remove('carrying');
    const p=projection(stage.clientWidth,stage.clientHeight,stationLayout[recipe]);
    const click=Math.hypot(e.clientX-start[0],e.clientY-start[1])<6;
    start=null;
    if(click||Math.hypot(p.cx-p.targetX,p.cy-p.targetY)<Math.max(45,p.zoom*1.1))seatCup();
    else{dragX=dragY=0;alignWorkbench()}
  };
  el.onpointercancel=()=>{stage.classList.remove('carrying');start=null;dragX=dragY=0;alignWorkbench()};
  el.onclick=e=>{if(e.detail===0)seatCup()};
}
function methods(){
  openModal('Choose your equipment','COFFEE COUNTER','<div class="mode-options">'+Object.entries(recipes).filter(([name])=>equipped(name)).map(([name,r])=>'<button class="method-option" data-method="'+name+'" aria-pressed="'+(recipe===name)+'"><strong>'+r.tool+'</strong><span>'+name+'</span></button>').join('')+'</div>');
  for(const b of document.querySelectorAll('[data-method]'))b.onclick=()=>{if(recipe!==b.dataset.method){resetBrew();recipe=b.dataset.method;placed=false;dragX=dragY=0} $('modal').close();showBrew()};
}
function adjustBrew(){
  openModal('Dial in your brew',recipes[recipe].tool.toUpperCase(),brewControls()+'<button class="dark-button settings-done" id="settingsDone">Return to counter</button>');
  for(const id of ['dose','grind','milk','blend'])if($(id))$(id).onchange=e=>{if(id==='dose'||id==='grind')preparedPuck=null;settings[id]=id==='dose'?parseInt(e.target.value):e.target.value;showBrew()};
  $('settingsDone').onclick=()=>$('modal').close();
  if($('handPrep'))$('handPrep').onclick=()=>{$('modal').close();prepare()};
}
function prepare(){
  openPreparationBench({target:settings.dose,grind:settings.grind,onSeat:puck=>{preparedPuck=puck;showBrew();}});
}
// Vertical travel controls how much air enters the milk. Keyboard and touch share the range.
let whiskDepth=52, foamSeconds=0, coarseSeconds=0;
function advanceFoam(seconds){
  const depth=whiskDepth/100;
  const airRate=(1-depth)*(settings.milk==='Oat milk'?20:26);
  aeration=Math.min(100,aeration+airRate*seconds);
  foamSeconds+=seconds;
  if(depth<.23)coarseSeconds+=seconds;
}
function drawMilkSurface(){
  const canvas=$('milkSurface'),ctx=canvas.getContext('2d');
  const size=320;
  if(canvas.width!==size){canvas.width=canvas.height=size}
  ctx.setTransform(size,0,0,size,0,0);
  ctx.clearRect(0,0,1,1);
  const [x,y]=frothingLayout.surface;
  const radius=frothingLayout.edge[0]-x;
  const air=aeration/100,depth=whiskDepth/100;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(radius,radius*.38);
  ctx.beginPath();ctx.ellipse(0,0,.89,.89,0,0,2*Math.PI);ctx.clip();
  // The depression deepens as the head goes under. Fine foam collects at the rim.
  const well=ctx.createRadialGradient(0,-.03,0,0,-.03,.78);
  well.addColorStop(0,'rgba(86,64,42,'+(.12+.25*depth)+')');
  well.addColorStop(.58,'rgba(154,133,105,.11)');well.addColorStop(1,'rgba(244,232,206,0)');
  ctx.fillStyle=well;ctx.fillRect(-1,-1,2,2);
  for(let i=0;i<4;i++){
    const a=i*1.6+(foamSeconds*.95)%6.28;
    ctx.beginPath();ctx.arc(0,0,.25+i*.125,a,a+1.35);ctx.lineWidth=.026;
    ctx.strokeStyle='rgba(255,249,230,'+(.19+.1*air)+')';ctx.stroke();
  }
  for(let i=0;i<Math.floor(air*72);i++){
    const a=i*2.39996+.07*Math.sin(foamSeconds+i);
    const r=.57+.31*((i*47)%59)/59;
    ctx.beginPath();ctx.arc(r*Math.cos(a),r*Math.sin(a),.013+(i%4)*.004+(depth<.23?.012:0),0,2*Math.PI);
    ctx.fillStyle=i%4?'#eae0ce':'#c9baa3';ctx.fill();
  }
  ctx.restore();
}
function whiskControl(){
  const grip=document.createElement('button');
  grip.id='immersion';grip.type='button';grip.setAttribute('role','slider');
  grip.setAttribute('aria-label','Frother immersion');grip.setAttribute('aria-orientation','vertical');
  grip.setAttribute('aria-valuemin','10');grip.setAttribute('aria-valuemax','90');
  $('objectActions').append(grip);$('wandArt').src=asset('immersion-whisk');
  function move(v){
    whiskDepth=Math.max(10,Math.min(90,Math.round(v)));
    const note=whiskDepth<23?'Breaking the surface':whiskDepth>70?'Deep in the milk':'Below the surface';
    grip.setAttribute('aria-valuenow',whiskDepth);grip.setAttribute('aria-valuetext',note);
    $('meterLabel').textContent=note;alignWhisk();drawMilkSurface();
  }
  let start=null;
  grip.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;start={y:e.clientY,depth:whiskDepth};grip.setPointerCapture(e.pointerId)};
  grip.onpointermove=e=>{if(start)move(start.depth+(e.clientY-start.y)/Math.max(.5,$('equipment').clientWidth*.0016))};
  grip.onpointerup=grip.onpointercancel=()=>{start=null};
  grip.onkeydown=e=>{
    const values={ArrowUp:whiskDepth-5,ArrowDown:whiskDepth+5,Home:10,End:90};
    if(Object.hasOwn(values,e.key)){e.preventDefault();move(values[e.key])}
  };
  move(whiskDepth);
}
function showBrew(){
  if(page!=='brew')setView('brew');stationView();
  $('backRoom').innerHTML='Counter';$('backRoom').onclick=showRoomScene;
  $('machineArt').style.transform='';
  const busy=phase!=='idle'&&phase!=='done';
  heading(inspecting?'Cup detail':milkStage()?'Milk pitcher':recipes[recipe].tool);
  const actions=$('objectActions'),dock=$('controls');
  actions.innerHTML='';
  if(['milkReady','milkPour'].includes(phase)){milkCounter();return}
  if(phase==='done'){
    dock.innerHTML='<div class="dock-left"><span class="dock-label">'+Math.round(volume)+' ml · '+(latte?'Café latte':recipe)+'</span><h2 class="dock-title">'+outcome+'</h2></div><p class="dock-copy" role="status">'+taste+'</p><div class="dock-actions"><button id="inspectDrink" class="dock-link" aria-pressed="'+inspecting+'">'+(inspecting?'Counter view':'Look into cup')+'</button><button id="again" class="cream-button">Brew again with this cup</button></div>';
    if(recipe==='Espresso'&&!latte&&volume>0&&cup.size-volume>=5){
      const steam=document.createElement('button');steam.className='dark-button steam-next';steam.textContent='Steam milk for a latte';
      steam.onclick=steamMilk;$('again').before(steam);
    }
    $('inspectDrink').onclick=()=>{inspecting=!inspecting;showBrew();$('inspectDrink').focus({preventScroll:true})};
    $('again').onclick=()=>{resetBrew();showBrew()};
  }else{
    const label=!placed?'Set down cup':actionLabel();
    const lead=!placed?'Place your cup':phase==='whisk'?'Frothing milk':phase==='decoction'?'Measure the decoction':phase==='pour'?(recipe==='Espresso'?'Pulling espresso':'Pouring'):ready?'Add the milk':recipe;
    const hint=!placed?'Slide the cup into position, or tap to set it down.':phase==='whisk'?'Drag the frother handle up or down to change the foam.':busy?'':ready?'Pour into the cup, then stop at the serving you want.':instruction();
    dock.innerHTML='<div class="dock-left"><span class="dock-label">'+cup.colour+' '+cup.shape+' · '+cup.size+' ml</span><h2 class="dock-title">'+lead+'</h2><p class="dock-copy">'+hint+'</p></div><div class="dock-center" id="gauge"><div class="target-read"><b class="read-volume" id="yield"></b><span id="meterGoal"></span></div><div class="meter"><i id="level"></i><mark id="targetMark"></mark></div><small id="meterLabel"></small></div><div class="dock-actions">'+(!busy&&!ready?'<button class="dock-link" id="methods">Equipment</button><button class="dock-link" id="adjust">Recipe</button>'+(recipe==='Espresso'&&placed?'<button class="dock-link" id="prepare">Grind &amp; tamp</button>':''):'')+'<button id="brew" class="cream-button">'+label+'</button></div>';
    $('gauge').hidden=!placed;$('brew').onclick=placed?doAction:seatCup;
    if($('methods'))$('methods').onclick=methods;if($('adjust'))$('adjust').onclick=adjustBrew;if($('prepare'))$('prepare').onclick=prepare;
    if(!placed){actions.innerHTML='<div class="target-ring" id="dropMark"></div><button class="drag-cup" id="carryCup" aria-label="Place your cup on the marked spot"></button>';bindCarry()}
    else{actions.innerHTML='<button id="appliance" class="scene-act">'+label+'</button>';$('appliance').onclick=doAction}
    if(phase==='whisk')whiskControl();
    updateMeter();
  }
  renderCup();alignWorkbench();
}
window.addEventListener('DOMContentLoaded',()=>{
  $('roomPhoto').addEventListener('load',placePins);
  new ResizeObserver(placePins).observe($('roomFrame'));
  new ResizeObserver(alignWorkbench).observe(stage);
});
