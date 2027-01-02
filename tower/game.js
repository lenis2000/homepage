'use strict';
const $=s=>document.querySelector(s);
const dialog=$('dialog'), go=$('#go'), tip=$('#tip');
const perks=['Faster shots','Longer range','Starting coins'];
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let stage=0, wave=1, lives, coins, stars, buffs, pads, paths, entryCount, gateCount;
let chosen=0, speed=1, running=false, locked=false, inspecting=null;
let enemies=[], shots=[], effects=[], queue=[], delay=0, popped=0, lastEnd=0;
const key='factor-fort-end';
const saveKey='factor-fort-wave-v1';
let mapStart,retryUsed=false;
function checkpoint() {
  const placed=pads.map(({type,rank,spent})=>({type,rank,spent}));
  try {
    localStorage.setItem(saveKey,JSON.stringify({stage,wave,lives,coins,stars,buffs,popped,mapStart,retryUsed,towers:placed,layout:routes[stage]}));
  } catch {}
}
function restore() {
  try {
    const save=JSON.parse(localStorage.getItem(saveKey));
    if(!save || !routes[save.stage])return;
    begin(save.stage);
    ({wave,lives,coins,stars,buffs,popped}=save);
    retryUsed=save.retryUsed??false;
    // Older checkpoints only recorded the current fort upgrades.
    mapStart=save.mapStart??{stars,buffs:buffs.slice(),popped};
    if(save.layout!==routes[stage] && paths.length>1) {
      // Old pads no longer line up. Credit the old defense, less the original free Dart.
      const invested=save.towers.reduce((sum,t)=>sum+(t.type>=0?t.spent:0),0);
      coins+=Math.max(0,invested-towers[0].price);
      checkpoint();
      modal('New roads','<p>We kept your wave and refunded your tower purchases. Each castle starts with a Dart.</p>',[['Rebuild']]);
    } else {
      pads.forEach((t,i)=>Object.assign(t,save.towers[i]));
    }
    sync();
  } catch {begin(0)}
}
function modal(title,html,buttons) {
  $('#heading').textContent=title;
  $('#body').innerHTML=html;
  $('#actions').replaceChildren();
  for(const [text,action,disabled] of buttons) {
    const b=document.createElement('button');
    b.textContent=text;
    b.disabled=!!disabled;
    b.onclick=()=>{ closePanel(); if(action) action(); };
    $('#actions').append(b);
  }
  $('#actions').lastChild.className='primary';
  if(!dialog.open) dialog.showModal();
  dialog.scrollTop=0;
}
function closePanel() {
  inspecting=null;
  dialog.close();
  paint();
}
dialog.oncancel=e=>{e.preventDefault(); closePanel()};
function levels() {
  if(locked)return;
  modal('New game','<p>Choose a starting map. Your first defeat restarts that map. Victory or a second defeat starts a 15-minute break.</p><div id="levels"></div>',[['Back']]);
  routes.forEach((_,i)=>{
    const b=document.createElement('button');
    b.innerHTML=(i+1)+'<small>'+levelName(i)+'</small><small>'+campaign[i].length+' waves</small>';
    const unlock=i>0&&towers.find(t=>t.map===i+1);
    if(unlock)b.innerHTML+='<small style="color:'+unlock.color+'">+ '+unlock.name+'</small>';
    b.setAttribute('aria-pressed',i===stage);
    b.onclick=()=>{
      const start=()=>{
        if(locked)return;
        begin(i);
        checkpoint();
      };
      closePanel();
      if(running||popped||wave>1){
        modal('Replace this run?','<p>Start on map '+(i+1)+' · '+levelName(i)+'? This replaces your current game and its saved progress.</p>',
          [['Keep playing'],['New game',start]]);
      }else start();
    };
    $('#levels').append(b);
  });
}
$('#level').onclick=levels;
$('#help').onclick=()=>modal('Defend the fort',`
  <p>Get each monster to zero before it reaches the gate. An escape costs one heart, or two for a crowned boss.</p>
  <p>From map 5, monsters enter at the yellow arrows, meet on the middle road and split toward different castles. All castles share your hearts.</p>
  <p>Bats rush in packs. During Prime patrol, use Darts to turn odd primes into even numbers for Frost.</p>
  <p>Pick a tower and tap a +. Hold to see its reach and slide off to cancel. Tap a tower to upgrade or sell it. Before a wave you get a full refund.</p>
  <p>Dart hits any monster. Specialists wait until their rule applies. Open the guide to see each one.</p>
  <p>Start on any map. Spend coins on this map and stars on upgrades for the whole run. Your first defeat restarts the map from wave 1 with its original resources. Winning map 30 or losing again starts a 15-minute break.</p>
  <p>Map retry · ${retryUsed?'Used':'Available'}</p>
  <small>1–9, 0 select towers · G opens the guide · Space starts or pauses · Tab and Enter operate buttons</small>`,
  (running||popped)&&!locked?[['End run',()=>modal('End this run?','<p>This starts the 15-minute break.</p>',[['Back'],['End run',()=>finish(false)]])],['Got it']]:[['Got it']]);
