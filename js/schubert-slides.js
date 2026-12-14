// Loaded with defer after the layout has registered its slide engine initializer.
document.addEventListener('DOMContentLoaded', () => {
  const navy = '#232d4b';
  const orange = '#e57200';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  // The mathematical steps are presenter-triggered. Keep them separate from
  // decorative effects such as the crossing pulse.
  const motion = new URLSearchParams(location.search).get('motion');
  const ease = t => t * t * (3 - 2 * t);
  const clamp = t => Math.max(0, Math.min(1, t));

  // Each frame is a function of the build and elapsed fraction. Jumping back,
  // restoring a slide, or advancing mid-animation never depends on old timers.
  function register(id, durations, draw, revealAfter = false) {
    const slide = document.getElementById(id);
    const reveals = slide.querySelectorAll('[data-from], [data-until]');
    let frame, entering, currentStep = 0;
    function reveal(step) {
      for (const el of reveals) {
        const show = step >= (el.dataset.from || 0) && step < (el.dataset.until || Infinity);
        if (el.matches('h2 span, .sb-permutation span')) el.hidden = !show;
        else {
          // Hide the whole layer, including KaTeX children with explicit visibility.
          el.style.opacity = show ? 1 : 0;
          el.inert = !show;
        }
      }
    }
    function display(step, animate = false, replay = false) {
      currentStep = step;
      // A text-only reveal can share the preceding animation without ending it.
      if (animate && !replay && durations[step - 1] === null) {
        reveal(step);
        return;
      }
      cancelAnimationFrame(frame);
      const duration = replay ? durations[0] : animate && motion !== 'off' && durations[step - 1];
      const delay = duration && revealAfter;
      reveal(delay ? step - 1 : step);
      const start = performance.now();
      function paint(now) {
        const t = duration ? clamp((now - start) / duration) : 1;
        draw(slide, step, t);
        if (t < 1) frame = requestAnimationFrame(paint);
        else if (delay) reveal(step);
      }
      paint(start);
    }
    const replay = slide.querySelector('.sb-replay');
    if (replay) {
      replay.addEventListener('click', event => {
        event.stopPropagation();
        // Replay the tour without changing the engine's current text reveal.
        display(currentStep, true, true);
      });
      replay.addEventListener('keydown', event => {
        if (event.key === ' ') event.stopPropagation();
      });
    }
    window.slideEngine.registerSimulation(id, {
      steps: durations.length,
      onSlideEnter() {
        entering = true;
        display(0);
        // When navigating backwards the engine replays onStep synchronously.
        queueMicrotask(() => { entering = false; });
      },
      onSlideLeave() { cancelAnimationFrame(frame); },
      onStep(step) { display(step, !entering); },
      onStepBack(step) { display(step); }
    });
    return () => cancelAnimationFrame(frame);
  }

  register('pipe-dreams', [2600, 0, 0], (slide, step, t) => {
    const svg = slide.querySelector('.sb-pipes');
    const progress = step ? t : 0;
    const paths = svg.querySelectorAll('path');
    const rings = svg.querySelectorAll('circle');
    svg.querySelector('image').style.opacity = progress ? .52 + .48 * clamp((progress - .85) / .15) : 1;
    // The second ring finishes pulsing at t = .68 + 1/6.
    svg.querySelector('.sb-crossing-cover').style.opacity = 1 - ease(clamp((progress - .85) / .15));
    // Synchronize the two unequal paths at each crossing, in image coordinates.
    const distances = [[171, 648, 819], [306, 783, 1089]];
    paths.forEach((path, i) => {
      const [first, second, end] = distances[i];
      const length = first * clamp(t / .23) + (second - first) * clamp((t - .32) / .36)
        + (end - second) * clamp((t - .77) / .23);
      path.style.visibility = step ? 'visible' : 'hidden';
      path.setAttribute('stroke-dasharray', length + ' 2000');
      const pulse = (progress - [.23, .68][i]) * 6;
      rings[i].style.visibility = pulse >= 0 ? 'visible' : 'hidden';
      const amplitude = reducedMotion.matches && motion !== 'on' ? 0 : 30;
      rings[i].setAttribute('r', 62 + amplitude * Math.sin(Math.PI * clamp(pulse)));
    });
  });

  function grid(canvas, size, pad = .08) {
    const ctx = canvas.getContext('2d');
    const scale = canvas.width / (size + 2 * pad);
    ctx.setTransform(scale, 0, 0, scale, pad * scale, pad * scale);
    ctx.clearRect(-pad, -pad, size + 2 * pad, size + 2 * pad);
    ctx.strokeStyle = '#cdd4dd';
    ctx.lineWidth = .025;
    ctx.beginPath();
    for (let i = 0; i <= size; i++) {
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
    }
    ctx.stroke();
    return ctx;
  }

  function dot(ctx, x, y, radius, color, hollow = false) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    ctx.fillStyle = hollow ? 'white' : color;
    ctx.fill();
    if (hollow) {
      ctx.strokeStyle = color;
      ctx.lineWidth = .065;
      ctx.stroke();
    }
  }

  // Chahal–Gupta example. Bit flags N,E,S,W = 1,2,4,8 encode occupied edges.
  const tile = { '.': 0, '|': 5, '-': 10, '+': 15, r: 6, j: 9 };
  const initial = [
    '....r----', '....|r---', '....||r--', '..r-++jr-', '..|r+jr+-',
    'r-+++-++-', '|r+++-j|r', '|||||r-++', '||||||r++'
  ].map(row => Array.from(row, c => tile[c]));
  // One-based NW corners of the 2x2 flips along a Hamiltonian cycle.
  const tour = [
    [3,7], [2,6], [1,5], [8,6], [2,7], [1,6], [1,7], [8,6],
    [1,7], [1,6], [1,5], [8,6], [2,7], [2,6], [3,7], [8,6]
  ];
  const boards = [initial];
  for (const [r, c] of tour) {
    const next = boards.at(-1).map(row => row.slice());
    next[r-1][c-1] ^= 6;
    next[r-1][c] ^= 12;
    next[r][c-1] ^= 3;
    next[r][c] ^= 9;
    boards.push(next);
  }

  // One color per pipe, by its column at the bottom, so that crossings can be followed.
  // Green is for pipe 9 only: the windows of legal flips, which it never enters, are green.
  const pipeColors = ['#1f77c9', '#c8102e', '#00929c', '#7b3fa0', '#232d4b',
    '#8f9a00', '#d6479a', '#8a5a2b', '#2a9134'];
  // loose: the pipe of a horizontal segment that starts inside the board
  function coloredPipes(ctx, board, loose) {
    const up = board.map((_, j) => j);
    const paths = board.map(() => new Path2D());
    for (let y = board.length - 1; y >= 0; y--) {
      let right = loose;
      board[y].forEach((v, x) => {
        if ((v & 5) === 5) {
          paths[up[x]].moveTo(x + .5, y);
          paths[up[x]].lineTo(x + .5, y + 1);
        }
        if ((v & 10) === 10) {
          paths[right].moveTo(x, y + .5);
          paths[right].lineTo(x + 1, y + .5);
        }
        if (v === tile.r) {
          right = up[x];
          paths[right].moveTo(x + .5, y + 1);
          paths[right].arcTo(x + .5, y + .5, x + 1, y + .5, .5);
        }
        if (v === tile.j) {
          up[x] = right;
          paths[right].moveTo(x, y + .5);
          paths[right].arcTo(x + .5, y + .5, x + .5, y, .5);
        }
      });
    }
    ctx.lineWidth = .14;
    paths.forEach((path, i) => {
      ctx.strokeStyle = pipeColors[i];
      ctx.stroke(path);
    });
  }

  // One-line notation: w(i) is the bottom column of the pipe that exits in row i.
  function permutation(board) {
    const up = board.map((_, j) => j);
    const w = [];
    for (let y = board.length - 1; y >= 0; y--) {
      board[y].forEach((v, x) => {
        if (v === tile.r) w[y] = up[x];
        if (v === tile.j) up[x] = w[y];
      });
    }
    return w;
  }
  const permutations = boards.map(permutation);

  // The two entries that the framed flip exchanges are highlighted, and trade places
  // at the end of its time slot; the digits have the colors of their pipes.
  function showPermutation(el, index, elapsed) {
    const w = permutations[index];
    const next = permutations[index + 1] || w;
    const shift = 100 * ease(clamp((elapsed - .55) / .45));
    el.replaceChildren(...w.map((pipe, i) => {
      const digit = document.createElement('span');
      digit.textContent = pipe + 1;
      digit.style.color = pipeColors[pipe];
      if (next[i] !== pipe) {
        digit.className = 'sb-swap';
        digit.style.transform = 'translateX(' + (next.indexOf(pipe) - i) * shift + '%)';
      }
      return digit;
    }));
  }

  register('local-flips', [17600, null], (slide, step, t) => {
    if (!step) return;
    const ctx = grid(slide.querySelector('canvas'), 9);
    const index = Math.floor(t * tour.length);
    const visited = Math.min(index + 1, tour.length);
    if (index < tour.length) {
      const [r, c] = tour[index];
      ctx.fillStyle = '#ffdfb7';
      ctx.fillRect(c-1, r-1, 2, 2);
      ctx.strokeStyle = orange;
      ctx.lineWidth = .06;
      ctx.strokeRect(c-1, r-1, 2, 2);
    }
    coloredPipes(ctx, boards[index]);
    showPermutation(slide.querySelector('.sb-w'), index, t * tour.length - index);
    // Padded to two digits, so that the line does not move when the count reaches 10.
    slide.querySelector('.sb-visited').textContent = t < 1
      ? 'Distinct configurations: ' + String(visited).padStart(2, '\u2007') + ' / 16'
      : '16 / 16 visited';
    slide.querySelector('.sb-replay').hidden = t < 1;
  });

  // Separate pipe 4 from the rest of the rectangle for the undroop.
  const background = initial.map(row => row.slice());
  background[4].splice(3, 3, 0, tile['|'], 0);
  background[3][5] = tile['-'];
  background[2][5] = background[1][5] = 0;
  const before = [[3,7], [8,6]];
  const after = [[1,4], [2,5], [3,3], [3,6], [3,7], [5,6], [8,6]];
  const flipGreen = '#138044';
  register('droops', [1900, 0], (slide, step, t) => {
    if (step === 2) return;
    const ctx = grid(slide.querySelector('canvas'), 9);
    const move = step ? ease(clamp((t - .16) / .65)) : 0;
    ctx.fillStyle = '#ffebcf';
    ctx.fillRect(3, 1, 3, 4);
    ctx.strokeStyle = orange;
    ctx.lineWidth = .045;
    ctx.strokeRect(3, 1, 3, 4);

    // Each legal flip covers the four tiles surrounding its center (c, r).
    // Inset the borders slightly so adjacent windows stay distinct.
    const legal = move === 0 ? before : move === 1 ? after : [];
    ctx.fillStyle = 'rgba(38, 190, 88, .21)';
    ctx.strokeStyle = flipGreen;
    for (const [r, c] of legal) {
      ctx.beginPath();
      ctx.roundRect(c - .96, r - .96, 1.92, 1.92, .09);
      ctx.fill();
      ctx.stroke();
    }
    coloredPipes(ctx, background, 3);
    ctx.strokeStyle = pipeColors[3];
    ctx.lineWidth = .2;
    ctx.beginPath();
    ctx.moveTo(3.5, 5);
    const y = 4.5 - 3 * move;
    const radius = Math.min(.5, (y - 1.5) / 2);
    ctx.arcTo(3.5, y, 5.5, y, .5);
    ctx.arcTo(5.5, y, 5.5, 1.5, radius);
    ctx.arcTo(5.5, 1.5, 6, 1.5, radius);
    ctx.lineTo(6, 1.5);
    ctx.stroke();
    for (const [r, c] of legal) {
      dot(ctx, c, r, .154, 'white');
      dot(ctx, c, r, .11, flipGreen);
    }
    const caption = move === 0 ? '2 legal flips' : move < 1 ? 'One undroop' : 'New component · 7 legal flips';
    slide.querySelector('.sb-counter').textContent = 'w = 543821967  ·  ' + caption;
  });

  // Uniform domino tiling of the Aztec diamond of order m >= 1 as a 2m x 2m 0/1 matrix:
  // delslide and create from 2025-02-02-aztec-uniform-optimized.cpp with weights 1.
  function delslide(x) {
    const n = x.length;
    const a = Array.from({ length: n + 2 }, () => Array(n + 2).fill(0));
    x.forEach((row, i) => row.forEach((v, j) => { a[i+1][j+1] = v; }));
    for (let i = 0; i < n; i += 2) for (let j = 0; j < n; j += 2) {
      if (a[i][j] && a[i+1][j+1]) a[i][j] = a[i+1][j+1] = 0;
      else if (a[i][j+1] && a[i+1][j]) a[i][j+1] = a[i+1][j] = 0;
    }
    for (let i = 0; i < n + 2; i += 2) for (let j = 0; j < n + 2; j += 2) {
      [a[i][j], a[i+1][j+1]] = [a[i+1][j+1], a[i][j]];
      [a[i][j+1], a[i+1][j]] = [a[i+1][j], a[i][j+1]];
    }
    return a;
  }

  function create(a, random) {
    const n = a.length;
    const free = (i, j) => !a[i]?.[j];
    for (let i = 0; i < n; i += 2) for (let j = 0; j < n; j += 2) {
      if (free(i, j) && free(i+1, j) && free(i, j+1) && free(i+1, j+1)
        && free(i, j-1) && free(i+1, j-1) && free(i, j+2) && free(i+1, j+2)
        && free(i-1, j) && free(i-1, j+1) && free(i+2, j) && free(i+2, j+1)) {
        if (random() < .5) a[i][j] = a[i+1][j+1] = 1;
        else a[i+1][j] = a[i][j+1] = 1;
      }
    }
    return a;
  }

  function aztec(m, random = Math.random) {
    let a = create([[0, 0], [0, 0]], random);
    for (let k = 1; k < m; k++) a = create(delslide(a), random);
    return a;
  }

  // The ASM of size m+1 of the tiling has entries 1 - (dominoes around a vertex).
  // Its law is proportional to 2^(number of -1's), the beta = 1 weight of the BPD.
  function tilingToBoard(a) {
    const n = a.length / 2 + 1;
    const at = (i, j) => a[i]?.[j] || 0;
    const north = Array(n).fill(0);
    return Array.from({ length: n }, (_, i) => {
      let west = 0;
      return Array.from({ length: n }, (_, j) => {
        const entry = 1 - at(2*i-1, 2*j-1) - at(2*i-1, 2*j) - at(2*i, 2*j-1) - at(2*i, 2*j);
        const v = north[j] + 2 * (west + entry) + 4 * (north[j] + entry) + 8 * west;
        west += entry;
        north[j] += entry;
        return v;
      });
    });
  }

  // Labels of the pipes from the bottom to the right. Two labels that have already
  // crossed bounce at their next crossing, which is how w is read off.
  // visits[label] lists [row, column, tile, enters from the south, bounces].
  function readPermutation(board) {
    const n = board.length;
    const up = Array.from({ length: n }, (_, j) => j + 1);
    const visits = Array.from({ length: n + 1 }, () => []);
    const crossed = new Set(), repeated = [], w = [];
    for (let i = n - 1; i >= 0; i--) {
      let right = 0;
      for (let j = 0; j < n; j++) {
        const v = board[i][j];
        const pair = Math.min(up[j], right) * (n + 1) + Math.max(up[j], right);
        const bounce = v === tile['+'] && crossed.has(pair);
        if (v & 4) visits[up[j]].push([i, j, v, true, bounce]);
        if (v & 8) visits[right].push([i, j, v, false, bounce]);
        if (bounce) repeated.push([i, j]);
        if (v === tile['+']) crossed.add(pair);
        if (v === tile.r || v === tile.j || bounce) [up[j], right] = [right, up[j]];
      }
      w[i] = right;
    }
    return { w, repeated, visits };
  }

  function drawGrothendieck(canvas, board) {
    const n = board.length;
    const ctx = grid(canvas, n);
    const { repeated, visits } = readPermutation(board);
    ctx.lineWidth = .59;
    for (let label = 1; label <= n; label++) {
      ctx.strokeStyle = 'hsl(' + 300 * (label - 1) / (n - 1) + ', 80%, 42%)';
      ctx.beginPath();
      for (const [i, j, v, south, bounce] of visits[label]) {
        const north = south ? v !== tile.r && !bounce : v === tile.j || bounce;
        const x = north ? j + .5 : j + 1, y = north ? i : i + .5;
        if (south) ctx.moveTo(j + .5, i + 1);
        else ctx.moveTo(j, i + .5);
        if (v === tile.r || v === tile.j) ctx.arcTo(j + .5, i + .5, x, y, .5);
        else if (bounce) ctx.lineTo(j + .5, i + .5);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (const [i, j] of repeated) dot(ctx, j + .5, i + .5, .42, '#111');
  }

  // Drawn once at load, so that thumbnails and the print view have it too.
  const groth = document.getElementById('groth-beta');
  const resample = () => drawGrothendieck(groth.querySelector('canvas'), tilingToBoard(aztec(49)));
  resample();
  groth.querySelector('button').addEventListener('click', resample);
  groth.querySelector('button').addEventListener('keydown', event => {
    if (event.key === ' ') event.stopPropagation();
  });

  const layered = [1,3,2,7,6,5,4,17,16,15,14,13,12,11,10,9,8];
  const swapDelta = index => index === 7 ? 1 : index === 8 ? -1 : 0;
  register('counterexample', [950, 950], (slide, step, t) => {
    const ctx = grid(slide.querySelector('canvas'), 17);
    let offset = 0;
    for (const size of [1,2,4,10]) {
      ctx.fillStyle = '#36679a10';
      ctx.fillRect(offset, offset, size, size);
      offset += size;
    }
    // Right multiplication by s_7 swaps rows, left multiplication swaps columns.
    const rowProgress = step === 1 ? ease(t) : Number(step > 1);
    const colProgress = step === 2 ? ease(t) : 0;
    layered.forEach((col, i) => {
      const row = i + 1;
      const x = col - .5, y = row - .5;
      const dx = step >= 2 ? swapDelta(col) : 0;
      const dy = step >= 1 ? swapDelta(row) : 0;
      if (!dx && !dy) {
        dot(ctx, x, y, .32, navy);
        return;
      }
      dot(ctx, x, y, .32, '#a1aabb', true);
      dot(ctx, x + dx * colProgress, y + dy * rowProgress, .38, orange);
    });
  }, true); // Reveal the new value only when the dots have landed.

  // For -1 < beta < 1 the maximum is on the first branch of h (slide pp-asymptotics).
  function growth(beta) {
    if (beta <= -1) return 0;
    if (beta >= 1) return Math.log2(1 + beta) / 2;
    const x = 1 + beta;
    const squareLog = z => z * z * Math.log(z);
    function ratio(k) {
      const h = 2 * k * Math.log1p(Math.sqrt(x)) - k * k * Math.log(x) / 2
        + squareLog(k) - (squareLog(1+k) + squareLog(1-k)) / 2;
      return h / ((1 - k * k) * Math.LN2);
    }
    let lo = 0, hi = Math.min(Math.sqrt(x), 1 / Math.sqrt(x));
    for (let i = 0; i < 50; i++) {
      const l = (2*lo + hi) / 3, r = (lo + 2*hi) / 3;
      if (ratio(l) < ratio(r)) lo = l;
      else hi = r;
    }
    return ratio((lo + hi) / 2);
  }

  // Exact optimal blocks at 1 + beta = p/q > 0: optimal_blocks of _scripts/schubert-blocks.py
  // in BigInt. Self-contained, since a worker runs its source.
  function optimalBlocks(p, q, size) {
    const choose2 = m => m * (m - 1) / 2;
    const binomials = [[1n]];
    for (let n = 1; n < 2 * size; n++) {
      const last = binomials[n-1];
      binomials.push(Array.from({ length: n + 1 }, (_, j) => (last[j-1] || 0n) + (last[j] || 0n)));
    }
    const powers = [1n], numerators = [1n];
    for (let i = 1; i <= choose2(size); i++) powers.push(powers[i-1] * q);
    for (let i = 1; i < 2 * size; i++) numerators.push(numerators[i-1] * p);
    let previous = Array(2 * size + 1).fill(1n), row = [0n];
    for (let n = 1; n < 2 * size - 1; n++) {
      let sum = 0n;
      for (let j = 0; j < n; j++) {
        sum += binomials[n][j] * binomials[n][j+1] / BigInt(n) * numerators[j] * powers[n-1-j];
      }
      row.push(sum);
    }
    const scores = Array.from({ length: size + 1 }, (_, m) => powers[choose2(m)]);
    const blocks = Array.from({ length: size + 1 }, (_, m) => [m]);
    for (let k = 1; k < size; k++) {
      for (let n = 1; n <= size - k; n++) {
        const candidate = scores[k] * row[n] * powers[k + choose2(n)];
        if (candidate > scores[k+n]) {
          scores[k+n] = candidate;
          blocks[k+n] = [...blocks[k], n];
        }
      }
      const next = [0n];
      for (let n = 1; n < row.length - 2; n++) {
        next.push((row[n] * row[n+2] - row[n+1] * row[n+1]) / (p * q * previous[n+2]));
      }
      [previous, row] = [row, next];
    }
    return blocks[size];
  }

  // Precomputed by _scripts/schubert-blocks.py at beta = i/40, i = -40, ..., 120.
  const blocks = JSON.parse(document.getElementById('schubert-blocks').textContent);
  const constant = document.getElementById('pp-cL');
  const betaInput = constant.querySelector('.sb-beta input');
  let blocksWorker;

  // sizes is null while the blocks are being computed
  function drawConstant(slide, beta, sizes) {
    const plot = slide.querySelector('.sb-plot');
    // Original 1335 x 792 figure, axes calibrated at beta = 0, 3 and c = 0, 1.
    const x = 370.4 + beta * 283.45, y = 726.3 - growth(beta) * 590.5;
    const marker = plot.querySelector('circle'), line = plot.querySelector('line');
    marker.setAttribute('cx', x);
    marker.setAttribute('cy', y);
    line.setAttribute('x1', x);
    line.setAttribute('x2', x);
    line.setAttribute('y1', y);
    betaInput.value = String(beta).replace('-', '−');
    const label = slide.querySelector('.sb-sizes');
    if (!sizes) {
      label.textContent = 'computing…';
      return;
    }
    label.textContent = sizes.join(', ');
    if (beta === -1) label.innerHTML += ' as β → −1<br>At β = −1, all Υ<sub>w</sub> = 1';
    const canvas = slide.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const n = sizes.reduce((a,b) => a+b, 0);
    const scale = canvas.width / n;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, n, n);
    ctx.lineWidth = .27;
    ctx.strokeStyle = '#a1aabb';
    ctx.strokeRect(0, 0, n, n);
    let start = 0;
    for (const size of sizes) {
      ctx.fillStyle = '#e3eff9';
      ctx.fillRect(start, start, size, size);
      for (let i = 0; i < size; i++) {
        dot(ctx, start + size - i - .5, start + i + .5, .56, navy);
      }
      start += size;
    }
  }

  const stopConstant = register('pp-cL', [3200, 4700, 3200, 0], (slide, step, t) => {
    blocksWorker?.terminate();
    const frame = step === 0 ? 0 : step === 1 ? Math.round(40*t)
      : step === 2 ? 40 + Math.round(80*t) : step === 3 ? -Math.round(40*t) : -40;
    drawConstant(slide, frame / 40, blocks[frame + 40]);
  });

  // A typed beta, rounded to 4 decimals and kept in the range of the plot
  let betaBefore;
  betaInput.addEventListener('focus', () => {
    stopConstant();
    betaBefore = betaInput.value;
    betaInput.select();
  });
  betaInput.addEventListener('keydown', event => {
    if (event.key === 'Escape') betaInput.value = betaBefore;
  });
  // Enter leaves the field (talk/schubert/index.html), as a click elsewhere does
  betaInput.addEventListener('blur', () => {
    if (betaInput.value === betaBefore) return;
    const typed = betaInput.value.trim().replace('−', '-').replace(',', '.');
    if (!/^[-+]?(\d+\.?\d*|\.\d+)$/.test(typed)) {
      betaInput.value = betaBefore;
      return;
    }
    const numerator = Math.round(1e4 * Math.max(-1, Math.min(3, Number(typed)))) || 0;
    const beta = numerator / 1e4;
    blocksWorker?.terminate();
    if (numerator % 250 === 0) {
      drawConstant(constant, beta, blocks[numerator / 250 + 40]);
      return;
    }
    drawConstant(constant, beta, null);
    let p = 10000 + numerator, q = 10000;
    for (const d of [2, 5]) while (p % d === 0 && q % d === 0) { p /= d; q /= d; }
    const source = `onmessage = e => postMessage((${optimalBlocks})(...e.data));`;
    blocksWorker = new Worker(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })));
    blocksWorker.onmessage = event => drawConstant(constant, beta, event.data);
    blocksWorker.postMessage([BigInt(p), BigInt(q), 80]);
  });
});
