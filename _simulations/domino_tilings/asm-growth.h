#pragma once

// Romik's domino growth on ASM corner sums. Bit j in row i of E and V
// records the increment from C(i,j) to its east or south neighbor. The
// caller supplies aligned workspace, seeded nextRandom(), and consecutive
// batches with fixed target. Only the final batch materializes corner sums.
extern "C" __attribute__((export_name("growTo")))
void growTo(int start, int end, int target, unsigned char* buffer) {
  using Word = unsigned long long;
  const int side = target + 1;
  const int stride = target / 64 + 2;  // one guard word for cross-word shifts
  auto* corners = reinterpret_cast<short*>(buffer);
  auto* E = reinterpret_cast<Word*>(buffer) + (side * side + 3) / 4;
  auto* V = E + side * stride;
  auto* below = V + side * stride;
  if (start == 0) {
    for (int i = 0; i < 2 * side * stride; ++i) E[i] = 0;
  }

  for (int n = start; n < end; ++n) {
    const int last = n / 64;
    const Word boundary = 1ULL << (n % 64);
    const Word mask = boundary | (boundary - 1);

    // Write D(i+1,j+1) = C(i,j) + Q(i,j). On the bottom and right edges
    // Q is one. The new bottom row of horizontal increments is also all ones.
    Word* bottom = E + (n + 1) * stride;
    for (int w = 0; w < last; ++w) bottom[w] = below[w] = ~0ULL;
    bottom[last] = below[last] = mask;

    // Descending rows let us write both new increments to row i+1 in
    // place. The only additional state is Q on the row just processed.
    for (int i = n - 1; i >= 0; --i) {
      Word* e = E + i * stride;
      Word* v = V + i * stride;
      Word carryE = 0, carryV = 0;
      for (int w = 0; w <= last; ++w) {
        const Word south = v[w];
        const Word east = e[w];
        const Word right = (south >> 1) | (v[w + 1] << 63);
        // If east=0 and right=1, the southeast corner exceeds C by
        // one. Only south=0 gives a +1 ASM entry and needs a fresh coin.
        const Word q = east | (right & (south | nextRandom())) |
                       (w == last ? boundary : 0ULL);
        // New increments are 0/1, so their parity suffices. Shift the
        // two XOR differences left by one column, carrying across words.
        const Word de = east ^ q, dv = south ^ q ^ below[w];
        e[stride + w] = ((de << 1) | carryE) ^ q;
        v[stride + w] = (dv << 1) | carryV;
        carryE = de >> 63;
        carryV = dv >> 63;
        below[w] = q;
      }
      e[stride + last] &= mask;
      v[stride + last + 1] = carryV;
    }

    // The new top row has C(0,j)=0. Its vertical increments are
    // Q(0,j−1), while all its horizontal increments remain zero.
    Word carry = 0;
    for (int w = 0; w <= last; ++w) {
      V[w] = (below[w] << 1) | carry;
      carry = below[w] >> 63;
    }
    V[last + 1] = carry;
  }

  if (end != target) return;
  for (int i = 0; i < side; ++i) {
    const Word* row = E + i * stride;
    int sum = 0;
    *corners++ = 0;
    for (int j = 0; j < target; ++j) {
      sum += (row[j / 64] >> (j % 64)) & 1;
      *corners++ = static_cast<short>(sum);
    }
  }
}
