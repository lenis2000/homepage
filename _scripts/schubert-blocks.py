"""Generate the exact M=80 optima for the Schubert talk. Run from the site root."""
from fractions import Fraction
from math import comb
from pathlib import Path
import json

M = 80


def optimal_blocks(x, size):
    p, q = x.numerator, x.denominator
    # Desnanot-Jacobi on the Hankel matrix from the block factors slide.
    # Row k stores A(k,n) = q^(k(n-1)) F(k,n,beta) for n >= 1.
    powers = [q**i for i in range(comb(size, 2) + 1)]
    previous = [1] * (2 * size + 1)
    row = [0] + [
        sum(comb(n, j) * comb(n, j+1) // n * p**j * powers[n-1-j]
            for j in range(n)) for n in range(1, 2 * size - 1)
    ]
    # The one-block score is 1. Scale all scores of order m by q^binom(m,2).
    scores = [powers[comb(m, 2)] for m in range(size + 1)]
    blocks = [[m] for m in range(size + 1)]
    for k in range(1, size):
        for n in range(1, size - k + 1):
            candidate = scores[k] * row[n] * powers[k + comb(n, 2)]
            if candidate > scores[k+n]:
                scores[k+n] = candidate
                blocks[k+n] = blocks[k] + [n]
        new = [0]
        for n in range(1, len(row) - 2):
            value, remainder = divmod(row[n] * row[n+2] - row[n+1]**2,
                                      p * q * previous[n+2])
            assert not remainder and value > 0
            new.append(value)
        previous, row = row, new
    return blocks[size]


if __name__ == "__main__":
    assert optimal_blocks(Fraction(1), 17) == [1, 2, 4, 10]
    # At beta = -1 all permutations tie; the first frame is the limit from the right.
    frames = [optimal_blocks(Fraction(1, 10**9), M)]
    frames += [optimal_blocks(1 + Fraction(i, 40), M) for i in range(-39, 121)]
    Path("_includes/talk/schubert/blocks.json").write_text(json.dumps(frames, indent=None).replace("], [", "],\n [") + "\n")
