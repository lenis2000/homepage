// node tools/test-elliptic.cjs
const assert = require('node:assert/strict');
const sample = require('../js/2026-12-19-elliptic.js');
const ellipticViewport = require('../js/elliptic-surface.js');

// Check pointer anchoring in a fractional CSS box. Both canvas and WebGL
// read this frame, including when growth crosses the renderer threshold.
function checkViewport() {
  const rect = {width:734.8125, height:653.15625, left:495.1875, top:242.4375};
  const handlers = {}, tools = {querySelector:() => ({})};
  const stage = {
    getBoundingClientRect:() => rect, querySelector:() => tools,
    addEventListener:(name,fn) => { handlers[name] = fn; }
  };
  const view = ellipticViewport(stage, () => {});
  const point = (dx,dy) => {
    const frame = view.frame();
    return [frame.x+dx/frame.scale,frame.y+dy/frame.scale];
  };
  const near = (a,b) => assert(Math.hypot(a[0]-b[0],a[1]-b[1]) < 1e-9);
  view.region(1000,2000,false);
  const home = view.frame(), dx = 135, dy = 74;
  const anchor = point(dx,dy);
  const wheel = {clientX:rect.left+rect.width/2+dx,clientY:rect.top+rect.height/2-dy,
    deltaY:-100,preventDefault() {}};
  for (let i = 0; i < 127; i++) handlers.wheel(wheel);
  assert(view.frame().scale > 40*home.scale);
  near(anchor,point(dx,dy));
  view.move(2.5,dx,dy,dx+17,dy-25);
  near(anchor,point(dx+17,dy-25));
  const magnified = view.frame();
  view.region(1000,2000,true);
  handlers.wheel(wheel);
  view.region(1000,2000,false);
  assert.deepEqual(view.frame(),magnified);
  view.reset();
  assert.deepEqual(view.frame(),home);
  view.move(3,dx,dy);
  view.region(20,40,false);
  near(point(0,0),[0,0]);
}
global.requestAnimationFrame = fn => fn();
try { checkViewport(); } finally { delete global.requestAnimationFrame; }

// The h(1) factor is nearly singular. Only one of these trajectories uses it.
const nearZero = {a:1,b:2,c:2,mode:'unit',p:0,q:0.05,v1:0.5,v2:-0.05+1e-15};
assert.equal(sample(nearZero, () => 0.5).join('|'), '0|1|2|2|2');
assert.throws(() => sample(nearZero, () => 0.99), /singular or nonpositive/);
// A manual entry with mixed table signs and a strictly negative ratio.
assert.throws(() => sample({a:1,b:1,c:1,mode:'real',p:0,q:0.5,v1:0.33,v2:-0.25}),
  /singular or nonpositive/);

// The surface must cover each coordinate rectangle exactly once at every
// step, including the degenerate S=0 box and unaligned packed bit offsets.
for (const mode of ['unit','real']) {
  for (const p of [0,0.2,0.95]) {
    for (const r of [0.0001,0.55,0.995]) {
      const params = {a:5,b:2,c:7,mode,p};
      const region = sample.sliderRegion(params);
      const fractions = {r,u:0.25,v:0.25};
      Object.assign(params,region.values(fractions));
      for (const k in fractions) assert(Math.abs(region.read(params)[k]-fractions[k]) < 1e-8);
      const {a,b,c} = params, T = b+c;
      params.jumps = sample.growth(params);
      assert.equal(params.jumps.length, Math.ceil(a*T*(c+1)/8));
      for (let s = 0; s <= c; s++) {
        const faces = [new Set(),new Set(),new Set()];
        sample.visitTiles(params,s,(type,x,y,z) => {
          assert(x >= 0 && x+(type !== 1) <= T-s);
          assert(y >= 0 && y+(type !== 0) <= s);
          assert(z >= 0 && z+(type !== 2) <= a);
          const key = [x+T*z, y+T*z, x+T*y][type];
          assert(!faces[type].has(key));
          faces[type].add(key);
        });
        assert.deepEqual(faces.map(f => f.size), [a*(T-s),a*s,s*(T-s)]);
      }
    }
  }
}

// Replay each prefix of random decisions and branch at the next split.
function enumerate(params) {
  const law = new Map();
  function visit(prefix, probability) {
    let index = 0, branches;
    const stop = new Error();
    function choose(logs, n, peak, sum) {
      if (index < prefix.length) return prefix[index++];
      branches = Array.from(logs.slice(0,n+1), x => Math.exp(x-peak)/sum);
      throw stop;
    }
    try {
      const key = sample(params, choose).join('|');
      law.set(key, (law.get(key) || 0) + probability);
    } catch (err) {
      if (err !== stop) throw err;
      let left = 0;
      for (const mass of branches) {
        visit([...prefix, left+mass/2], probability*mass);
        left += mass;
      }
    }
  }
  visit([], 1);
  return law;
}

// Independent product of horizontal-lozenge weights from section 2.2.
function weight(key, {a,b,c,p,q,v1,v2,mode}) {
  const unit = mode === 'unit';
  function theta(k,v) {
    const z = unit ? Math.sin(Math.PI*(k*q+v)) : v*q**k;
    let w = unit ? 2*z : 1-z;
    for (let r = p; r > 1e-18; r *= p)
      w *= unit ? (1-r)**2 + 4*r*z*z : (1-r*z)*(1-r/z);
    return Math.abs(w);
  }
  let result = 1, holes = 0;
  key.split('|').forEach((row,t) => {
    const particles = row.split(',').map(Number);
    for (let x = Math.max(0,t-b); x < a+Math.min(t,c); x++) {
      if (particles.includes(x)) continue;
      holes++;
      const j = x+1-t/2, u = j-1.5*t-c, v = j+1.5*t;
      result *= (unit ? 1 : q**(j-c/2-0.5))*theta(2*j-c-1,unit ? v1+v2 : v1*v2)
        / (theta(u-1,v1)*theta(u,v1)*theta(v-1,v2)*theta(v,v2));
    }
  });
  assert.equal(holes,b*c);
  return result;
}

for (const [a,b,c,size] of [[2,2,2,20],[1,2,3,10]]) {
  for (const params of [
    {a,b,c,mode:'unit', p:0.03, q:0.05, v1:0.64, v2:0.05},
    {a,b,c,mode:'real', p:0.03, q:0.96, v1:-0.5, v2:-0.2}
  ]) {
    const law = enumerate(params);
    assert.equal(law.size,size);
    const weights = Array.from(law.keys(), key => weight(key,params));
    const sum = weights.reduce((x,y) => x+y);
    const error = Math.max(...Array.from(law.values(), (x,i) => Math.abs(x-weights[i]/sum)));
    console.log(a,b,c,params.mode,size,'tilings, maximum error',error);
    assert(error < 1e-12);
  }
}
