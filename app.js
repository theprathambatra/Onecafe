const $=id=>document.getElementById(id);
const asset=name=>'assets/'+name+'.webp';
const rooms=[['The living room','living-room','Olive cabinetry · Gallery wall'],['The walnut bar','walnut-bar','Walnut · Stainless steel'],['The open shelves','open-shelves','Oak shelving · Warm light']];
const colours={Olive:'#75805c',Chalk:'#e4dece',Terracotta:'#b16950',Ink:'#373a38',Ochre:'#c8984e',Fjord:'#7b99a5'};
const vessels={Espresso:[60,80,100],Cappuccino:[150,180,220,250],Mug:[240,320,380],Tumbler:[200,300,400]};
const shapes=['Tulip','Round','Straight'], materials=['Stoneware','Porcelain','Enamel'];
const first={type:'Cappuccino',shape:'Tulip',material:'Stoneware',size:220,colour:'Olive',finish:'Satin'};
const recipes={
  Espresso:{tool:'Espresso machine',target:36,unit:'ml',rate:6,action:'Pull the shot',stop:'Stop extraction',instruction:'Stop the shot at 36 ml. Watch the yield as the cup fills.'},
  'Frothed coffee':{tool:'Handheld frother',target:180,unit:'ml',rate:28,action:'Froth the milk',stop:'Stop pouring',instruction:'Whisk the milk, then add it to the coffee. Aim for 180 ml.'},
  'Filter kaapi':{tool:'South Indian filter',target:120,unit:'ml',rate:18,action:'Pour the decoction',stop:'Finish the pour',instruction:'Start with the decoction, then pour hot milk to reach 120 ml.'}
};
function read(key,fallback){try{return JSON.parse(localStorage.getItem('stillroom.'+key))??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem('stillroom.'+key,JSON.stringify(value))}catch{}}
const saved=read('cup',{}),cup={...first};
if(saved && Object.hasOwn(vessels,saved.type)&&shapes.includes(saved.shape)&&materials.includes(saved.material)&&Object.hasOwn(colours,saved.colour)&&vessels[saved.type].includes(saved.size))Object.assign(cup,saved);
if(!['Satin','Gloss'].includes(cup.finish))cup.finish='Satin';
let room=Number(read('room',0));if(!Number.isInteger(room)||!rooms[room])room=0;
let journal=read('journal',[]);if(!Array.isArray(journal))journal=[];
journal=journal.filter(x=>x&&Object.hasOwn(recipes,x.recipe)&&Object.hasOwn(colours,x.colour)&&shapes.includes(x.shape)&&Number.isFinite(x.volume)).slice(0,50);
let page='studio',recipe='Espresso',phase='idle',volume=0,startTime=0,startVolume=0,timer=null,outcome='',sound=false,ac;
let quality=read('quality','High'),focus=read('focus','Soft');
if(!['Low','Balanced','High'].includes(quality))quality='High';
const stage=document.querySelector('.stage');
new ResizeObserver(()=>stage.style.setProperty('--equipment-size',Math.min(stage.clientWidth,stage.clientHeight)*.98+'px')).observe(stage);
const renderer=makeCupRenderer($('cupView'));
const soundPath='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/>';
function soundLabel(){$('sound').innerHTML=soundPath+(sound?'<path d="M15 8q5 4 0 8m3-11q8 7 0 14"/>':'<path d="m16 9 6 6m0-6-6 6"/>')+'</svg> Sound '+(sound?'on':'off');$('sound').setAttribute('aria-pressed',sound)}
function note(f=630,d=.12){if(!sound||!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.026,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+d)}
$('sound').onclick=async()=>{sound=!sound;if(sound){try{ac??=new (window.AudioContext||window.webkitAudioContext)();await ac.resume()}catch{sound=false}}soundLabel();setMotor(sound&&phase==='whisk'?'whisk':sound&&['decoction','pour'].includes(phase)?recipe==='Espresso'?'espresso':'liquid':null);note()};
const icons={
  Espresso:'<path d="M11 13h23l-2 10q-1 5-8 5h-3q-7 0-8-5z M34 15h4q6 0 3 5t-8 3 M8 30q16 4 32 0"/>',
  Cappuccino:'<path d="M5 9q15 2 32 0l-2 9q-2 9-13 10h-2Q9 27 7 18z M36 12h4q6 0 4 5t-9 5 M6 30q15 4 32 0"/>',
  Mug:'<path d="M9 5h25v19q0 4-4 4H13q-4 0-4-4z M34 9h5q6 0 5 6t-10 5 M10 31h24"/>',
  Tumbler:'<path d="M12 4q11-2 23 0l-3 24q-8 3-17 0z M13 8q11 2 21 0 M18 27h11"/>'};
