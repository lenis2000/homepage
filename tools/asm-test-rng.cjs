// Scalar xoroshiro128++ stream matching seed() in the ASM WebAssembly kernel.
module.exports = function rng(a, b, c, d) {
  const word = (hi, lo) => (BigInt(hi >>> 0) << 32n) | BigInt(lo >>> 0);
  const wrap = x => BigInt.asUintN(64, x);
  const rotate = (x, k) => wrap((x << k) | (x >> (64n - k)));
  let s0 = word(a, b), s1 = word(c, d);
  if (!(s0 | s1)) s1 = 1n;
  return () => {
    const out = wrap(rotate(wrap(s0 + s1), 17n) + s0);
    s1 ^= s0;
    s0 = wrap(rotate(s0, 49n) ^ s1 ^ (s1 << 21n));
    s1 = rotate(s1, 28n);
    return out;
  };
};