function rule(i) {
  const t=towers[i];
  return `<div class="rule">
    <canvas width="112" height="112" data-icon="${i}"></canvas>
    <div><b style="color:${t.color}">${t.name} · Map ${t.map}</b>
    <p>${t.rule}</p><strong>${t.example}</strong></div></div>`;
}
function drawIcons() {
  for(const canvas of dialog.querySelectorAll('[data-icon]')){
    canvas.getContext('2d').drawImage($('nav').children[canvas.dataset.icon].firstChild,0,0);
  }
}
$('#guide').onclick=()=>{
  modal('Tower guide','<p>Only Dart hits every number. Other towers wait for a match.</p>'+
    '<div id="rules" tabindex="0">'+towers.map((_,i)=>rule(i)).join('')+'</div>',[['Back to map']]);
  $('#actions button').focus({preventScroll:true});
  drawIcons();
  $('#rules').scrollTop=$('#rules').children[chosen].offsetTop-$('#rules').firstChild.offsetTop;
};
const rewardGuide='Hearts left at map clear · 1–2 ♥ earns 1 ★, 3–4 ♥ earns 2 ★, 5 ♥ earns 3 ★.';
const prices=[1,1,1,2,2,2,3,3,4,4];
function buyPerk(i) {
  const cost=prices[buffs[i]];
  if(cost===undefined||stars<cost)return false;
  stars-=cost;
  buffs[i]++;
  if(i===2)coins+=5;
  return true;
}
function shop() {
  modal('Fort upgrades · '+stars+' ★','<p>Upgrades last for this run. Each perk gets more expensive as it levels up.</p><p>'+rewardGuide+'</p><div id="perks"></div>',[['Back to map']]);
  const lowest=()=>buffs.indexOf(Math.min(...buffs));
  if(stars>=prices[buffs[lowest()]]) {
    const auto=document.createElement('button');
    auto.textContent='Spread stars evenly';
    auto.onclick=()=>{
      while(buyPerk(lowest())){ /* Recheck the price after each purchase. */ }
      sync();shop();
    };
    $('#perks').append(auto);
  }
  perks.forEach((name,i)=>{
    const b=document.createElement('button');
    const value=n=>'+'+n*[5,3,5][i]+['%',' px',''][i];
    const cost=prices[buffs[i]];
    b.textContent=name+'  '+value(buffs[i])+'  →  '+(cost===undefined?'Max':value(buffs[i]+1)+' · '+cost+' ★');
    b.disabled=cost===undefined||stars<cost;
    b.onclick=()=>{buyPerk(i);sync();shop()};
    $('#perks').append(b);
  });
}
$('#shop').onclick=shop;
function begin(i) {
  retryUsed=false;
  // Direct starts still afford one evenly distributed upgrade per skipped map.
  stars=0;
  for(let j=0;j<i;j++)stars+=prices[Math.floor(j/perks.length)];
  buffs=[0,0,0];
  popped=0;
  loadMap(i);
}
function makePaths(layout) {
  const [west,middle,east]=layout.includes('|')?layout.split('|'):['',layout,''];
  return west.split(' ').flatMap((start,entry)=>east.split(' ').map((end,gate)=>{
    const path=Array.from(start+middle+end,k=>{
      const n=k.charCodeAt(0)-97;
      return [40+60*(n%5),34+52*Math.floor(n/5)];
    });
    path.unshift([-12,path[0][1]]);
    path.entry=entry;
    path.gate=gate;
    path.distance=0;
    for(let j=1;j<path.length;j++){
      const pt=path[j],prev=path[j-1];
      pt[2]=Math.hypot(pt[0]-prev[0],pt[1]-prev[1]);
      path.distance+=pt[2];
      if(j===start.length+1)path.joinAt=path.distance;
      if(j===start.length+middle.length)path.forkAt=path.distance;
    }
    return path;
  }));
}
function loadMap(i) {
  mapStart={stars,buffs:buffs.slice(),popped};
  stage=i;
  waves=campaign[i];
  wave=1;
  paths=makePaths(routes[i]);
  const gates=paths.filter(p=>p.entry===0);
  gateCount=gates.length;
  entryCount=paths.length/gateCount;
  const shortTrailBonus=paths.length===1?Math.max(0,12-routes[i].length)*10:0;
  coins=(stage===0?100:130)+5*buffs[2]+shortTrailBonus;
  lives=5;
  running=false;
  enemies=[]; shots=[]; effects=[];
  inspecting=null;
  field.setAttribute('aria-label',paths.length===1?'Monsters follow the trail from the left to the castle on the right.':
    entryCount+' entrances on the left lead to '+gateCount+' castles on the right. All castles share hearts.');
  document.querySelectorAll('.pad').forEach(b=>b.remove());
  pads=[];
  for(let y=60;y<=164;y+=52) for(let x=70;x<=250;x+=60) {
    if(paths.some(path=>path.filter(([a,b])=>Math.hypot(x-a,y-b)<41).length>=2))
      pads.push({x,y,type:-1,rank:0,wait:0});
  }
  // Guard the gate against ones, which no specialist can finish.
  for(const path of gates){
    const [gateX,gateY]=path.at(-1);
    const distance=t=>Math.hypot(t.x-gateX,t.y-gateY);
    const starter=pads.filter(t=>t.type<0).reduce((best,t)=>distance(t)<distance(best)?t:best);
    Object.assign(starter,{type:0,spent:towers[0].price});
  }
  for(const t of pads) {
    const b=document.createElement('button');
    b.className='pad';
    b.style.left=t.x/3.2+'%';
    b.style.top=t.y/2.24+'%';
    b.onpointerdown=()=>{inspecting=t;paint()};
    b.onpointerenter=e=>{if(e.pointerType==='mouse'){inspecting=t;paint()}};
    b.onpointercancel=b.onpointerleave=b.onblur=()=>{
      if(inspecting===t&&!dialog.open){inspecting=null;paint()}
    };
    b.onfocus=()=>{if(b.matches(':focus-visible')){inspecting=t;paint()}};
    b.onclick=e=>{
      if(e.detail&&document.elementFromPoint(e.clientX,e.clientY)!==b)return;
      build(t);
    };
    $('#map').append(b);
    t.button=b;
  }
  landscape(stage,paths,pads);
  const count=towers.filter(t=>t.map<=stage+1).length;
  const tray=$('nav');
  tray.style.setProperty('--columns',count>5?Math.ceil(count/2):count);
  tray.classList.toggle('dense',count>3);
  tray.classList.toggle('double',count>5);
  [...tray.children].forEach((b,j)=>b.hidden=j>=count);
  choose(0);
}
function choose(i) {
  if(locked||!towers[i]||towers[i].map>stage+1)return;
  chosen=i;
  document.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  sync();
}
towers.forEach(({name,mark,price},i)=>{
  const b=document.createElement('button');
  b.innerHTML='<canvas width="112" height="112"></canvas><span class="name">'+name+'</span><span class="cost">'+price+'</span>';
  b.setAttribute('aria-label',name+' '+mark+', '+price+' coins');
  const icon=b.firstChild.getContext('2d');
  icon.scale(4,4);
  tower(icon,14,17,i);
  b.onclick=()=>choose(i);
  b.setAttribute('aria-keyshortcuts',(i+1)%10);
  $('nav').append(b);
});
const range=t=>towers[t.type<0?chosen:t.type].range+t.rank*6+buffs[1]*3;
function build(t) {
  if(locked)return;
  if(t.type<0) {
    const spec=towers[chosen];
    if(spec.map>stage+1)return;
    if(coins<spec.price) {
      tip.textContent='Need '+(spec.price-coins)+' more coins for '+spec.name+'.';
      return;
    }
    coins-=spec.price;
    Object.assign(t,{type:chosen,spent:spec.price,wait:0});
    inspecting=null;
    sync();
    return;
  }
  inspecting=t;
  paint();
  const cost=35+t.rank*20,refund=running?Math.floor(t.spent*.7):t.spent;
  modal('Rank '+(t.rank+1),rule(t.type)+(t.rank<2?'<p>Upgrade for faster shots and a wider reach.</p>':'<p>Maximum rank</p>'),[
    ['Back'],['Sell +'+refund,()=>{coins+=refund;t.type=-1;t.rank=0;sync()}],
    [t.rank===2?'Max':'Boost '+cost,()=>{coins-=cost;t.spent+=cost;t.rank++;sync()},t.rank===2||cost>coins]
  ]);
  drawIcons();
}
// Put a suitable target in the first group on each unlock map.
const samples={4:[11],7:[20],10:[25],14:[31],18:[42],23:[48,50],27:[58]};
// Speed in board units per second. A pack leaves a breather after each group.
let waves;
const waveTypes={
  F:{name:'First strike', count:10, speed:37, gap:1.21, numbers:[8,12,9,10,15,16,11,18,21,24]},
  O:{name:'Odd squad', count:12, speed:39, gap:1.07, odd:true, numbers:[11,15,17,21,13,23,19,25]},
  B:{name:'Bat rush', count:16, speed:55, gap:.59, pack:4, numbers:[18,24,14,21,27,20,16,30]},
  C:{name:'Crowned guard', count:15, speed:44, gap:.9, bosses:1, numbers:[28,33,26,35,24,37,27,32]},
  P:{name:'Prime patrol', count:16, speed:48, gap:.78, primes:true, numbers:[23,29,31,37,41,43]},
  S:{name:'Bat swarm', count:21, speed:68, gap:.45, pack:7, numbers:[32,36,25,48,33,42,28,39]},
  T:{name:'Twin siege', count:20, speed:55, gap:.62, bosses:2, numbers:[52,43,51,63,46,55,48,57]},
  L:{name:'Last stand', count:24, speed:65, gap:.46, bosses:3, numbers:[54,64,59,72,55,67,81,76]},
  D:{name:'Darting pairs', count:14, speed:57, gap:.36, pack:2, numbers:[12,19,14,23,16,21]},
  H:{name:'Heavy march', count:11, speed:35, gap:1.05, numbers:[45,49,56,42,54,50]},
  R:{name:'Prime rush', count:18, speed:61, gap:.48, pack:3, primes:true, numbers:[31,37,43,47]},
  A:{name:'Royal flight', count:21, speed:72, gap:.36, pack:7, bosses:2, numbers:[48,55,61,57,64]},
  K:{name:'Four kings', count:20, speed:56, gap:.6, bosses:4, numbers:[63,72,65,75,81]},
  W:{name:'Nightfall', count:30, speed:74, gap:.32, pack:6, bosses:3, numbers:[51,56,60,53,67]}
};
// One sequence per route, in map picker order. Keep all eight legacy saves valid.
const campaign=[
  // Bay
  'FOBCPSTL','FDOBHCRTA','FBCHPSAK','FODPBCSRTL','FDBCPHAW',
  'FOHDBPRSK','FBDCSHPTAL','FDOPHRTW','FOBCDHSAK','FBDPHCSRTW',
  // Pass
  'FDBPHSTAK','FOCHBRAL','FBDOPCSRHTW','FODHCPRAK','FBPCSHRTAL',
  'FDCHBSTW','FBOHRPCSATK','FODBCRHTW','FDCBHPSRAK','FOBPHCRSATW',
  // Keep
  'FBDCHRTK','FDOBPSCHRAW','FBHDCPSATL','FOCPBHRSATKW','FDBCHSRTA',
  'FOBDHPRCSTAK','FDPCBHRSW','FBOCHDPSRATL','FDHBCPRSTAK','FOBDCPHSRTAW'
].map((sequence,i)=>{
  // Faster, closer final waves on long routes with ample tower coverage.
  // Map 27 has a tight finish even with the new Factorizer.
  const finale={13:.12,17:.24,20:.24,22:.24,24:.24,26:.18,27:-.06}[i+1]??0;
  return Array.from(sequence,(key,index)=>{
    const plan=waveTypes[key], waveNumber=index+1;
    if(plan.pack&&waveNumber===2)return {...plan,speed:44,gap:.84,count:12};
    if(plan.pack&&waveNumber===3)return {...plan,speed:plan.speed*.92};
    const factor=1+finale*Math.max(0,(waveNumber+3-sequence.length)/3);
    return {...plan,speed:plan.speed*factor,gap:plan.gap/factor};
  });
});
function lineup() {
  const plan=waves[wave-1];
  const count=plan.count+Math.floor(stage/5);
  const shift=stage*2+(wave-1)*Math.floor(stage/4);
  // Short paths get a slower pace. Later waves tighten as fort upgrades accumulate.
  // Shared roads are easy to cover with a single cluster of towers. Bring
  // those waves in faster until the late campaign's speed increase takes over.
  const rush=paths.length===1?1:1+Math.max(0,20-stage)*.012;
  const pressure=1+Math.max(0,stage-13)*.018*wave/waves.length;
  const lengthPx=paths.reduce((sum,path)=>sum+path.distance,0)/paths.length;
  const pace=plan.speed*(1+stage*.014)*Math.min(1.08,lengthPx/730)*pressure*rush;
  const gap=plan.gap*(1-stage*.003)/pressure;
  const bossGap=plan.bosses?Math.ceil(count/plan.bosses):count+1;
  return Array.from({length:count},(_,j)=>{
    const boss=plan.bosses>0&&(count-1-j)%bossGap===0;
    // Alternate entrances. Rotate destinations after each trip through the entrances.
    const entry=j%entryCount;
    const rotation=boss?(count-1-j)/bossGap:Math.floor(j/entryCount)+entry;
    const lane=entry*gateCount+(rotation+wave-1)%gateCount;
    let n=plan.numbers[(j+stage)%plan.numbers.length]+shift;
    if(plan.odd&&n%2===0)n++;
    if(plan.primes)while(!isPrime(n))n++;
    if(wave===1)n=samples[stage+1]?.[j]??n;
    const kind=plan.pack?2:(stage+wave-1+j)%6;
    const rest=plan.pack&&(j+1)%plan.pack===0?1:0;
    return {n:boss?3*n:n,boss,kind,lane,pace:boss?pace*.82:pace,gap:(gap+rest)/rush};
  });
}
function sync() {
  if(!running&&!locked&&popped)checkpoint();
  const plan=waves[wave-1];
  $('#wave').textContent='WAVE '+wave+'/'+waves.length;
  $('#life').textContent='♥ '+lives;
  $('#money').textContent=coins;
  $('#mapName').textContent=(stage+1)+' · '+levelName(stage);
  $('#level').disabled=locked;
  $('#shop').textContent='★ '+stars+' Shop';
  $('#shop').disabled=running||locked;
  go.textContent=running?'Ⅱ  Pause':'▶  Start wave '+wave;
  go.disabled=locked||(!running&&!pads.some(t=>t.type>=0));
  for(const t of pads) {
    t.button.disabled=locked;
    const {name,mark}=towers[t.type<0?chosen:t.type];
    t.button.setAttribute('aria-label',(t.type<0?'Build '+name:name+' rank '+(1+t.rank))+' '+mark+' at row '+((t.y-60)/52+1)+', column '+((t.x-70)/60+1));
  }
  if(running)tip.textContent=plan.name+' · '+(queue.length+enemies.length)+' left';
  else if(!pads.some(t=>t.type===0))tip.textContent='Add a Dart to stop monsters at 1.';
  else if(wave===1&&paths.length>1&&pads.filter(t=>t.type>=0).length===gateCount)
    tip.textContent=entryCount+' entrances · '+gateCount+' castles · shared ♥';
  else if(wave===1&&pads.filter(t=>t.type>=0).length===1)
    tip.textContent='Tap + to build '+towers[chosen].name+'. Hold to see range.';
  else if(plan.bosses)tip.textContent=plan.name+' · '+plan.bosses+(plan.bosses===1?' boss':' bosses')+' · 2 ♥ each';
  else tip.textContent=plan.name+' · '+lineup().slice(0,5).map(e=>e.n).join(' · ')+' …';
  paint();
}
function pause() {
  modal('Paused','<p>'+levelName(stage)+' · Wave '+wave+'</p>',[['Resume']]);
}
go.onclick=()=>{
  if(locked||go.disabled)return;
  if(running)return pause();
  checkpoint();
  running=true;
  queue=lineup();
  delay=0;
  sync();
};
$('#speed').onclick=()=>{
  speed=speed===1 ? 2 : speed===2 ? 4 : speed===4 ? .5 : 1;
  $('#speed').textContent=speed===.5?'½×':speed+'×';
};
document.addEventListener('keydown',e=>{
  if(dialog.open||e.altKey||e.metaKey||e.ctrlKey||locked)return;
  if(/^\d$/.test(e.key))choose((Number(e.key)+9)%10);
  if(e.key.toLowerCase()==='g')$('#guide').click();
  if(e.code==='Space'&&!e.repeat){e.preventDefault();go.click()}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!dialog.open)pause()});
