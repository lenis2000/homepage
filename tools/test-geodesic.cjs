// node tools/test-geodesic.cjs
const assert = require('node:assert/strict');
const passageField = require('../js/geodesic.js');

// Independently enumerate all routes, including ties, on a small grid.
function check(n,weights) {
  const end = n*n-1;
  const best = Array(end+1).fill(-Infinity);
  function visit(path,total) {
    const i = path.at(-1);
    if (i === end) {
      for (const v of path) best[v] = Math.max(best[v], total);
    } else {
      if (i%n !== n-1) visit([...path,i+1],total+weights[i+1]);
      if (i+n <= end) visit([...path,i+n],total+weights[i+n]);
    }
  }
  visit([0],weights[0]);
  const field = passageField(n,weights);
  const near = (a,b) => assert(Math.abs(a-b)<1e-10);
  near(field.optimum,best[0]);
  for (let i=0; i<=end; ++i) {
    const path = field.through(i);
    assert.equal(path[0],0);
    assert.equal(path.at(-1),end);
    assert(path.includes(i));
    for (let k=1; k<path.length; ++k) {
      const step = path[k] - path[k-1];
      assert(step===n || (step===1 && path[k]%n!==0));
    }
    near(path.reduce((a,v)=>a+weights[v],0),best[i]);
    near(field.priceAt(i),best[0]-best[i]);
    const modified = weights.slice();
    modified[i] += field.priceAt(i);
    near(passageField(n,modified).optimum,best[0]);
    modified[i] += 0.1;
    const changed = passageField(n,modified);
    near(changed.optimum,best[0]+0.1);
    assert(changed.winner.includes(i));
  }
}
for (let n=2; n<=7; n++) {
  check(n,new Float64Array(n*n).fill(1));
  check(n,Float64Array.from({length:n*n},(_,i)=>1+Math.sin(i*i+35)));
}
// Cross strip boundaries and force overview decimation. Compare the prices
// against independent, uncompressed forward and reverse dynamic programs.
const n = 1597;
const large = passageField(n,undefined,123456);
assert.equal(large.winner.length,2*n-1);
assert(large.winner.every(i=>large.priceAt(i)===0));
assert(large.priceAt(large.example)>0);
assert(large.size < n);
const F = new Float64Array(n*n), G = new Float64Array(n*n);
for (let i = 0; i < n*n; i++) {
  F[i] = large.weightAt(i) + Math.max(i%n ? F[i-1] : 0, i >= n ? F[i-n] : 0);
}
assert.equal(large.optimum,F.at(-1));
const limits = [0,0.1,4,40,400], counts = limits.map(() => 0);
for (let i = n*n-1; i >= 0; i--) {
  G[i] = Math.max(i%n < n-1 ? large.weightAt(i+1)+G[i+1] : 0,
    i+n < n*n ? large.weightAt(i+n)+G[i+n] : 0);
  const t = i%n + Math.floor(i/n);
  const cost = large.winner[t] === i ? 0 : Math.max(0,large.optimum-F[i]-G[i]);
  if (i%15731 === 0 || i === large.example) assert.equal(large.priceAt(i),cost);
  for (let k=0; k<limits.length; ++k) if (cost <= limits[k]) counts[k]++;
}
assert.deepEqual(limits.map(b=>large.counts[10*b]),counts);
console.log('Geodesic prices, detours, ties, weight changes and large grid passed');
