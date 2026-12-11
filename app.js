const $=id=>document.getElementById(id);
const asset=name=>'assets/'+name+'.webp';
const colours={Olive:'#75805c',Chalk:'#e4dece',Terracotta:'#b16950',Ink:'#373a38',Ochre:'#c8984e',Fjord:'#7b99a5'};
const vessels={Espresso:[60,80,100],Cappuccino:[150,180,220,250],Mug:[240,320,380],Tumbler:[200,300,400]};
const shapes=['Tulip','Round','Straight'], materials=['Stoneware','Porcelain','Enamel'];
const first={type:'Cappuccino',shape:'Tulip',material:'Stoneware',size:220,colour:'Olive',finish:'Satin'};
const recipes={
  Espresso:{tool:'Espresso machine',target:36,unit:'g',rate:1.55,action:'Pull the shot',stop:'Stop extraction',instruction:'Stop the shot at 36 ml. Watch the yield as the cup fills.'},
  'Frothed coffee':{tool:'Handheld frother',target:180,unit:'ml',rate:28,action:'Froth the milk',stop:'Stop pouring',instruction:'Whisk the milk, then add it to the coffee. Aim for 180 ml.'},
  'Filter kaapi':{tool:'South Indian filter',target:120,unit:'ml',rate:18,action:'Pour the decoction',stop:'Finish the pour',instruction:'Start with the decoction, then pour hot milk to reach 120 ml.'}
};
function read(key,fallback){try{return JSON.parse(localStorage.getItem('stillroom.'+key))??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem('stillroom.'+key,JSON.stringify(value))}catch{}}
function restoreCup(value){
  if(!value||!Object.hasOwn(vessels,value.type)||!vessels[value.type].includes(value.size)
    ||!Object.hasOwn(colours,value.colour)||!materials.includes(value.material)||!shapes.includes(value.shape))return null;
  const {type,size,colour,shape,material}=value;
  return {type,size,colour,shape,material,finish:value.finish==='Gloss'?'Gloss':'Satin'};
}
const cup=restoreCup(read('cup',null))||{...first};
let counterCup=restoreCup(read('counterCup',null));
let journal=read('journal',[]);if(!Array.isArray(journal))journal=[];
journal=journal.filter(x=>x&&Object.hasOwn(recipes,x.recipe)&&Object.hasOwn(colours,x.colour)&&shapes.includes(x.shape)&&Number.isFinite(x.volume)).slice(0,50);
let page='studio',recipe='Espresso',phase='idle',volume=0,startTime=0,startVolume=0,timer=null,outcome='',sound=false,ac;
let quality=read('quality','High'),focus=read('focus','Soft');
if(!['Low','Balanced','High'].includes(quality))quality='High';
const stage=document.querySelector('.stage');
new ResizeObserver(()=>stage.style.setProperty('--equipment-size',Math.min(stage.clientWidth,stage.clientHeight)*.98+'px')).observe(stage);
const renderer=makeCupRenderer($('cupView'));
function soundLabel(){$('sound').textContent=sound?'On':'Off';$('sound').setAttribute('aria-pressed',sound)}
$('sound').onclick=async()=>{sound=!sound;if(sound){try{ac??=new (window.AudioContext||window.webkitAudioContext)();await ac.resume()}catch{sound=false}}soundLabel();setMotor(sound&&phase==='whisk'?'whisk':sound&&['decoction','pour'].includes(phase)?recipe==='Espresso'?'espresso':'liquid':null);};
function select(id,label,values,active){return '<div class="field"><label class="label" for="'+id+'">'+label+'</label><select id="'+id+'">'+values.map(v=>'<option value="'+v+'" '+(v===active?'selected':'')+'>'+v+(id==='size'?' ml':'')+'</option>').join('')+'</select></div>'}
function renderCup(){renderer.update({...cup,hex:colours[cup.colour].slice(1)},volume/cup.size,(milkStage()&&volume>latte.shot+2)||recipe!=='Espresso'&&ready&&phase!=='decoction'&&volume>(recipe==='Filter kaapi'?decoction:24)+2,['pour','decoction','milkPour'].includes(phase)&&(recipe!=='Espresso'||milkStage()||shotGrams>.08),page==='brew'?activeLayout():null,quality,phase==='milkPour'||phase==='pour'&&recipe!=='Espresso',milkStage()?latte.pour:null);
  $('cupView').setAttribute('aria-label',cup.colour+' '+cup.material+' '+cup.shape+' '+cup.type+', '+cup.size+' ml. Drag or use arrow keys to rotate.') }
