// Scene coordinates are fractions of the source photograph, including on cropped screens.
const cameraViews=[
  {shelf:[.66,.21],machine:[.72,.46],mobile:.65},
  {shelf:[.51,.24],machine:[.47,.60],mobile:.52},
  {shelf:[.63,.23],machine:[.69,.52],mobile:.57}
];
const shelfCups=[
  {type:'Espresso',x:.162,colour:'Terracotta',shape:'Straight'},
  {type:'Cappuccino',x:.367,colour:'Olive',shape:'Tulip'},
  {type:'Mug',x:.597,colour:'Chalk',shape:'Straight'},
  {type:'Tumbler',x:.829,colour:'Ink',shape:'Straight'}
];
let sampleGroup='colour',placed=false,dragX=0,dragY=0;
function setView(view){
  page=view;document.body.dataset.view=view;
  const roomView=view==='room'||view==='shelf';
  $('living').hidden=!roomView;$('work').hidden=roomView;
  if(stage.classList.contains('enlarged'))expand();
  window.scrollTo(0,0);
}
function showRoomScene(){resetBrew();setView('room');applyRoom()}
function applyRoom(){
  save('room',room);
  if(page!=='room')return;
  const name=rooms[room][0].split(' '),last=name.pop();
  $('roomTitle').innerHTML=name.join(' ')+' <em>'+last.toLowerCase()+'.</em>';
  $('living').querySelector('.eyeline').textContent='HOME BARISTA SIMULATOR';
  $('roomPhoto').src=asset(rooms[room][1]);$('roomPhoto').alt=rooms[room][2]+' in a home coffee corner';
  $('roomObjects').innerHTML='<button class="object-pin" id="shelfPin"><i></i><span>Cup shelf</span></button><button class="object-pin" id="machinePin"><i></i><span>Espresso machine</span></button>';
  $('shelfPin').onclick=$('enterShelf').onclick=showShelf;
  $('machinePin').onclick=()=>{recipe='Espresso';showShelf()};
  $('enterShelf').innerHTML='Pick up a cup <span aria-hidden="true">↗</span>';
  placePins();
}
function showShelf(){
  setView('shelf');
  $('roomPhoto').src=asset('cup-shelf');$('roomPhoto').alt='Four cups from left to right: a small espresso cup, olive cappuccino cup, stoneware mug and handleless tumbler.';
  $('roomTitle').innerHTML='The cup <em>shelf.</em>';
  $('living').querySelector('.eyeline').textContent='CHOOSE A CUP TO CUSTOMISE';
  $('enterShelf').textContent='‹ Back to the room';$('enterShelf').onclick=showRoomScene;
  $('roomObjects').innerHTML=shelfCups.map(({type})=>'<button class="shelf-cup" aria-label="Pick up '+type+'"><span>'+type+'</span></button>').join('');
  [...$('roomObjects').children].forEach((button,i)=>button.onclick=()=>{
    const preset=shelfCups[i];
    if(cup.type!==preset.type)Object.assign(cup,{type:preset.type,colour:preset.colour,shape:preset.shape,size:vessels[preset.type][1]});
    save('cup',cup);showStudio();note(510);
  });
  placePins();
}
function placePins(){
  if(page!=='room'&&page!=='shelf')return;
  const frame=$('roomFrame'),photo=$('roomPhoto'),w=frame.clientWidth,h=frame.clientHeight;
  if(!w||!h)return;
  const aspect=photo.naturalWidth/photo.naturalHeight||16/9,shelf=page==='shelf',mobile=w<661;
  const view=cameraViews[room],pos=mobile?view.mobile:.5;
  frame.style.setProperty('--room-x',(shelf?50:pos*100)+'%');
  const iw=shelf?Math.min(w,h*aspect):Math.max(w,h*aspect),ih=iw/aspect;
  const left=(w-iw)*(shelf?.5:pos),top=(h-ih)*(shelf&&mobile?.48:.5);
  if(shelf){
    [...$('roomObjects').children].forEach((b,i)=>{
      Object.assign(b.style,{left:(left+shelfCups[i].x*iw)+'px',top:(top+ih*.37)+'px',width:iw*.18+'px',height:ih*.4+'px'});
    });return
  }
  for(const [id,point] of [['shelfPin',view.shelf],['machinePin',view.machine]]){
    const b=$(id);if(!b)continue;
    const x=Math.max(15,Math.min(w-15,left+point[0]*iw));b.style.left=x+'px';b.style.top=(top+point[1]*ih)+'px';b.classList.toggle('right-pin',x>w*.60);
  }
}
function projection(w,h,station){
  const square=Math.min(w,h)*.98, photo=station===stationLayout.Espresso;
  const ih=Math.max(h,w/1.5);
  const zoom=photo?ih*.125:station?square/station.scale*.79:Math.min(h*.204,w*.19);
  const targetX=photo?w*.5+ih*1.5*.005:station?w*.5+(station.origin[0]-.5)*square:w*.52;
  const targetY=photo?h*.5+ih*.255:station?h*.46+(station.origin[1]-.5)*square:h*.71;
  const loose=page==='brew'&&!placed;
  const direction=w<661&&targetX>w*.56?-1:1;
  const offset=loose?direction*Math.min(w*.22,205):0;
  return {zoom,targetX,targetY,cx:targetX+offset+(loose?dragX:0),cy:targetY+(loose?h*.025+dragY:0)};
}
function alignWorkbench(){
  if(page!=='studio'&&page!=='brew')return;
  const w=stage.clientWidth,h=stage.clientHeight,{zoom,cx,cy,targetX,targetY}=projection(w,h,page==='brew'?activeLayout():null);
  for(const [key,num] of Object.entries({cx,cy,cw:zoom*2.8,ch:zoom*.84}))stage.style.setProperty('--'+key,num+'px');
  function locate(id,x,y,width,height){const b=$(id);if(!b)return;b.style.left=x+'px';b.style.top=y+'px';if(width)b.style.width=width+'px';if(height)b.style.height=height+'px'}
  locate('dropMark',targetX,targetY,zoom*2.4,zoom*.68);
  locate('carryCup',cx,cy,zoom*2.9,zoom*1.96);
  const imageH=Math.max(h,w/1.5);
  const actionX=recipe==='Espresso'?w*.5-imageH*1.5*.285:w*.55;
  const actionY=recipe==='Espresso'?h*.5-imageH*.26:h*.43;
  locate('appliance',Math.max(77,Math.min(w-77,actionX)),Math.max(w<661?165:185,Math.min(h-45,actionY)));
  renderer.redraw();
}
function heading(label,title){$('stationName').textContent=label;$('sceneTitle').innerHTML=title}
function showStudio(){
  resetBrew();setView('studio');stationView();$('objectActions').replaceChildren();
  $('backRoom').onclick=showShelf;$('backRoom').innerHTML='‹ <span>Cup shelf</span>';
  heading('THE CERAMICS TABLE','Your <em>'+cup.type.toLowerCase()+'.</em>');
  const trays={colour:Object.keys(colours),shape:shapes,material:materials,size:vessels[cup.type],finish:['Satin','Gloss']};
  const tabs=Object.keys(trays).map(k=>'<button class="type-tab" data-tray="'+k+'" aria-pressed="'+(sampleGroup===k)+'">'+({colour:'Glaze',shape:'Shape',material:'Material',size:'Size',finish:'Finish'}[k])+'</button>').join('');
  const samples=trays[sampleGroup].map(v=>sampleGroup==='colour'?'<button class="swatch" style="--c:'+colours[v]+'" aria-label="'+v+'" title="'+v+'" data-sample="'+v+'" aria-pressed="'+(cup.colour===v)+'"></button>':'<button class="sample" data-sample="'+v+'" aria-pressed="'+(cup[sampleGroup]===v)+'">'+v+(sampleGroup==='size'?' ml':'')+'</button>').join('');
  $('controls').innerHTML='<div class="dock-left"><span class="dock-label">In your hands</span><h2 class="dock-title">'+cup.colour+' '+cup.shape+'</h2><p class="dock-copy">'+cup.material+' · '+cup.size+' ml · '+cup.finish+'</p></div><div class="dock-center"><div class="type-tabs">'+tabs+'</div><div class="sample-tray">'+samples+'</div></div><div class="dock-actions"><button class="cream-button" id="continue">Take to the counter ↗</button></div>';
  for(const b of document.querySelectorAll('[data-tray]'))b.onclick=()=>{sampleGroup=b.dataset.tray;showStudio();document.querySelector('[data-tray="'+sampleGroup+'"]').focus({preventScroll:true})};
  for(const b of document.querySelectorAll('[data-sample]'))b.onclick=()=>{const v=b.dataset.sample;cup[sampleGroup]=sampleGroup==='size'?Number(v):v;save('cup',cup);showStudio();document.querySelector('[data-sample="'+v+'"]').focus({preventScroll:true});note(415)};
  $('continue').onclick=()=>{placed=false;dragX=dragY=0;showBrew();note(495)};
  renderCup();alignWorkbench();
}
function stationView(){
  const counter=page==='brew';
  stage.classList.toggle('counter',counter);stage.classList.toggle('espresso',counter&&recipe==='Espresso'&&!milkStage());stage.classList.toggle('place-mode',counter&&!placed);
  stage.classList.toggle('whisking',counter&&phase==='whisk');
  stage.classList.toggle('latte-pour',counter&&milkStage());
  if(!counter)return;
  if(milkStage()){$('pitcherArt').src=asset('milk-pitcher');$('pitcherArt').hidden=phase!=='milkPour';return}
  if(recipe!=='Espresso')$('machineArt').src=asset(phase==='whisk'?'whisk-in-cup':equipment[recipe]);
  $('pitcherArt').hidden=!(recipe!=='Espresso'&&['pour','decoction'].includes(phase));
  if(!$('pitcherArt').hidden)$('pitcherArt').src=asset(phase==='decoction'?'decoction-pitcher':'milk-pitcher');
}
function seatCup(){placed=true;dragX=dragY=0;showBrew();note(525);$('appliance')?.focus({preventScroll:true})}
function bindCarry(){
  const el=$('carryCup');let start=null;
  el.onpointerdown=e=>{start=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId)};
  el.onpointermove=e=>{if(start){dragX=e.clientX-start[0];dragY=e.clientY-start[1];alignWorkbench()}};
  el.onpointerup=e=>{
    if(!start)return;
    const p=projection(stage.clientWidth,stage.clientHeight,stationLayout[recipe]);
    const click=Math.hypot(e.clientX-start[0],e.clientY-start[1])<6;
    start=null;
    if(click||Math.hypot(p.cx-p.targetX,p.cy-p.targetY)<Math.max(45,p.zoom*1.1))seatCup();
    else{dragX=dragY=0;alignWorkbench()}
  };
  el.onpointercancel=()=>{start=null;dragX=dragY=0;alignWorkbench()};
  el.onclick=e=>{if(e.detail===0)seatCup()};
}
function methods(){
  openModal('Choose your equipment','COFFEE COUNTER','<div class="mode-options">'+Object.entries(recipes).map(([name,r])=>'<button class="method-option" data-method="'+name+'" aria-pressed="'+(recipe===name)+'"><strong>'+r.tool+'</strong><span>'+name+'</span></button>').join('')+'</div>');
  for(const b of document.querySelectorAll('[data-method]'))b.onclick=()=>{if(recipe!==b.dataset.method){resetBrew();recipe=b.dataset.method;placed=false;dragX=dragY=0} $('modal').close();showBrew()};
}
function adjustBrew(){
  openModal('Dial in your brew',recipes[recipe].tool.toUpperCase(),brewControls()+'<button class="dark-button settings-done" id="settingsDone">Return to counter</button>');
  for(const id of ['dose','grind','milk','blend'])if($(id))$(id).onchange=e=>{if(id==='dose'||id==='grind')preparedPuck=null;settings[id]=id==='dose'?parseInt(e.target.value):e.target.value;showBrew()};
  $('settingsDone').onclick=()=>$('modal').close();
  if($('handPrep'))$('handPrep').onclick=()=>{$('modal').close();prepare()};
}
function prepare(){
  openPreparationBench({target:settings.dose,grind:settings.grind,onSeat:puck=>{preparedPuck=puck;showBrew();note(555)}});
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
function whiskControl(){
  const travel=document.createElement('label');
  travel.className='wand-depth';
  travel.innerHTML='<span>Wand depth</span><input id="immersion" aria-label="Wand depth" type="range" min="10" max="90" step="1"><output id="wandNote"></output>';
  $('objectActions').append(travel);
  const control=$('immersion');
  control.value=whiskDepth;
  function describe(){
    whiskDepth=Number(control.value);
    const sound=whiskDepth<23?'Surface · sputtering':whiskDepth>70?'Deep · rolling milk':'Just below surface';
    control.setAttribute('aria-valuetext',sound);
    $('wandNote').textContent=sound;
    $('machineArt').style.transform='translateY('+((whiskDepth-52)*.095)+'%)';
  }
  control.oninput=describe;describe();
}
function showBrew(){
  if(page!=='brew')setView('brew');stationView();
  $('backRoom').innerHTML='‹ <span>The room</span>';$('backRoom').onclick=showRoomScene;
  $('machineArt').style.transform='';
  const busy=phase!=='idle'&&phase!=='done';
  heading(recipes[recipe].tool.toUpperCase(),phase==='done'?'First <em>sip.</em>':recipe==='Espresso'?'Pull a <em>shot.</em>':recipe==='Filter kaapi'?'Filter <em>kaapi.</em>':'Froth the <em>milk.</em>');
  const actions=$('objectActions'),dock=$('controls');
  actions.innerHTML='';
  if(['milkReady','milkPour'].includes(phase)){milkCounter();return}
  if(phase==='done'){
    dock.innerHTML='<div class="dock-left"><span class="dock-label">'+Math.round(volume)+' ml · '+(latte?'Café latte':recipe)+'</span><h2 class="dock-title">'+outcome+'</h2></div><p class="dock-copy" role="status">'+taste+'</p><div class="dock-actions"><button id="again" class="cream-button">Brew again with this cup</button></div>';
    if(recipe==='Espresso'&&!latte&&volume>0&&cup.size-volume>=5){
      const steam=document.createElement('button');steam.className='dark-button steam-next';steam.textContent='Steam milk for a latte';
      steam.onclick=steamMilk;$('again').before(steam);
    }
    $('again').onclick=()=>{resetBrew();showBrew()};
  }else{
    const label=!placed?'Set down cup':actionLabel();
    const lead=!placed?'Place your cup':phase==='whisk'?'Watch the foam':phase==='decoction'?'Measure the decoction':phase==='pour'?'Watch the yield':ready?'Add the milk':'At the counter';
    const hint=!placed?'Slide the cup onto the marked spot, or tap it to set it down.':busy?'Use the control on the machine or below to stop.':instruction();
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
