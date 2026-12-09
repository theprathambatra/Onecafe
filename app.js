const $=id=>document.getElementById(id);
const rooms=[['The living room','living-room','Olive cabinetry · Gallery wall'],['The walnut bar','walnut-bar','Walnut · Stainless steel'],['The open shelves','open-shelves','Oak shelving · Warm light']];
const colours={Olive:'#75805c',Chalk:'#e4dece',Terracotta:'#b16950',Ink:'#373a38',Ochre:'#c8984e',Fjord:'#7b99a5'};
const vessels={Espresso:[60,80,100],Cappuccino:[150,180,220,250],Mug:[240,320,380],Tumbler:[200,300,400]};
const shapes=['Tulip','Round','Straight'], materials=['Stoneware','Porcelain','Enamel'];
const first={type:'Cappuccino',shape:'Tulip',material:'Stoneware',size:220,colour:'Olive'};
const recipes={
  Espresso:{tool:'Espresso machine',target:36,unit:'ml',rate:6,action:'Pull the shot',stop:'Stop extraction',instruction:'Stop the shot at 36 ml. Watch the yield as the cup fills.'},
  'Frothed coffee':{tool:'Handheld frother',target:180,unit:'ml',rate:28,action:'Froth the milk',stop:'Stop pouring',instruction:'Whisk the milk, then add it to the coffee. Aim for 180 ml.'},
  'Filter kaapi':{tool:'South Indian filter',target:120,unit:'ml',rate:18,action:'Pour the decoction',stop:'Finish the pour',instruction:'Start with the decoction, then pour hot milk to reach 120 ml.'}
};
function read(key,fallback){try{return JSON.parse(localStorage.getItem('stillroom.'+key))??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem('stillroom.'+key,JSON.stringify(value))}catch{}}
const saved=read('cup',{}),cup={...first};
if(saved && Object.hasOwn(vessels,saved.type)&&shapes.includes(saved.shape)&&materials.includes(saved.material)&&Object.hasOwn(colours,saved.colour)&&vessels[saved.type].includes(saved.size))Object.assign(cup,saved);
let room=Number(read('room',0));if(!Number.isInteger(room)||!rooms[room])room=0;
let journal=read('journal',[]);if(!Array.isArray(journal))journal=[];
journal=journal.filter(x=>x&&Object.hasOwn(recipes,x.recipe)&&Object.hasOwn(colours,x.colour)&&shapes.includes(x.shape)&&Number.isFinite(x.volume)).slice(0,50);
let page='studio',recipe='Espresso',phase='idle',volume=0,startTime=0,startVolume=0,timer=null,outcome='',sound=false,ac;
const renderer=makeCupRenderer($('cupView'));
const soundPath='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/>';
function soundLabel(){$('sound').innerHTML=soundPath+(sound?'<path d="M15 8q5 4 0 8m3-11q8 7 0 14"/>':'<path d="m16 9 6 6m0-6-6 6"/>')+'</svg> Sound '+(sound?'on':'off');$('sound').setAttribute('aria-pressed',sound)}
function note(f=630,d=.12){if(!sound||!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.026,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+d)}
$('sound').onclick=async()=>{sound=!sound;if(sound){try{ac??=new (window.AudioContext||window.webkitAudioContext)();await ac.resume()}catch{sound=false}}soundLabel();note()};
const icons={
  Espresso:'<path d="M11 13h23l-2 10q-1 5-8 5h-3q-7 0-8-5z M34 15h4q6 0 3 5t-8 3 M8 30q16 4 32 0"/>',
  Cappuccino:'<path d="M5 9q15 2 32 0l-2 9q-2 9-13 10h-2Q9 27 7 18z M36 12h4q6 0 4 5t-9 5 M6 30q15 4 32 0"/>',
  Mug:'<path d="M9 5h25v19q0 4-4 4H13q-4 0-4-4z M34 9h5q6 0 5 6t-10 5 M10 31h24"/>',
  Tumbler:'<path d="M12 4q11-2 23 0l-3 24q-8 3-17 0z M13 8q11 2 21 0 M18 27h11"/>'};
