// Run with node _scripts/tower-balance.cjs. No browser or saved games needed.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const source=['towers','art','game'].map(name=>
  fs.readFileSync(path.join(__dirname,'../tower',name+'.js'),'utf8')).join('\n');

// Only stub the browser and drawing. Use the game's own combat, shop and map transitions.
function browser(){
  const noop=()=>{};
  const element=()=>({children:[],style:{setProperty:noop},classList:{toggle:noop},
    append:noop,setAttribute:noop,getContext:()=>({scale:noop}),clientWidth:320,
    firstChild:{getContext:()=>({scale:noop})}});
  const nodes={};
  const document={querySelector:s=>nodes[s]??=element(),querySelectorAll:()=>[],
    createElement:element,addEventListener:noop};
  const Path2D=class {},devicePixelRatio=1,matchMedia=()=>({matches:true});
  const requestAnimationFrame=noop,setInterval=noop,localStorage={getItem:noop,setItem:noop};
}
function test(){
  let actions,remaining;
  modal=(_title,_html,buttons)=>actions=buttons;
  sync=paint=landscape=drawIcons=noop;
  finish=()=>running=false;
  const originalAdvance=advance;
  advance=()=>{remaining=lives;originalAdvance()};
  const orders=['101203140','012013410','110203104','210103104','310120140','190120314',
    '901213014','120031410','010120314','103201410','131020141','103120410'];
  // Buy between waves, favoring pads covering the most road across all lanes.
  function defend(order){
    let next=0;
    const samples=[];
    paths.forEach((p,lane)=>{
      for(let d=0;d<p.distance;d+=10){
        const e={d,lane};position(e);samples.push(e);
      }
    });
    function coverage(t){
      const r=range(t);
      return samples.filter(e=>Math.hypot(t.x-e.x,t.y-e.y)<=r).length;
    }
    const map=stage;
    while(stage===map){
      while(coins>=30){
        chosen=Number(order[next%order.length]);
        let options=pads.filter(t=>t.type<0);
        if(!options.length)options=pads.filter(t=>t.rank<2);
        if(!options.length)break;
        const score=t=>coverage(t)/(1+t.rank);
        const pad=options.reduce((a,b)=>score(b)>score(a)?b:a);
        if(pad.type<0){
          if(coins<towers[chosen].price)break;
          build(pad);next++;
        }else{
          build(pad);
          if(actions[2][2])break;
          actions[2][1]();
        }
      }
      const lastWave=wave===waves.length;
      go.onclick();
      assert(running);
      let ticks=0;
      while(running){step(1/60);assert(++ticks<36000,'wave stalled')}
      if(!lives)return {hearts:0,failed:wave};
      if(lastWave)return {hearts:remaining,stars};
    }
    throw Error('Unexpected map transition');
  }
  function spend(){
    while(buyPerk(buffs.indexOf(Math.min(...buffs)))){}
    assert(stars>=0&&buffs.every(b=>b<=10));
  }
  function available(i,order){
    return [...order].filter(k=>towers[k].map<=i+1).join('');
  }
  const cache=new Map();
  function attempt(i,order,state){
    begin(i);
    if(state){
      buffs=state.buffs.slice();stars=state.stars;loadMap(i);
    }
    retryUsed=true; // Score each attempt separately.
    spend();
    const types=available(i,order);
    const key=JSON.stringify([i,types,buffs,stars]);
    if(!cache.has(key)){
      const before=buffs.slice();
      const result=defend(types);
      cache.set(key,{...result,buffs:before,types});
    }
    return cache.get(key);
  }
  const current=prices.slice();
  for(const flat of [false,true]){
    if(flat)prices.fill(1);
    cache.clear();
    console.log(flat?'Flat 1-star prices':'Current prices',prices.join(','));
    const fixed=orders.map(order=>{
      let state;
      for(let i=0;i<routes.length;i++){
        state=attempt(i,order,state);
        if(!state.hearts)return i;
      }
      return routes.length;
    });
    const retried=orders.map((order,k)=>{
      let state,used=false;
      for(let i=0;i<routes.length;i++){
        let result=attempt(i,order,state);
        if(!result.hearts&&!used){
          used=true;
          result=attempt(i,orders[(k+1)%orders.length],state);
        }
        if(!result.hearts)return i;
        state=result;
      }
      return routes.length;
    });
    console.log('Maps cleared with one alternate build retry:',retried.join(','));
    console.log('Maps cleared before first loss by fixed order:',fixed.join(','));
    console.log('Map | direct wins | campaign wins | perks | best hearts | winning order (zero-based)');
    let state,total=0,wins=0;
    for(let i=0;i<routes.length;i++){
      const unique=[...new Set(orders.map(o=>available(i,o)))];
      const count=r=>r.filter(x=>x.hearts).length;
      const direct=unique.map(o=>attempt(i,o));
      total+=unique.length;wins+=count(direct);
      // Optimistic benchmark: try each order from the same carried state,
      // then carry forward the best surviving result. Never continue a loss.
      const results=state&&!state.hearts?[]:unique.map(o=>attempt(i,o,state));
      if(results.length)state=results.sort((a,b)=>b.hearts-a.hearts)[0];
      console.log(i+1,count(direct)+'/'+unique.length,results.length?count(results)+'/'+results.length:'-',
        results.length?state.buffs.join('/'):'-',results.length?state.hearts:'-',state.hearts?state.types:'-');
    }
    console.log('Direct wins',wins+'/'+total,'distinct map simulations',cache.size);
    prices.splice(0,prices.length,...current);
  }
}
const body=fn=>fn.toString().slice(fn.toString().indexOf('{')+1,-1);
const start=source.lastIndexOf('\nbegin(0);');
assert(start>0);
new Function('assert',body(browser)+'\n'+source.slice(0,start)+
  '\nfunction tower(){}\n('+test.toString()+')();')(assert);
