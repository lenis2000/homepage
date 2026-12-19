// node tools/test-gap-geometry.cjs
const assert = require('node:assert/strict');
const engine = require('../js/tiling-gaps-engine.js');
const geometry = require('../js/tiling-gaps-geometry.js');

let seed = 314159;
const random = () => (seed = seed*16807 % 2147483647)/2147483647;
const key = p => p.map(t => Math.round(t*1e6)).join(',');
const close = (a,b) => assert(Math.abs(a-b) < 1e-8, a+' vs '+b);

function check(config, M) {
  const {model,n,A,B,C,gaps} = config;
  const hex = model === 'hexagon';
  const {bounds, site, nearest, visit} = geometry(config);
  const particles = new Set(), edges = new Set(), starts = new Set(), ends = new Set();
  let count = 0;
  function unique(set, value) {
    assert(!set.has(value), 'duplicate '+value);
    set.add(value);
  }
  visit(M, (type, polygon, path, points) => {
    assert(type >= 0 && type < (hex ? 3 : 4));
    count++;
    let area = 0;
    for (let i = 0; i < 4; i++) {
      const a = polygon[i], b = polygon[(i+1)%4];
      const [x,y] = a;
      assert(bounds.left-1e-8 <= x && x <= bounds.right+1e-8);
      assert(bounds.bottom-1e-8 <= y && y <= bounds.top+1e-8);
      area += (x*b[1]-y*b[0])/2;
      // Dominoes can meet along part of a long edge. Split it at the
      // midpoint before canceling oppositely oriented interior edges.
      const units = hex ? 1 : Math.round(Math.hypot(x-b[0],y-b[1])/Math.SQRT2);
      for (let j = 0; j < units; j++) {
        const at = t => key([x+t*(b[0]-x)/units, y+t*(b[1]-y)/units]);
        if (!edges.delete(at(j+1)+'/'+at(j))) unique(edges, at(j)+'/'+at(j+1));
      }
    }
    close(area, hex ? -2*Math.sqrt(3) : -4);
    for (let i = 1; i < path.length; i++) {
      unique(starts, key(path[i-1]));
      unique(ends, key(path[i]));
    }
    for (const point of points) {
      const {r,k} = nearest(...point);
      assert.equal(key(site(r,k)),key(point));
      unique(particles, key(point));
      assert(!gaps.some(g => g.r === r && g.lo <= k && k <= g.hi));
    }
  });
  assert.equal(count, hex ? A*B+B*C+C*A : n*(n+1));
  assert.equal(edges.size, hex ? 2*(A+B+C) : 8*n);
  for (let j = 1; j <= (hex ? A : n); j++) {
    assert(starts.delete(key([0,hex ? 2*j-1 : 2*j])));
    assert(ends.delete(key(hex ? site(B+C,j+C-0.5) : [2*j,0])));
  }
  assert.deepEqual(starts,ends);

  // Check every lattice site against its two incoming or outgoing edges,
  // independently of which sites are selected for the gap.
  for (let r = 1; r < (hex ? B+C : 2*n); r++) {
    const {lo,hi} = engine.bounds(config,r);
    for (let k = lo; k <= hi; k++) {
      const p = site(r,k);
      assert.deepEqual(nearest(...p), {r,k});
      const x = hex ? 2*r-1 : r+1-r%2;
      const y = hex ? 2*k : 2*n+2*k-r;
      const occupied = M(x,y-1) || M(x,y);
      assert.equal(particles.has(key(p)), !!occupied);
    }
  }
}

for (const config of [
  {model:'aztec',n:1}, {model:'aztec',n:8},
  {model:'hexagon',A:1,B:1,C:1}, {model:'hexagon',A:2,B:4,C:7},
  {model:'hexagon',A:5,B:4,C:2}
]) {
  for (const gaps of [[], [{r:1,lo:config.n ? 1 : 0.5,hi:config.n ? 1 : 0.5}]]) {
    const opts = {...config,gaps};
    const prepared = engine.prepare(opts);
    assert(prepared.possible);
    for (let j = 0; j < 5; j++) check(opts,prepared.sample(random));
  }
}
console.log('Gap geometry, path endpoints and particle positions passed');