function btn(label,group,value,selected,extra=''){return '<button class="choice '+(extra?'cup-choice':'')+'" data-group="'+group+'" data-value="'+value+'" aria-pressed="'+(value===selected)+'">'+extra+label+'</button>'}
function field(label,html,detail=''){return '<div class="field"><div class="label">'+label+(detail?'<span>'+detail+'</span>':'')+'</div>'+html+'</div>'}
function select(id,label,values,active){return '<div class="field"><label class="label" for="'+id+'">'+label+'</label><select id="'+id+'">'+values.map(v=>'<option value="'+v+'" '+(v===active?'selected':'')+'>'+v+(id==='size'?' ml':'')+'</option>').join('')+'</select></div>'}
function renderCup(){renderer.update({...cup,hex:colours[cup.colour].slice(1)},volume/cup.size,recipe!=='Espresso'&&volume>40,phase==='pour');
  $('cupName').textContent=cup.colour+' '+cup.shape;$('stageTag').textContent=cup.material.toUpperCase()+' COLLECTION';$('spec').textContent=cup.type+' · '+cup.size+' ml · '+cup.material;
  $('cupView').setAttribute('aria-label',cup.colour+' '+cup.material+' '+cup.shape+' '+cup.type+', '+cup.size+' ml. Drag or use arrow keys to rotate.') }
function showStudio(){
  page='studio';phase='idle';volume=0;clearInterval(timer);$('studioNav').classList.add('active');$('kicker').textContent='AT THE WORKBENCH';$('title').innerHTML='The Cup <em>Atelier.</em>';$('desc').textContent='Shape the cup you’ll carry from the first pour to the last sip.';$('viewlabel').textContent='CUP PREVIEW';
  $('controls').innerHTML='<div class="panelhead"><h2>Customise your cup</h2><button class="text-btn" id="reset">Reset</button></div>'+
    field('Cup type','<div class="choices">'+Object.keys(vessels).map(t=>btn(t,'type',t,cup.type,'<svg viewBox="0 0 48 35" aria-hidden="true">'+icons[t]+'</svg>')).join('')+'</div>')+
    field('Shape','<div class="choices">'+shapes.map(s=>btn(s,'shape',s,cup.shape)).join('')+'</div>')+
    '<div class="pair">'+select('material','Material',materials,cup.material)+select('size','Capacity',vessels[cup.type],cup.size)+'</div>'+
    field('Colour','<div class="swatches">'+Object.entries(colours).map(([name,hex])=>'<button class="swatch" style="--c:'+hex+'" aria-label="'+name+'" title="'+name+'" data-group="colour" data-value="'+name+'" aria-pressed="'+(cup.colour===name)+'"></button>').join('')+'</div>',cup.colour)+
    '<div class="commit"><button class="primary" id="continue">Take this cup to the counter</button></div>';
  $('reset').onclick=()=>{Object.assign(cup,first);save('cup',cup);showStudio();$('reset').focus();note()};
  for(const el of $('controls').querySelectorAll('[data-group]'))el.onclick=()=>{const {group,value}=el.dataset;cup[group]=value;if(group==='type'&&!vessels[value].includes(cup.size))cup.size=vessels[value][1];save('cup',cup);showStudio();$('controls').querySelector('[data-group="'+group+'"][data-value="'+value+'"]').focus({preventScroll:true});note(440)};
  for(const key of ['material','size'])$(key).onchange=e=>{cup[key]=key==='size'?Number(e.target.value):e.target.value;save('cup',cup);showStudio();$(key).focus({preventScroll:true});note(395)};
  $('continue').onclick=()=>{volume=0;phase='idle';showBrew();note(540);window.scrollTo({top:0})};renderCup();
}
function summary(){return cup.colour+' '+cup.shape+' · '+cup.material+' · '+cup.size+' ml'}
function showBrew(){page='brew';$('studioNav').classList.remove('active');$('kicker').textContent=rooms[room][0].toUpperCase();$('title').innerHTML='The Brew <em>Counter.</em>';$('desc').textContent='Your cup is ready. Pick a method and decide when to stop the pour.';$('viewlabel').textContent=phase==='done'?'SERVED':'BREW COUNTER';
  const r=recipes[recipe],busy=phase==='pour'||phase==='prep';
  $('controls').innerHTML='<div class="panelhead"><h2>'+(phase==='done'?'Your finished brew':'Make a coffee')+'</h2>'+(busy?'':'<button id="edit" class="text-btn">Back to atelier</button>')+'</div>'+
   (phase==='done'?'<div class="result" role="status"><h3>'+outcome+'</h3><p>'+recipe+' · '+Math.round(volume)+' ml in your '+cup.colour.toLowerCase()+' '+cup.shape.toLowerCase()+' cup.</p></div><p class="panelnote">Saved to your brew journal on this device.</p><button id="again" class="primary">Brew again with this cup</button>':
    field('Brew method','<div class="brew-options">'+Object.entries(recipes).map(([name,data])=>'<button class="recipe" data-recipe="'+name+'" aria-pressed="'+(name===recipe)+'" '+(busy?'disabled':'')+'><span><strong>'+name+'</strong><small>'+data.tool+'</small></span><em>'+data.target+' ml</em></button>').join('')+'</div>')+
    '<p class="panelnote">'+r.instruction+(r.target>cup.size?' Your cup holds '+cup.size+' ml. Try a shorter serving.':'')+'</p><div class="readout" id="yield">'+Math.round(volume)+' ml</div><div class="meter"><i id="level"></i></div><p class="panelnote">'+summary()+'</p><div class="commit"><button class="primary" id="brew" '+(phase==='prep'?'disabled':'')+'>'+(phase==='prep'?'Preparing…':phase==='pour'?r.stop:r.action)+'</button></div>');
  if($('edit'))$('edit').onclick=showStudio;
  for(const el of $('controls').querySelectorAll('[data-recipe]'))el.onclick=()=>{recipe=el.dataset.recipe;showBrew();note(380)};
  if($('again'))$('again').onclick=()=>{phase='idle';volume=0;showBrew()};
  if($('brew'))$('brew').onclick=()=>phase==='pour'?finish():begin();renderCup();
}
function begin(){if(phase!=='idle')return;volume=0;phase='prep';showBrew();note(250,.22);
  timer=setTimeout(()=>{phase='pour';showBrew();startTime=performance.now();startVolume=0;
    let lastFrame=-1;timer=setInterval(()=>{volume=Math.min(cup.size,(performance.now()-startTime)/1000*recipes[recipe].rate);
      $('yield').textContent=Math.round(volume)+' ml';$('level').style.width=(volume/cup.size*100)+'%';
      const bucket=Math.floor(volume/cup.size*28);if(bucket!==lastFrame){renderCup();lastFrame=bucket}
      if(volume>=cup.size)finish()},95)},recipe==='Espresso'?400:950)}
