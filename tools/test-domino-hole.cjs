// node tools/test-domino-hole.cjs
const assert = require('node:assert/strict');
const dominoHole = require('../js/domino-hole.js');

let seed = 2030;
const random = () => (seed = seed*16807 % 2147483647)/2147483647;

function checkTiling(board) {
  const {side:n, arrow, root} = board;
  const cover = new Uint8Array(n*n);
  const dual = [];
  for (let v = 0; v < arrow.length; v++) {
    const d = arrow[v];
    if (!d) continue;
    assert.equal(v%2,0);
    assert(Math.abs(d) === 1 || Math.abs(d) === n);
    assert(v+d >= 0 && v+d < arrow.length);
    if (Math.abs(d) === 1) assert.equal(Math.floor(v/n),Math.floor((v+d)/n));
    cover[v]++;
    cover[v+d]++;
    if ((v%n)%2 === 1) dual.push([v,d]);
  }
  assert.equal(cover[root],0);
  assert.equal(dual.length, ((n-1)/2)**2);
  cover[root]++;
  assert(cover.every(k => k === 1));

  // Every primal vertex must reach the root, every dual vertex must
  // reach the exterior face, even with the hole in the interior.
  const done = new Set([root]);
  for (let start = 0; start < n*n; start += 2) {
    const path = new Set();
    let v = start;
    while (!done.has(v)) {
      assert(!path.has(v), 'cycle');
      path.add(v);
      const d = arrow[v];
      const x = v%n, y = Math.floor(v/n);
      const u = x+(Math.abs(d) === 1 ? 2*d : 0), w = y+(Math.abs(d) === n ? 2*d/n : 0);
      if (u < 0 || w < 0 || u >= n || w >= n) {
        assert(x%2 === 1 && y%2 === 1);
        break;
      }
      v += 2*d;
    }
    for (const u of path) done.add(u);
  }
  return dual;
}

for (const side of [0,1,2,4,10,NaN,Number.MAX_SAFE_INTEGER]) assert.throws(() => dominoHole(side),RangeError);
for (const side of [3,5,7,13,31,201,351]) {
  const board = dominoHole(side,random);
  for (const v of [-1,1,side+1,side*side]) assert.throws(() => board.path(v), RangeError);
  const {perimeter,arrow} = board;
  const dual = checkTiling(board);
  const original = arrow.slice();
  const [a,b] = board.longest();
  assert.equal(perimeter.length,2*(side-1));
  assert.equal(new Set(perimeter).size,perimeter.length);
  assert.equal(perimeter[(perimeter.indexOf(a)+1)%perimeter.length],b);
  for (const v of board.path(a).slice(1)) board.slide(v);
  const route = board.path(b);
  assert.equal(route[0],a);
  assert.equal(route[route.length-1],b);
  assert(route.length >= 4);
  for (const v of route.slice(1)) {
    const old = board.root, d = arrow[v];
    board.slide(v);
    assert.equal(board.root,v);
    assert.equal(arrow[old],-d);
    assert.equal(arrow[v],0);
    if (side < 100) assert.deepEqual(checkTiling(board),dual);
  }
  assert.deepEqual(checkTiling(board),dual);
  assert.deepEqual(board.path(a),route.slice().reverse());

  // Independently check the maximum by actually rerooting at each
  // boundary vertex and following the path to its neighbor.
  let longest = 0;
  for (let i = 0; i < perimeter.length; i++) {
    const u = perimeter[i], v = perimeter[(i+1)%perimeter.length];
    assert([2,2*side].includes(Math.abs(v-u)));
    for (const t of board.path(u).slice(1)) board.slide(t);
    longest = Math.max(longest,board.path(v).length);
  }
  assert.equal(route.length,longest);
  for (const t of board.path(0).slice(1)) board.slide(t);
  assert.deepEqual(board.arrow,original);
}

// The four spanning trees of a square give four corner-hole tilings.
const counts = new Map();
for (let i = 0; i < 4000; i++) {
  const key = dominoHole(3,random).arrow.join(',');
  counts.set(key,(counts.get(key)||0)+1);
}
assert.equal(counts.size,4);
for (const count of counts.values()) assert(Math.abs(count-1000) < 125);

// Exercise the largest odd UI size without allocating a Set per path.
const large = dominoHole(2009,random);
const initial = large.arrow.slice();
const [a,b] = large.longest();
assert.equal(large.root,0);
assert.deepEqual(large.arrow,initial);
for (const v of large.path(a).slice(1)) large.slide(v);
assert(large.path(b).length >= 4);
assert.equal(large.arrow.reduce((n,d) => n+Number(d !== 0),0),(2009**2-1)/2);
console.log('Domino hole, dual trees, rerooting and longest detours passed');