function btn(label,group,value,selected,extra=''){return '<button class="choice '+(extra?'cup-choice':'')+'" data-group="'+group+'" data-value="'+value+'" aria-pressed="'+(value===selected)+'">'+extra+label+'</button>'}
function field(label,html,detail=''){return '<div class="field"><div class="label">'+label+(detail?'<span>'+detail+'</span>':'')+'</div>'+html+'</div>'}
function select(id,label,values,active){return '<div class="field"><label class="label" for="'+id+'">'+label+'</label><select id="'+id+'">'+values.map(v=>'<option value="'+v+'" '+(v===active?'selected':'')+'>'+v+(id==='size'?' ml':'')+'</option>').join('')+'</select></div>'}
function renderCup(){renderer.update({...cup,hex:colours[cup.colour].slice(1)},volume/cup.size,recipe!=='Espresso'&&ready&&phase!=='decoction'&&volume>(recipe==='Filter kaapi'?decoction:24)+2,['pour','decoction'].includes(phase),page==='brew'?stationLayout[recipe]:null,quality,phase==='pour'&&recipe!=='Espresso');
  $('cupName').textContent=cup.colour+' '+cup.shape;$('stageTag').textContent=cup.material.toUpperCase()+' COLLECTION';$('spec').textContent=cup.type+' · '+cup.size+' ml · '+cup.material+' · '+cup.finish;
  $('cupView').setAttribute('aria-label',cup.colour+' '+cup.material+' '+cup.shape+' '+cup.type+', '+cup.size+' ml. Drag or use arrow keys to rotate.') }