function finish(){if(phase!=='pour')return;clearInterval(timer);phase='done';const target=recipes[recipe].target;
  outcome=volume>=cup.size?'Filled to the rim':Math.abs(volume-target)<=target*.10?'Right on recipe':volume<target?'A shorter serving':'A longer pour';
  journal.unshift({recipe,volume:Math.round(volume),outcome,...cup,room,date:Date.now()});journal=journal.slice(0,50);save('journal',journal);updateCount();note(720,.24);showBrew()}
function updateCount(){$('count').textContent=journal.length?'('+journal.length+')':''}
function applyRoom(){const [name,file]=rooms[room];$('roomLabel').textContent=name;$('roomCard').querySelector('img').src='assets/'+file+'.webp';document.querySelector('.room-bg').style.backgroundImage='url("assets/'+file+'.webp")';if(page==='brew')$('kicker').textContent=name.toUpperCase();save('room',room)}
function openModal(title,kicker,html){$('modalTitle').textContent=title;$('modalKicker').textContent=kicker;$('modalBody').innerHTML=html;$('modal').showModal()}
function showRoom(){openModal('Choose your corner','THE ROOM','<div class="room-list">'+rooms.map(([name,file,detail],i)=>'<button class="room-option" data-room="'+i+'" aria-pressed="'+(i===room)+'"><img src="assets/'+file+'.webp" alt="'+detail+'"><strong>'+name+'</strong><span>'+detail+'</span></button>').join('')+'</div>');
  for(const el of $('modalBody').querySelectorAll('[data-room]'))el.onclick=()=>{room=Number(el.dataset.room);applyRoom();note();$('modal').close()}}
$('roomNav').onclick=$('roomCard').onclick=showRoom;
$('journalNav').onclick=()=>{openModal('Brew journal','YOUR COFFEE CORNER','');const root=$('modalBody');
 if(!journal.length){root.innerHTML='<p class="empty">Your first cup belongs here. Finish a brew to record its recipe, vessel and yield.</p>';return}
 for(const entry of journal){const row=document.createElement('div');row.className='journal-item';const l=document.createElement('div'),name=document.createElement('strong'),spec=document.createElement('small'),v=document.createElement('b');name.textContent=entry.recipe;spec.textContent=entry.colour+' '+entry.shape+' · '+entry.material+' · '+entry.size+' ml';v.textContent=entry.volume+' ml';l.append(name,spec);row.append(l,v);root.append(row)}};
$('studioNav').onclick=()=>{showStudio();window.scrollTo({top:0})};$('close').onclick=()=>$('modal').close();
$('modal').addEventListener('click',e=>{if(e.target===$('modal')){const b=$('modal').getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)$('modal').close()}});
$('rotate').onclick=()=>renderer.rotate();
function expand(){const el=document.querySelector('.stage');const on=el.classList.toggle('enlarged');$('expand').setAttribute('aria-label',on?'Close expanded preview':'Expand cup preview');$('expand').textContent=on?'×':'⛶';document.body.style.overflow=on?'hidden':''}
$('expand').onclick=expand;document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.stage.enlarged'))expand()});
applyRoom();soundLabel();updateCount();showStudio();
