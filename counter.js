// One worktop, its joinery and the tools that are actually on it.
const counterTools={
  espresso:{label:'Espresso machine',recipe:'Espresso',pin:[.54,.495]},
  frother:{label:'Handheld frother',recipe:'Frothed coffee',pin:[.359,.534]},
  filter:{label:'South Indian filter',recipe:'Filter kaapi',pin:[.702,.566]}
};
const worktops={walnut:'Oiled walnut',basalt:'Honed basalt',travertine:'Travertine'};
const fronts={fluted:'Olive fluted oak',panelled:'Flat walnut panels'};
const cabinetColours={natural:'Original finish',oxide:'Oxide red',ink:'Ink blue'};
const coffees={house:['House blend','Cocoa and toasted almond'],light:['Light roast','Citrus and stone fruit'],dark:['Dark roast','Molasses and dark chocolate']};
let counterView, counter,drawerTab='worktop',pan=.5,dragStart=null;
function readCounter(){
  const saved=read('counter',{})||{};
  const valid=(dict,val,fallback)=>Object.hasOwn(dict,val)?val:fallback;
  const tools=Object.keys(counterTools).filter(k=>Array.isArray(saved.tools)&&saved.tools.includes(k));
  const stock={};
  for(const key of Object.keys(coffees)){
    const amount=saved.stock?.[key];stock[key]=Number.isFinite(amount)?Math.max(0,Math.min(250,amount)):250;
  }
  return {stock,frontColour:valid(cabinetColours,saved.frontColour,'natural'),worktop:valid(worktops,saved.worktop,'walnut'),front:valid(fronts,saved.front,'fluted'),coffee:valid(coffees,saved.coffee,'house'),tools:tools.length?tools:['espresso','frother']};
}
function equipped(name){return counter.tools.some(k=>counterTools[k].recipe===name)}
function doseBeans(){
  const key=counter.coffee,grams=recipe==='Espresso'?(preparedPuck?.mass??settings.dose):recipe==='Filter kaapi'?16:12;
  if(counter.stock[key]<grams){
    openModal('Open a fresh bag',coffees[key][0],'<p>The bag has '+Math.floor(counter.stock[key])+' g left. This brew needs '+grams.toFixed(1)+' g.</p><button class="dark-button" id="freshBag">Open 250 g and brew</button>');
    $('freshBag').onclick=()=>{counter.stock[key]=250;save('counter',counter);$('modal').close();doAction()};return false;
  }
  counter.stock[key]=Math.round((counter.stock[key]-grams)*10)/10;save('counter',counter);return true;
}
function cameraPosition(){
  const f=$('roomFrame'),mobile=f.clientWidth<661;
  const width=Math.max(f.clientWidth*(mobile?1:1.10),f.clientHeight*1.6);
  const height=width/1.6;
  return {width,height,x:(f.clientWidth-width)*pan,y:(f.clientHeight-height)*.49};
}
function paintCamera(){
  if(page!=='room')return;
  const {width,height,x,y}=cameraPosition();
  $('counterSet').style.setProperty('--lean',((pan-.5)*width*.006)+'px');
  if(counterView)counterView.draw();
  Object.assign($('counterSet').style,{width:width+'px',height:height+'px',left:x+'px',top:y+'px'});
}
function panCounter(amount){pan=Math.max(0,Math.min(1,pan+amount));paintCamera()}
function wireCounter(){
  const frame=$('roomFrame');
  frame.onpointerdown=e=>{
    if(page!=='room'||e.target.closest('button'))return;
    dragStart=[e.clientX,pan];frame.setPointerCapture(e.pointerId);
  };
  frame.onpointermove=e=>{
    if(!dragStart)return;
    const range=Math.max(90,cameraPosition().width-frame.clientWidth);
    pan=Math.max(0,Math.min(1,dragStart[1]-(e.clientX-dragStart[0])/range));paintCamera();
  };
  frame.onpointerup=frame.onpointercancel=()=>{dragStart=null};
  $('panLeft').onclick=()=>panCounter(-.32);$('panRight').onclick=()=>panCounter(.32);
  $('counterDone').onclick=closeCounter;
}
function cornerButton(id,label,point,handler){
  const b=document.createElement('button');b.id=id;b.className='corner-pin';b.style.left=point[0]*100+'%';b.style.top=point[1]*100+'%';
  b.innerHTML='<span>'+label+'</span>';b.onclick=handler;return b;
}
function paintCounter(){
  if(!counter){counter=readCounter();wireCounter()}
  if(!equipped(recipe))recipe=counterTools[counter.tools[0]].recipe;
  const bench='url("'+asset('bench-'+counter.worktop)+'")';
  document.documentElement.style.setProperty('--bench-photo',bench);
  document.documentElement.style.setProperty('--tasting-photo','url("'+asset('tasting-'+counter.worktop)+'")');
  document.documentElement.style.setProperty('--grouphead-photo','url("'+asset('grouphead-'+counter.worktop)+'")');
  if(page!=='room')return;
  $('roomTitle').textContent='Coffee counter';
  $('counterCaption').textContent=coffees[counter.coffee][0]+' · '+Math.floor(counter.stock[counter.coffee])+' g';
  const root=$('counterSet');root.replaceChildren();
  function layer(id,extra=''){
    const img=document.createElement('img');img.alt='';img.draggable=false;img.className='counter-layer '+extra;img.src=asset(id);root.append(img);return img;
  }
  const base=layer('corner-'+counter.worktop);
  if(quality!=='Low'){
    if(counterView===undefined)counterView=createCounterView();
    counterView?.attach(root,base);
  }
  layer('corner-details');
  if(counter.frontColour!=='natural')layer('front-'+counter.front+'-'+counter.frontColour);
  else if(counter.front==='panelled')layer('front-panelled');
  layer('placed-beans','beans-'+counter.coffee);
  counter.tools.forEach(key=>layer('placed-'+key));
  root.append(cornerButton('shelfPin','Cup shelf',[.439,.196],showShelf));
  for(const key of counter.tools){const tool=counterTools[key];root.append(cornerButton('pin-'+key,tool.label,tool.pin,()=>{recipe=tool.recipe;startAtCounter()}))}
  root.append(cornerButton('coffeePin',coffees[counter.coffee][0],[.307,.547],()=>openCounter('coffee')));
  $('enterShelf').textContent=counterCup?'Start a brew':'Choose a cup';$('enterShelf').onclick=startAtCounter;
  $('changeCup').hidden=!counterCup;$('changeCup').onclick=showShelf;
  paintCamera();
}
function closeCounter(){
  $('counterDrawer').hidden=true;document.body.classList.remove('dressing');
  $('roomNav').setAttribute('aria-expanded','false');
}
// Travel from the equipment tray into the calibrated working position.
function enablePlacement(button,key){
  let start,ghost,mark,accept=false,previousPan;
  function clear(restore){
    ghost?.remove();mark?.remove();ghost=mark=null;start=null;accept=false;
    if(restore&&previousPan!==undefined){pan=previousPan;paintCamera()}
    previousPan=undefined;
  }
  button.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return;
    start=[e.clientX,e.clientY];button.setPointerCapture(e.pointerId);
  };
  button.onpointermove=e=>{
    if(!start)return;
    if(!ghost){
      if(Math.hypot(e.clientX-start[0],e.clientY-start[1])<8)return;
      const frame=$('roomFrame'),view=cameraPosition(),point=counterTools[key].pin;
      previousPan=pan;
      if(view.width>frame.clientWidth+1){
        pan=Math.max(0,Math.min(1,(view.width*point[0]-frame.clientWidth*.5)/(view.width-frame.clientWidth)));
        paintCamera();
      }
      ghost=document.createElement('img');ghost.alt='';ghost.src=asset('placed-'+key);ghost.className='counter-layer placement-ghost';
      mark=document.createElement('span');mark.className='placement-mark';mark.style.left=point[0]*100+'%';mark.style.top=(point[1]+.09)*100+'%';
      $('counterSet').append(ghost,mark);
    }
    const rect=$('counterSet').getBoundingClientRect(),drawer=$('counterDrawer').getBoundingClientRect(),point=counterTools[key].pin;
    const distance=Math.hypot(e.clientX-(rect.left+rect.width*point[0]),e.clientY-(rect.top+rect.height*(point[1]+.04)));
    accept=e.clientY<drawer.top&&distance<Math.max(105,Math.min(190,rect.height*.24));
    ghost.classList.toggle('on-mark',accept);mark.textContent=accept?'Release to place':'Place here';
  };
  button.onpointerup=e=>{
    if(!ghost){clear(false);return}
    const place=accept;clear(!place);
    // A drag also dispatches a click. Only a tap should run the chip toggle.
    button.addEventListener('click',ev=>{ev.stopImmediatePropagation();ev.preventDefault()},{capture:true,once:true});
    if(place){counter.tools.push(key);save('counter',counter);paintCounter()}
    openCounter('tools');
    $('counterChoices').querySelector('[data-tool="'+key+'"]')?.focus({preventScroll:true});
  };
  button.onpointercancel=()=>clear(true);
}
function openCounter(tab='worktop'){
  if(page!=='room')return;
  drawerTab=tab;$('counterDrawer').hidden=false;document.body.classList.add('dressing');$('roomNav').setAttribute('aria-expanded','true');
  const tabs={worktop:'Worktop',front:'Cabinetry',tools:'Equipment',coffee:'Fresh coffee'};
  $('counterTabs').innerHTML=Object.entries(tabs).map(([k,v])=>'<button data-tab="'+k+'" aria-pressed="'+(k===tab)+'">'+v+'</button>').join('');
  const choices=tab==='worktop'?worktops:tab==='front'?fronts:tab==='tools'?Object.fromEntries(Object.entries(counterTools).map(([k,v])=>[k,v.label])):Object.fromEntries(Object.entries(coffees).map(([k,v])=>[k,v[0]]));
  const options=$('counterChoices');options.replaceChildren();
  for(const [key,label] of Object.entries(choices)){
    const b=document.createElement('button'),selected=tab==='tools'?counter.tools.includes(key):counter[tab]===key;
    b.className='counter-sample';b.setAttribute('aria-pressed',selected);
    if(tab==='tools'){b.dataset.tool=key;if(!selected)enablePlacement(b,key)}
    b.disabled=tab==='tools'&&selected&&counter.tools.length===1;
    const note=tab==='tools'?(selected?'On counter':'Tap or drag to place'):tab==='coffee'?coffees[key][1]+' · '+Math.floor(counter.stock[key])+' g':'';
    b.innerHTML='<strong>'+label+'</strong>'+(note?'<small>'+note+'</small>':'');
    if(tab!=='coffee'){
      const sample=document.createElement('i');sample.className='material-sample';
      sample.style.backgroundImage='url("'+asset('sample-'+key)+'")';
      b.prepend(sample);
    }
    b.onclick=()=>{
      if(tab==='tools')counter.tools=selected?counter.tools.filter(k=>k!==key):[...counter.tools,key];
      else counter[tab]=key;
      save('counter',counter);paintCounter();openCounter(tab);
      [...options.children].find(el=>el.textContent.startsWith(label))?.focus({preventScroll:true});
    };options.append(b)
  }
  if(tab==='front'){
    const palette=document.createElement('div');
    palette.className='cabinet-finishes';palette.setAttribute('role','group');palette.setAttribute('aria-label','Cabinet finish');
    for(const [key,name] of Object.entries(cabinetColours)){
      const swatch=document.createElement('button');
      swatch.className='cabinet-colour';swatch.dataset.finish=key;
      swatch.textContent=name;swatch.setAttribute('aria-pressed',key===counter.frontColour);
      swatch.onclick=()=>{
        counter.frontColour=key;save('counter',counter);paintCounter();openCounter('front');
        options.querySelector('[data-finish="'+key+'"]').focus({preventScroll:true});
      };
      palette.append(swatch);
    }
    options.append(palette);
  }
  if(tab==='coffee'&&counter.stock[counter.coffee]<250){
    const fresh=document.createElement('button');fresh.className='counter-refill';fresh.textContent='Open a fresh 250 g bag';
    fresh.onclick=()=>{counter.stock[counter.coffee]=250;save('counter',counter);paintCounter();openCounter('coffee')};options.append(fresh);
  }
  for(const b of $('counterTabs').children)b.onclick=()=>{openCounter(b.dataset.tab);$('counterTabs').querySelector('[data-tab="'+drawerTab+'"]').focus({preventScroll:true})};
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('dressing')){closeCounter();$('roomNav').focus()}});