function showStudio(){
  page='studio';resetBrew();stationView();$('studioNav').classList.add('active');$('kicker').textContent='AT THE WORKBENCH';$('title').innerHTML='The Cup <em>Atelier.</em>';$('desc').textContent='Shape the cup you’ll carry from the first pour to the last sip.';$('viewlabel').textContent='CUP PREVIEW';
  $('controls').innerHTML='<div class="panelhead"><h2>Customise your cup</h2><button class="text-btn" id="reset">Reset</button></div>'+
    field('Cup type','<div class="choices">'+Object.keys(vessels).map(t=>btn(t,'type',t,cup.type,'<svg viewBox="0 0 48 35" aria-hidden="true">'+icons[t]+'</svg>')).join('')+'</div>')+
    field('Shape','<div class="choices">'+shapes.map(s=>btn(s,'shape',s,cup.shape)).join('')+'</div>')+
    '<div class="pair">'+select('material','Material',materials,cup.material)+select('size','Capacity',vessels[cup.type],cup.size)+'</div>'+
    field('Finish','<div class="choices">'+['Satin','Gloss'].map(s=>btn(s,'finish',s,cup.finish)).join('')+'</div>')+
    field('Colour','<div class="swatches">'+Object.entries(colours).map(([name,hex])=>'<button class="swatch" style="--c:'+hex+'" aria-label="'+name+'" title="'+name+'" data-group="colour" data-value="'+name+'" aria-pressed="'+(cup.colour===name)+'"></button>').join('')+'</div>',cup.colour)+
    '<div class="commit"><button class="primary" id="continue">Take this cup to the counter</button></div>';
  $('reset').onclick=()=>{Object.assign(cup,first);save('cup',cup);showStudio();$('reset').focus();note()};
  for(const el of $('controls').querySelectorAll('[data-group]'))el.onclick=()=>{const {group,value}=el.dataset;cup[group]=value;if(group==='type'&&!vessels[value].includes(cup.size))cup.size=vessels[value][1];save('cup',cup);showStudio();$('controls').querySelector('[data-group="'+group+'"][data-value="'+value+'"]').focus({preventScroll:true});note(440)};
  for(const key of ['material','size'])$(key).onchange=e=>{cup[key]=key==='size'?Number(e.target.value):e.target.value;save('cup',cup);showStudio();$(key).focus({preventScroll:true});note(395)};
  $('continue').onclick=()=>{resetBrew();showBrew();note(540);window.scrollTo({top:0})};renderCup();
}
function summary(){return cup.colour+' '+cup.shape+' · '+cup.material+' · '+cup.size+' ml'}
const equipment = {'Espresso':'espresso-station', 'Frothed coffee':'frother-station', 'Filter kaapi':'filter-station'};
const settings = {dose:18, grind:'Medium', milk:'Whole milk', blend:'Balanced'};
let preparedPuck=null;
let pausedAt=0,aeration=0, decoction=0, ready=false, taste='', servedAt=0, motor=null;
function recipeTarget(){return recipe==='Espresso'?settings.dose*2:recipes[recipe].target}
function concentrate(){return {Light:25,Balanced:38,Bold:50}[settings.blend]}
function brewRate(){
  if(recipe==='Espresso'){
    const mass=preparedPuck?.mass??settings.dose;
    const unevenFlow=1+Math.abs(preparedPuck?.tilt??0)*.046;
    return {Fine:4.0,Medium:6,Coarse:9.0}[settings.grind]*18/mass*unevenFlow;
  }
  if(recipe==='Filter kaapi'&&phase==='decoction')return 12;
  return recipe==='Frothed coffee'?26:18;
}
function stationView(){
  const atCounter=page==='brew';
  document.querySelector('.stage').classList.toggle('counter',atCounter);
  if(!atCounter){$('stageAction').hidden=true;return}
  const art=phase==='whisk'?'whisk-in-cup':equipment[recipe];
  $('machineArt').src=asset(art);
  $('pitcherArt').hidden=!(recipe!=='Espresso'&&['pour','decoction'].includes(phase));
  $('pitcherArt').src=asset(phase==='decoction'?'decoction-pitcher':'milk-pitcher');
  $('stageAction').hidden=!['whisk','pour','decoction'].includes(phase);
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
function resetBrew(){preparedPuck=null;pausedAt=0;clearInterval(timer);timer=null;setMotor(null);phase='idle';volume=0;aeration=0;decoction=0;ready=false;taste=''}
function brewControls(){
  if(recipe==='Espresso')return '<div class="pair">'+select('dose','Coffee dose',['16 g','18 g','20 g'],settings.dose+' g')+select('grind','Grind', ['Fine','Medium','Coarse'],settings.grind)+'</div>'+
    '<div class="prep-entry"><button type="button" class="manual-action" id="handPrep">'+(preparedPuck?'Prepare another puck':'Prepare the puck by hand')+'</button><span>'+(preparedPuck?preparedPuck.mass.toFixed(1)+' g · '+Math.abs(preparedPuck.tilt)+'° tilt':'Grind · Weigh · Tamp')+'</span></div>';
  if(recipe==='Frothed coffee')return select('milk','Milk',['Whole milk','Oat milk'],settings.milk);
  return select('blend','Decoction strength',['Light','Balanced','Bold'],settings.blend);
}
function instruction(){
  if(recipe==='Espresso')return 'Set the grind and dose. Pull the shot, then stop near '+recipeTarget()+' ml.';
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
function showBrew(){
  page='brew';stationView();
  $('studioNav').classList.remove('active');
  $('kicker').textContent=rooms[room][0].toUpperCase();
  $('title').innerHTML='The Brew <em>Counter.</em>';
  $('desc').textContent='Your cup is ready. Dial in the recipe and make your pour.';
  $('viewlabel').textContent=phase==='done'?'SERVED':recipes[recipe].tool.toUpperCase();
  const busy=['pour','whisk','decoction'].includes(phase),target=recipeTarget();
  const head='<div class="panelhead"><h2>'+(phase==='done'?'Your finished brew':'Make a coffee')+'</h2>'+(busy?'':'<button id="edit" class="text-btn">Back to atelier</button>')+'</div>';
  if(phase==='done'){
    $('controls').innerHTML=head+'<div class="result" role="status"><h3>'+outcome+'</h3><p>'+recipe+' · '+Math.round(volume)+' ml in your '+cup.colour.toLowerCase()+' '+cup.shape.toLowerCase()+' cup.</p><p class="taste">'+taste+'</p></div><p class="panelnote">Saved to your brew journal on this device.</p><button id="again" class="primary">Brew again with this cup</button>';
    $('again').onclick=()=>{resetBrew();showBrew()};
  }else{
    const buttons=Object.keys(recipes).map(name=>'<button class="recipe" data-recipe="'+name+'" aria-pressed="'+(name===recipe)+'" '+(busy?'disabled':'')+'><strong>'+name+'</strong></button>').join('');
    $('controls').innerHTML=head+field('Brew method','<div class="station-choices">'+buttons+'</div>')+
      '<fieldset class="recipe-fields" '+(busy||ready?'disabled':'')+'>'+brewControls()+'</fieldset>'+
      '<p class="recipehint">'+instruction()+(target>cup.size?' This cup holds '+cup.size+' ml, so the serving will stop at the rim.':'')+'</p>'+
      '<div class="readout" id="yield"></div><div class="meter"><i id="level"></i><mark id="targetMark"></mark></div><div class="meter-caption"><span id="meterLabel"></span><span id="meterGoal"></span></div>'+
      '<p class="panelnote">'+summary()+'</p><div class="commit"><button class="primary" id="brew">'+actionLabel()+'</button></div>';
    for(const el of $('controls').querySelectorAll('[data-recipe]'))el.onclick=()=>{resetBrew();recipe=el.dataset.recipe;showBrew();note(390)};
    for(const name of ['dose','grind','milk','blend'])if($(name))$(name).onchange=e=>{
      if(name==='dose'||name==='grind')preparedPuck=null;
      settings[name]=name==='dose'?parseInt(e.target.value,10):e.target.value;showBrew();$(name).focus({preventScroll:true})
    };
    if($('handPrep'))$('handPrep').onclick=()=>openPreparationBench({
      target:settings.dose,grind:settings.grind,onSeat:puck=>{
        preparedPuck=puck;showBrew();note(555);$('brew').focus({preventScroll:true})
      }
    });
    $('brew').onclick=doAction;updateMeter();
  }
  if($('edit'))$('edit').onclick=()=>{resetBrew();showStudio()};
  renderCup();
}
function updateMeter(){
  const whisk=phase==='whisk',target=phase==='decoction'?concentrate():recipeTarget(),pct=whisk?aeration:100*volume/cup.size;
  const display=whisk?Math.round(aeration)+'%':Math.round(volume)+' ml';
  $('yield').textContent=display;$('level').style.width=Math.min(100,pct)+'%';
  $('targetMark').style.left=Math.min(99,whisk?64:100*target/cup.size)+'%';
  $('meterLabel').textContent=whisk?'Foam development':phase==='decoction'?'Decoction in cup':'Volume in cup';
  $('meterGoal').textContent=whisk?'Aim for 55–75%':'Target '+target+' ml';
  $('stageAction').textContent=display+'  ·  '+actionLabel();
}
function doAction(){
  if(phase==='pour'){finish();return}
  if(phase==='whisk'||phase==='decoction'){finishPrep();return}
  if(phase!=='idle')return;
  if(recipe==='Frothed coffee'&&!ready){phase='whisk';volume=Math.min(24,cup.size*.30)}
  else if(recipe==='Filter kaapi'&&!ready)phase='decoction';
  else phase='pour';
  showBrew();setMotor(phase==='whisk'?'whisk':recipe==='Espresso'?'espresso':'liquid');
  startTime=performance.now();startVolume=volume;let previous=-1;
  if(matchMedia('(max-width:660px)').matches)document.querySelector('.stage').scrollIntoView({block:'start',behavior:'instant'});
  timer=setInterval(()=>{
    if(pausedAt)return;
    const elapsed=(performance.now()-startTime)/1000;
    if(phase==='whisk')aeration=Math.min(100,elapsed*(settings.milk==='Oat milk'?10:13));
    else volume=Math.min(cup.size,startVolume+elapsed*brewRate());
    updateMeter();
    const bucket=Math.floor(volume/cup.size*55);
    if(bucket!==previous){renderCup();previous=bucket}
    if(phase==='whisk'&&aeration>=100)finishPrep();
    else if(volume>=cup.size){if(phase==='decoction')decoction=volume;finish()}
  },80);
}
function finishPrep(){
  clearInterval(timer);setMotor(null);if(phase==='decoction')decoction=volume;
  ready=true;phase='idle';showBrew();note(480);
}
function tasting(){
  if(volume<4)return 'Just a few drops reached the cup. Let the next pour run longer before tasting.';
  if(recipe==='Frothed coffee'&&volume<50)return 'The serving is mostly concentrated coffee. Pour more milk to taste how the foam changes the texture.';
  if(recipe==='Espresso'){
    const ratio=volume/(preparedPuck?.mass??settings.dose);
    if(preparedPuck && Math.abs(preparedPuck.tilt)>3)return 'The bed was tilted. Water followed the shallower side, leaving an uneven shot. Level the tamper before your next pull.';
    if(preparedPuck && Math.abs(preparedPuck.mass-settings.dose)>2)return preparedPuck.mass>settings.dose?'The heavier dose slowed the flow at this grind. Skim the basket closer to your target for the next shot.':'The lighter dose let the shot run faster. Pulse the grinder closer to your target for a fuller cup.';
    if(settings.grind==='Coarse')return 'A fast-running shot with a light body. Keep the dose and try a finer grind for more depth.';
    if(settings.grind==='Fine'&&ratio>2.2)return 'A slow extraction and long yield give this shot a dry finish. Try stopping a little earlier.';
    if(ratio<1.65)return 'A concentrated, short pour with a sharp finish. A little more yield would soften it.';
    return ratio>2.3?'A long shot with a softer body. Reduce the yield for a more concentrated cup.':'A rounded shot with a cocoa finish. This dose and yield make a good starting recipe.';
  }
  if(recipe==='Frothed coffee')return aeration<55?'The milk pours thinly and leaves a light cap. Whisk a little longer for a softer texture.':aeration>75?'A thick cap sits above the coffee. Stop the frother earlier for finer foam.':'Fine foam and a soft milk texture carry through the sip.';
  const fraction=decoction/Math.max(1,volume);
  return fraction>.47?'A bold, decoction-forward cup. More milk would mellow the finish.':fraction<.23?'Mild and milky. A larger measure of decoction would bring the coffee forward.':'The decoction comes through the milk with an even, rounded finish.';
}
function finish(){
  if(!['pour','decoction'].includes(phase))return;
  clearInterval(timer);setMotor(null);phase='done';const target=recipeTarget();
  outcome=volume>=cup.size?'Filled to the rim':Math.abs(volume-target)<=target*.10?'Right on recipe':volume<target?'A shorter serving':'A longer pour';
  taste=tasting();servedAt=Date.now();
  journal.unshift({recipe,volume:Math.round(volume),outcome,taste,puck:preparedPuck?{...preparedPuck}:null,settings:{...settings},aeration:Math.round(aeration),decoction:Math.round(decoction),...cup,room,date:servedAt});
  journal=journal.slice(0,50);save('journal',journal);updateCount();note(720,.24);showBrew();
}
function updateCount(){$('count').textContent=journal.length?'('+journal.length+')':''}
function applyRoom(){const [name,file]=rooms[room];$('roomLabel').textContent=name;$('roomCard').querySelector('img').src=asset(file);document.querySelector('.room-bg').style.backgroundImage='url("'+asset(file)+'")';if(page==='brew')$('kicker').textContent=name.toUpperCase();save('room',room)}
function pauseClock(){
  if(timer&&!pausedAt&&['pour','whisk','decoction'].includes(phase)){pausedAt=performance.now();setMotor(null)}
}
function resumeClock(){
  if(!pausedAt||document.hidden||$('modal').open)return;
  startTime+=performance.now()-pausedAt;pausedAt=0;
  setMotor(phase==='whisk'?'whisk':recipe==='Espresso'?'espresso':'liquid');
}
document.addEventListener('visibilitychange',()=>document.hidden?pauseClock():resumeClock());
$('modal').addEventListener('close',resumeClock);
function openModal(title,kicker,html){pauseClock();$('modalTitle').textContent=title;$('modalKicker').textContent=kicker;$('modalBody').innerHTML=html;$('modal').showModal()}
function showRoom(){openModal('Choose your corner','THE ROOM','<div class="room-list">'+rooms.map(([name,file,detail],i)=>'<button class="room-option" data-room="'+i+'" aria-pressed="'+(i===room)+'"><img src="'+asset(file)+'" alt="'+detail+'"><strong>'+name+'</strong><span>'+detail+'</span></button>').join('')+'</div>');
  for(const el of $('modalBody').querySelectorAll('[data-room]'))el.onclick=()=>{room=Number(el.dataset.room);applyRoom();note();$('modal').close()}}
$('roomNav').onclick=$('roomCard').onclick=showRoom;
$('journalNav').onclick=()=>{openModal('Brew journal','YOUR COFFEE CORNER','');const root=$('modalBody');
 if(!journal.length){root.innerHTML='<p class="empty">Your first cup belongs here. Finish a brew to record its recipe, vessel and yield.</p>';return}
 for(const entry of journal){const row=document.createElement('div');row.className='journal-item';const l=document.createElement('div'),name=document.createElement('strong'),spec=document.createElement('small'),v=document.createElement('b');name.textContent=entry.recipe;spec.textContent=entry.colour+' '+entry.shape+' · '+entry.material+' · '+entry.size+' ml';v.textContent=entry.volume+' ml';l.append(name,spec);if(entry.puck&&Number.isFinite(entry.puck.mass)&&Number.isFinite(entry.puck.tilt)){const puckLine=document.createElement('small');puckLine.textContent=entry.puck.mass.toFixed(1)+' g in the basket · '+Math.abs(entry.puck.tilt)+'° tamp angle';l.append(puckLine)}if(entry.taste){const notes=document.createElement('small');notes.textContent=entry.taste;l.append(notes)}row.append(l,v);root.append(row)}};
$('studioNav').onclick=()=>{showStudio();window.scrollTo({top:0})};$('close').onclick=()=>$('modal').close();
$('modal').addEventListener('click',e=>{if(e.target===$('modal')){const b=$('modal').getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)$('modal').close()}});
$('rotate').onclick=()=>renderer.rotate();
function expand(){const el=document.querySelector('.stage');const on=el.classList.toggle('enlarged');$('expand').setAttribute('aria-label',on?'Close expanded preview':'Expand cup preview');$('expand').textContent=on?'×':'⛶';document.body.style.overflow=on?'hidden':''}
$('expand').onclick=expand;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.stage.enlarged'))expand()});
$('stageAction').onclick=doAction;
function applyFocus(){stage.style.setProperty('--room-blur',focus==='Sharp'?'0px':focus==='Soft'?'2px':'5px')}
$('graphics').onclick=()=>{
  openModal('Display settings','THE WORKBENCH','<div class="setting-list">'+select('quality','Render quality',['Low','Balanced','High'],quality)+select('focus','Background focus',['Sharp','Soft','Shallow'],focus)+'</div>');
  $('quality').onchange=e=>{quality=e.target.value;save('quality',quality);renderCup()};
  $('focus').onchange=e=>{focus=e.target.value;save('focus',focus);applyFocus()};
};
applyFocus();applyRoom();soundLabel();updateCount();showStudio();
