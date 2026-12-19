// Build from the site root:
// clang++ --target=wasm32 -msimd128 -O3 -nostdlib -Wl,--no-entry,--export=__heap_base,--export-memory _simulations/domino_tilings/2026-12-19-asm-explorer.cpp -o js/asm-kernel.wasm
// No imports. The worker grows linear memory and supplies the workspace.
using Word = unsigned long long;
#define EXPORT(name) extern "C" __attribute__((export_name(#name)))

static Word s0, s1;
EXPORT(seed) void seed(unsigned a, unsigned b, unsigned c, unsigned d) {
  s0 = (Word(a) << 32) | b;
  s1 = (Word(c) << 32) | d;
  if (!(s0 | s1)) s1 = 1;
}

static inline Word rotate(Word x, int k) { return x << k | x >> (64 - k); }

// xoroshiro128++ (Blackman and Vigna). A block always starts with its
// original state so that a doubled CFTP window replays exactly the same bits.
static inline Word nextRandom() {
  const Word a = s0, b = s1 ^ a;
  const Word result = rotate(a + s1, 17) + a;
  s0 = rotate(a,49) ^ b ^ (b << 21);
  s1 = rotate(b,28);
  return result;
}

#include "asm-growth.h"

// At (i,j) store the two incoming increments of the corner sum C, each
// in {0,1}. A word groups 64 columns j of one parity. Both chains see
// identical coins and each half-sweep touches disjoint sets of edges.
// SIMD lanes carry the lower and upper chains respectively.
using Lanes = Word __attribute__((vector_size(16)));
struct Pair {
  Lanes north, west;
};
static inline int stride(int n) { return (n+127)/128 + 1; }
static inline Pair& cell(Pair* base, int n, int i, int j) {
  return base[(2*i + ((j-1)&1))*stride(n) + (j-1)/128];
}
EXPORT(reset) void reset(int n, Pair* base) {
  for (int k = 0; k < 2*(n+1)*stride(n); ++k) base[k] = {};
  for (int i = 1; i <= n; ++i) for (int j = 1; j <= n; ++j) {
    Pair& p = cell(base,n,i,j);
    const Word bit = Word(1) << (((j-1)/2)&63);
    if (i+j > n) p.north[0] |= bit, p.west[0] |= bit;
    if (i <= j) p.north[1] |= bit;
    if (j <= i) p.west[1] |= bit;
  }
}

template<bool shift>
static inline void update(Pair& p, Pair& below, Pair& right, Pair& carry,
                          Word coins, Word mask) {
  const Lanes east = shift ? (right.west >> 1) | (carry.west << 63) : right.west;
  // Increase iff incoming increments are 0 and outgoing ones are 1.
  // Decrease iff the reverse holds. All four bits toggle together.
  const Lanes raise = ~(p.north | p.west) & below.north & east;
  const Lanes lower = p.north & p.west & ~(below.north | east);
  const Lanes flip = ((coins & raise) | (~coins & lower)) & mask;
  p.north ^= flip;
  p.west ^= flip;
  below.north ^= flip;
  if (shift) {
    right.west ^= flip << 1;
    carry.west ^= flip >> 63;
  } else right.west ^= flip;
}

template<bool shift>
static inline void row(int i, int n, Pair* base) {
  const int pitch = stride(n);
  const int count = (n-int(shift))/2;  // active columns in [1,n-1]
  const int blocks = (count+63)/64;
  Pair* p = base + (2*i + int(shift))*pitch;
  Pair* below = p + 2*pitch;
  Pair* right = base + (2*i + int(!shift))*pitch;
  for (int k = 0; k < blocks; ++k) {
    const Word coins = nextRandom();
    const Word mask = k+1 < blocks ? ~Word(0) : ~Word(0) >> (blocks*64-count);
    update<shift>(p[k],below[k],right[k],right[k+1],coins,mask);
  }
}

EXPORT(sweeps) void sweeps(int n, Pair* base, int count) {
  for (int k = 0; k < count; ++k) {
    for (int phase = 0; phase < 2; ++phase) {
      for (int i = 1; i < n; ++i) {
        if ((i+phase)&1) row<false>(i,n,base);
        else row<true>(i,n,base);
      }
    }
  }
}

EXPORT(coupled) int coupled(int n, Pair* base) {
  for (int k = 0; k < 2*(n+1)*stride(n); ++k) {
    if (base[k].west[0] != base[k].west[1]) return 0;
  }
  return 1;
}

EXPORT(unpack) void unpack(int n, Pair* base, short* out, int high) {
  for (int j = 0; j <= n; ++j) out[j] = 0;
  for (int i = 1; i <= n; ++i) {
    int sum = 0;
    out[i*(n+1)] = 0;
    for (int j = 1; j <= n; ++j) {
      const Pair& p = cell(base,n,i,j);
      sum += (p.west[high] >> (((j-1)/2)&63)) & 1;
      out[i*(n+1)+j] = sum;
    }
  }
}