function cooldown() {
  try {lastEnd=Math.max(lastEnd,Number(localStorage.getItem(key))||0)}catch{}
  const now=Date.now();
  const left=lastEnd>now?0:Math.max(0,Math.ceil((lastEnd+900000-now)/1000));
  if(!left) {
    if(locked){locked=false;closePanel();begin(0);levels()}
    return;
  }
  if(!locked) {
    locked=true;
    running=false;
    try{localStorage.removeItem(saveKey)}catch{}
    closePanel();
    sync();
  }
  go.textContent='Next game in '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
  tip.textContent='Break time · The fort will reopen automatically.';
}
function defeat() {
  if(retryUsed)return finish(false);
  retryUsed=true;
  const lostWave=wave;
  ({stars,buffs,popped}=mapStart);
  loadMap(stage);
  checkpoint();
  modal('One more try','<p>Map '+(stage+1)+' · You fell on wave '+lostWave+'. Your starting hearts, coins, towers and shop budget are restored.</p><p>This was your one retry for the campaign.</p>',[['Restart map']]);
}
function finish(won) {
  lastEnd=Date.now();
  try{localStorage.setItem(key,String(lastEnd))}catch{}
  cooldown();
  modal(won?'Fort defended!':'Run over','<p>Map '+(stage+1)+' · Wave '+wave+' · '+popped+' monsters stopped</p><p>Take a 15-minute break before your next game.</p>',[['View map']]);
}
function advance() {
  running=false;
  effects=[];
  if(wave<waves.length) {
    wave++;coins+=20;
    sync();
  } else if(stage===29) finish(true);
  else {
    const hearts=lives;
    const reward=Math.ceil(hearts/2);
    stars+=reward;
    loadMap(stage+1);
    const unlock=towers.find(t=>t.map===stage+1);
    const news=unlock?'<p style="color:'+unlock.color+'">New tower · '+unlock.name+'</p>':'';
    modal('Map cleared! '+hearts+' ♥ · +'+reward+' ★',news+'<p>Up next · '+levelName(stage)+'. Your hearts and coins have been refilled.</p>',[['Continue'],['Spend stars',shop]]);
  }
}
function position(e) {
  const road=paths[e.lane];
  let d=e.d;
  for(let j=1;j<road.length;j++) {
    const [x,y,len]=road[j],[a,b]=road[j-1];
    if(d<=len){e.x=a+(x-a)*d/len;e.y=b+(y-b)*d/len;return}
    d-=len;
  }
}
function nextLink(chain) {
  const last=chain[chain.length-1];
  return enemies.find(e=>e.n>0 && !chain.includes(e) &&
    Math.hypot(last.x-e.x,last.y-e.y)<64 && sharedFactor(last.n,e.n));
}
function fire(t) {
  const spec=towers[t.type], reach=range(t);
  // Reserve each target until impact so several towers don't waste a volley.
  const inRange=enemies.filter(e=>e.n>0&&!e.incoming&&Math.hypot(t.x-e.x,t.y-e.y)<=reach);
  if(!inRange.length)return;
  const target=inRange.find(e=>spec.chain?nextLink([e]):spec.match(e.n));
  if(!target)return;
  target.incoming=true;
  const x=t.x,y=t.y-7;
  const flight=.16+Math.hypot(target.x-x,target.y-y)/650;
  shots.push({x,y,age:0,flight,target,spec});
  t.wait=spec.interval/((1+.55*t.rank)*(1+.05*buffs[0]));
}
function impact({target,spec}) {
  target.incoming=false;
  function hit(e,n,from=null){
    e.n=Math.max(0,n);
    e.hit=.15;
    effects.push({x:e.x,y:e.y,color:spec.color,age:0,from});
  }
  if(spec.chain){
    // Find the entire path before changing any numbers on it.
    const chain=[target];
    while(chain.length<3){
      const next=nextLink(chain);
      if(!next)break;
      chain.push(next);
    }
    if(chain.length<2)return;
    chain.forEach((e,i)=>{
      const prev=chain[i-1];
      hit(e,e.n-3,prev?{x:prev.x,y:prev.y}:null);
    });
    return;
  }
  // Chain lightning may have changed the number while the shot was in flight.
  if(!spec.match(target.n))return;
  hit(target,spec.apply(target.n));
  if(spec.slow)target.slow=.65;
}
function step(dt) {
  delay-=dt;
  if(queue.length&&delay<=0){
    const next=queue.shift();
    enemies.push({...next,d:0,slow:0,hit:0});
    delay=next.gap;
  }
  // Measure progress relative to the junction. Approaches queue separately
  // until they merge, then release each other once clear of the fork.
  const progress=e=>e.d-paths[e.lane].joinAt;
  if(paths.length>1)enemies.sort((a,b)=>progress(b)-progress(a));
  const limit=paths.map(()=>Infinity);
  for(const e of enemies) {
    const path=paths[e.lane];
    e.slow-=dt;
    e.hit-=dt;
    e.d=Math.min(limit[e.lane],e.d+dt*e.pace*(e.slow>0?.56:1));
    for(let i=0;i<paths.length;i++){
      const other=paths[i];
      if(other.gate!==path.gate&&e.d>=path.forkAt+22)continue;
      const offset=other.entry!==path.entry?Math.max(0,progress(e)):progress(e);
      limit[i]=Math.min(limit[i],other.joinAt+offset-22);
    }
    if(e.d>=path.distance){e.n=0;lives=Math.max(0,lives-(e.boss?2:1))}
    else position(e);
  }
  if(paths.length>1)enemies.sort((a,b)=>(paths[a.lane].distance-a.d)-(paths[b.lane].distance-b.d));
  if(lives<=0)return defeat();
  effects=effects.filter(f=>(f.age+=dt)<.52);
  shots=shots.filter(s=>{
    if(s.target.n<=0)return false;
    s.age+=dt;
    if(s.age<s.flight)return true;
    impact(s);
    return false;
  });
  for(const t of pads)if(t.type>=0&&(t.wait-=dt)<=0)fire(t);
  const count=enemies.length;
  enemies=enemies.filter(e=>{
    if(e.n>0)return true;
    if(e.d<paths[e.lane].distance){
      coins+=e.boss?8:3;popped++;
      effects.push({x:e.x,y:e.y,age:0,color:'#ffcb37',pop:true});
    }
    return false;
  });
  if(enemies.length!==count)sync();
  if(!queue.length&&!enemies.length&&!effects.length)advance();
}
function paint() {
  ctx.drawImage(terrain,0,0,320,224);
  if(!running&&!locked) {
    const count=paths.length===1?3:entryCount;
    lineup().slice(0,count).forEach((e,i)=>{
      e.d=paths.length===1?82-i*28:52;
      position(e);
      slime(e.x,e.y,e.n,false,0,false,false,e.kind);
    });
  }
  if(inspecting&&!locked){
    const {x,y,type}=inspecting;
    const color=towers[type<0?chosen:type].color;
    oval(ctx,x,y,range(inspecting),range(inspecting),color+'3a',ink,2.4);
    oval(ctx,x,y,range(inspecting),range(inspecting),null,color,1.4);
    if(type<0){
      ctx.globalAlpha=.75;
      tower(ctx,x,y,chosen);
      ctx.globalAlpha=1;
    }
  }
  for(const s of shots)drawShot(s,reduce);
  for(const f of effects)drawImpact(f,reduce);
  // Keep the tower's operation legible even while a ray is firing.
  for(const t of pads)if(t.type>=0)tower(ctx,t.x,t.y,t.type,t.rank);
  for(const e of enemies)if(e.n>0)slime(e.x,e.y,e.n,e.boss,reduce?0:1.4*Math.sin(e.d/4),!reduce&&e.hit>0,e.slow>0,e.kind);
}
let last=0;
function frame(now) {
  let dt=Math.min(.08,(now-last)/1000)*speed;
  last=now;
  if(running&&!dialog.open) {
    while(dt>0&&running&&!dialog.open){step(Math.min(dt,1/60));dt-=1/60}
    paint();
  }
  requestAnimationFrame(frame);
}
begin(0);
cooldown();
if(!locked)restore();
setInterval(cooldown,500);
requestAnimationFrame(frame);