function summary(){return cup.colour+' '+cup.shape+' · '+cup.material+' · '+cup.size+' ml'}
const equipment = {'Espresso':'espresso-station', 'Frothed coffee':'frother-station', 'Filter kaapi':'filter-station'};
const settings = {dose:18, grind:'Medium', milk:'Whole milk', blend:'Balanced'};
let preparedPuck=null,shotSeconds=0,shotGrams=0;
let pausedAt=0,aeration=0, decoction=0, ready=false, taste='', servedAt=0, motor=null;
function recipeTarget(){return recipe==='Espresso'?Math.round((preparedPuck?.mass??settings.dose)*2):recipes[recipe].target}
function concentrate(){return {Light:25,Balanced:38,Bold:50}[settings.blend]}
function brewRate(){
  if(recipe==='Espresso'){
    const mass=preparedPuck?.mass??settings.dose;
    const unevenFlow=1+Math.abs(preparedPuck?.tilt??0)*.046;
    return {Fine:1.05,Medium:1.55,Coarse:2.4}[settings.grind]*18/mass*unevenFlow;
  }
  if(recipe==='Filter kaapi'&&phase==='decoction')return 12;
  return recipe==='Frothed coffee'?26:18;
}
function measureShot(elapsed){
  shotSeconds=elapsed;
  const dose=preparedPuck?.mass??settings.dose;
  const firstDrop={Fine:4.25,Medium:3.0,Coarse:1.9}[settings.grind]*dose/18;
  const flowing=Math.max(0,elapsed-firstDrop);
  // Integrate a gentle ramp from the first drops to the steady pump flow.
  const mass=brewRate()*(flowing-1.65*(1-Math.exp(-flowing/1.65)));
  const cremaFactor=1.06+.11*Math.exp(-mass/24);
  volume=Math.min(cup.size,mass*cremaFactor);
  shotGrams=volume/cremaFactor;
}
function setMotor(mode){
  if(motor){try{motor.stop();motor.disconnect()}catch{}motor=null}
  if(!sound||!ac||!mode)return;
  const filter=ac.createBiquadFilter(),gain=ac.createGain();
  filter.type='lowpass';filter.frequency.value=mode==='grinder'?1450:mode==='whisk'?1300:mode==='espresso'?390:2300;
  gain.gain.setValueAtTime(.001,ac.currentTime);gain.gain.linearRampToValueAtTime(mode==='liquid'?.027:.011,ac.currentTime+.12);
  if(mode==='liquid'){
    const b=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),samples=b.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=(Math.random()*2-1)*(.65+.35*Math.sin(i*.003));
    motor=ac.createBufferSource();motor.buffer=b;motor.loop=true;
  }else{motor=ac.createOscillator();motor.type=mode==='whisk'?'triangle':'sawtooth';motor.frequency.value=mode==='grinder'?103:mode==='whisk'?166:62}
  motor.connect(filter);filter.connect(gain);gain.connect(ac.destination);motor.start();
}
function resetBrew(){inspecting=false;shotSeconds=shotGrams=0;latte=null;whiskDepth=52;foamSeconds=0;coarseSeconds=0;preparedPuck=null;pausedAt=0;clearInterval(timer);timer=null;setMotor(null);phase='idle';volume=0;aeration=0;decoction=0;ready=false;taste=''}
function brewControls(){
  if(recipe==='Espresso')return '<div class="pair">'+select('dose','Coffee dose',['16 g','18 g','20 g'],settings.dose+' g')+select('grind','Grind', ['Fine','Medium','Coarse'],settings.grind)+'</div>'+
    '<div class="prep-entry"><button type="button" class="manual-action" id="handPrep">'+(preparedPuck?'Prepare another puck':'Prepare the puck by hand')+'</button><span>'+(preparedPuck?preparedPuck.mass.toFixed(1)+' g · '+Math.abs(preparedPuck.tilt)+'° tilt':'Grind · Weigh · Tamp')+'</span></div>';
  if(recipe==='Frothed coffee')return select('milk','Milk',['Whole milk','Oat milk'],settings.milk);
  return select('blend','Decoction strength',['Light','Balanced','Bold'],settings.blend);
}
function instruction(){
  if(recipe==='Espresso')return 'Pull the shot and stop the pump near '+recipeTarget()+' g on the scale.';
  if(recipe==='Frothed coffee')return 'Whisk until the foam reaches the marked band, then pour the milk over the coffee.';
  return 'Measure the decoction into your cup first. Add hot milk until the serving reaches 120 ml.';
}
function actionLabel(){
  if(phase==='pour')return recipe==='Espresso'?'Stop extraction':'Finish the pour';
  if(phase==='decoction')return 'Switch to milk';
  if(phase==='whisk')return 'Finish frothing';
  if(recipe==='Espresso')return 'Pull the shot';
  if(ready)return 'Pour the milk';
  return recipe==='Frothed coffee'?'Start the frother':'Pour the decoction';
}
function updateMeter(){
  const whisk=phase==='whisk',target=phase==='decoction'?concentrate():recipeTarget(),pct=whisk?aeration:100*volume/cup.size;
  const espresso=recipe==='Espresso';
  const display=whisk?Math.round(aeration)+'%':espresso?shotGrams.toFixed(1)+' g':Math.round(volume)+' ml';
  $('yield').textContent=display;$('level').style.width=Math.min(100,pct)+'%';
  $('targetMark').style.left=Math.min(99,whisk?64:100*target*(espresso?1.09:1)/cup.size)+'%';
  if(!whisk)$('meterLabel').textContent=espresso?(phase==='pour'?(shotGrams<.08?'Wetting puck':'Extraction')+' · '+shotSeconds.toFixed(1)+' s':'Scale tared'):phase==='decoction'?'Decoction in cup':'Volume in cup';
  $('meterGoal').textContent=whisk?'Aim for 55–75%':'Target '+target+(espresso?' g':' ml');

}
function doAction(){
  if(phase==='pour'){finish();return}
  if(phase==='whisk'||phase==='decoction'){finishPrep();return}
  if(phase!=='idle')return;
  if(!ready&&!doseBeans())return;
  if(recipe==='Frothed coffee'&&!ready){phase='whisk';volume=Math.min(24,cup.size*.30)}
  else if(recipe==='Filter kaapi'&&!ready)phase='decoction';
  else phase='pour';
  showBrew();setMotor(phase==='milkPour'?'liquid':phase==='whisk'?'whisk':recipe==='Espresso'?'espresso':'liquid');
  startTime=performance.now();startVolume=volume;let previous=-1,previousElapsed=0;

  timer=setInterval(()=>{
    if(pausedAt)return;
    const elapsed=(performance.now()-startTime)/1000;
    if(phase==='whisk'){advanceFoam(Math.max(0,elapsed-previousElapsed));drawMilkSurface()}
    else if(recipe==='Espresso')measureShot(elapsed);
    else volume=Math.min(cup.size,startVolume+elapsed*brewRate());
    previousElapsed=elapsed;updateMeter();if(recipe==='Espresso')updatePressureGauge();
    const bucket=recipe==='Espresso'?Math.floor(shotGrams*2):Math.floor(volume/cup.size*55);
    if(bucket!==previous){renderCup();previous=bucket}
    if(phase==='whisk'&&aeration>=100)finishPrep();
    else if(volume>=cup.size){if(phase==='decoction')decoction=volume;finish()}
  },80);
}
function finishPrep(){
  clearInterval(timer);setMotor(null);if(phase==='decoction')decoction=volume;
  ready=true;phase='idle';showBrew();
}
function tasting(){
  if(volume<4)return 'Just a few drops reached the cup. Let the next pour run longer before tasting.';
  if(recipe==='Frothed coffee'&&volume<50)return 'The serving is mostly concentrated coffee. Pour more milk to taste how the foam changes the texture.';
  if(recipe==='Espresso'){
    const ratio=shotGrams/(preparedPuck?.mass??settings.dose);
    if(preparedPuck && Math.abs(preparedPuck.tilt)>3)return 'The bed was tilted. Water followed the shallower side, leaving an uneven shot. Level the tamper before your next pull.';
    if(preparedPuck && Math.abs(preparedPuck.mass-settings.dose)>2)return preparedPuck.mass>settings.dose?'The heavier dose slowed the flow at this grind. Skim the basket closer to your target for the next shot.':'The lighter dose let the shot run faster. Pulse the grinder closer to your target for a fuller cup.';
    if(settings.grind==='Coarse')return 'A fast-running shot with a light body. Keep the dose and try a finer grind for more depth.';
    if(settings.grind==='Fine'&&ratio>2.2)return 'A slow extraction and long yield give this shot a dry finish. Try stopping a little earlier.';
    if(ratio<1.65)return 'A concentrated, short pour with a sharp finish. A little more yield would soften it.';
    return ratio>2.3?'A long shot with a softer body. Reduce the yield for a more concentrated cup.':'A rounded shot with balanced body. This dose and yield make a good starting recipe.';
  }
  if(recipe==='Frothed coffee'&&coarseSeconds>foamSeconds*.4)return 'Large bubbles break at the surface. Immerse the whisk a little deeper next time for a silkier cap.';
  if(recipe==='Frothed coffee')return aeration<55?'The milk pours thinly and leaves a light cap. Whisk a little longer for a softer texture.':aeration>75?'A thick cap sits above the coffee. Stop the frother earlier for finer foam.':'Fine foam and a soft milk texture carry through the sip.';
  const fraction=decoction/Math.max(1,volume);
  return fraction>.47?'A bold, decoction-forward cup. More milk would mellow the finish.':fraction<.23?'Mild and milky. A larger measure of decoction would bring the coffee forward.':'The decoction comes through the milk with an even, rounded finish.';
}
function finish(){
  if(!['pour','decoction'].includes(phase))return;
  clearInterval(timer);setMotor(null);
  if(recipe==='Espresso')measureShot(((pausedAt||performance.now())-startTime)/1000);
  phase='done';const target=recipeTarget(),yieldAmount=recipe==='Espresso'?shotGrams:volume;
  outcome=volume>=cup.size?'Filled to the rim':Math.abs(yieldAmount-target)<=target*.10?'Right on recipe':yieldAmount<target?'A shorter serving':'A longer pour';
  taste=tasting()+' '+coffees[counter.coffee][0]+' · '+coffees[counter.coffee][1]+'.';servedAt=Date.now();
  const extraction=recipe==='Espresso'?{doseG:preparedPuck?.mass??settings.dose,yieldG:Math.round(shotGrams*10)/10,seconds:Math.round(shotSeconds*10)/10}:null;
  journal.unshift({recipe,extraction,volume:Math.round(volume),outcome,taste,puck:preparedPuck?{...preparedPuck}:null,settings:{...settings},aeration:Math.round(aeration),decoction:Math.round(decoction),...cup,coffee:counter.coffee,date:servedAt});
  journal=journal.slice(0,50);save('journal',journal);updateCount();showBrew();
}
function updateCount(){$('count').textContent=journal.length?'('+journal.length+')':''}
function pauseClock(){
  if(timer&&!pausedAt&&['pour','whisk','decoction','milkPour'].includes(phase)){pausedAt=performance.now();setMotor(null)}
}
function resumeClock(){
  if(!pausedAt||document.hidden||$('modal').open)return;
  startTime+=performance.now()-pausedAt;pausedAt=0;
  setMotor(phase==='milkPour'?'liquid':phase==='whisk'?'whisk':recipe==='Espresso'?'espresso':'liquid');
}
document.addEventListener('visibilitychange',()=>document.hidden?pauseClock():resumeClock());
$('modal').addEventListener('close',resumeClock);
function openModal(title,kicker,html){pauseClock();$('settingsAudio').hidden=true;$('modalTitle').textContent=title;$('modalKicker').textContent=kicker;$('modalBody').innerHTML=html;$('modal').showModal()}
$('roomNav').onclick=()=>document.body.classList.contains('dressing')?closeCounter():openCounter();
$('journalNav').onclick=()=>{openModal('Brew journal','YOUR COFFEE CORNER','');const root=$('modalBody');
 if(!journal.length){root.innerHTML='<p class="empty">Your first cup belongs here. Finish a brew to record its recipe, vessel and yield.</p>';return}
 for(const entry of journal){const row=document.createElement('div');row.className='journal-item';const l=document.createElement('div'),name=document.createElement('strong'),spec=document.createElement('small'),v=document.createElement('b');name.textContent=entry.drink||entry.recipe;spec.textContent=entry.colour+' '+entry.shape+' · '+entry.material+' · '+entry.size+' ml';v.textContent=entry.volume+' ml';l.append(name,spec);if(entry.extraction){const line=document.createElement('small'),e=entry.extraction;line.textContent=e.doseG+' g in · '+e.yieldG+' g out · '+e.seconds+' s';l.append(line)}if(entry.puck&&Number.isFinite(entry.puck.mass)&&Number.isFinite(entry.puck.tilt)){const puckLine=document.createElement('small');puckLine.textContent=entry.puck.mass.toFixed(1)+' g in the basket · '+Math.abs(entry.puck.tilt)+'° tamp angle';l.append(puckLine)}if(entry.taste){const notes=document.createElement('small');notes.textContent=entry.taste;l.append(notes)}row.append(l,v);root.append(row)}};
$('home').onclick=$('backRoom').onclick=showRoomScene;$('close').onclick=()=>$('modal').close();
$('modal').addEventListener('click',e=>{if(e.target===$('modal')){const b=$('modal').getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)$('modal').close()}});
$('rotate').onclick=()=>renderer.rotate();
function expand(){const el=document.querySelector('.stage');const on=el.classList.toggle('enlarged');$('expand').setAttribute('aria-label',on?'Close expanded preview':'Expand cup preview');$('expand').textContent=on?'×':'⛶';document.body.style.overflow=on?'hidden':''}
$('expand').onclick=expand;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.stage.enlarged'))expand()});

function applyFocus(){stage.style.setProperty('--plate-blur',focus==='Sharp'?'0px':focus==='Soft'?'.45px':'2px')}
$('graphics').onclick=()=>{
  openModal('Settings','','<div class="setting-list">'+select('quality','Render quality',['Low','Balanced','High'],quality)+select('focus','Background focus',['Sharp','Soft','Shallow'],focus)+'</div>');
  $('settingsAudio').hidden=false;
  $('quality').onchange=e=>{quality=e.target.value;save('quality',quality);if(page==='room')paintCounter();else renderCup()};
  $('focus').onchange=e=>{focus=e.target.value;save('focus',focus);applyFocus()};
};
applyFocus();soundLabel();updateCount();showRoomScene();
