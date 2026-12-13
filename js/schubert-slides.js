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

  function pipes(ctx, board) {
    ctx.beginPath();
    board.forEach((row, y) => row.forEach((v, x) => {
      if ((v & 5) === 5) {
        ctx.moveTo(x + .5, y);
        ctx.lineTo(x + .5, y + 1);
      }
      if ((v & 10) === 10) {
        ctx.moveTo(x, y + .5);
        ctx.lineTo(x + 1, y + .5);
      }
      if (v === tile.r) {
        ctx.moveTo(x + .5, y + 1);
        ctx.arcTo(x + .5, y + .5, x + 1, y + .5, .5);
      }
      if (v === tile.j) {
        ctx.moveTo(x, y + .5);
        ctx.arcTo(x + .5, y + .5, x + .5, y, .5);
      }
    }));
    ctx.lineWidth = .12;
    ctx.strokeStyle = navy;
    ctx.stroke();
  }

  register('local-flips', [8800, null], (slide, step, t) => {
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
    pipes(ctx, boards[index]);
    slide.querySelector('.sb-counter span').textContent = t < 1
      ? 'Distinct configurations: ' + visited + ' / 16'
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
    pipes(ctx, background);
    ctx.strokeStyle = '#d05b00';
    ctx.lineWidth = .15;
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

  // For 0 <= beta < 1 the maximum is on the first branch of h (slide 24).
  function growth(beta) {
    if (beta >= 1) return Math.log2(1 + beta) / 2;
    const x = 1 + beta;
    const squareLog = z => z * z * Math.log(z);
    function ratio(k) {
      const h = 2 * k * Math.log1p(Math.sqrt(x)) - k * k * Math.log(x) / 2
        + squareLog(k) - (squareLog(1+k) + squareLog(1-k)) / 2;
      return h / ((1 - k * k) * Math.LN2);
    }
    let lo = 0, hi = 1 / Math.sqrt(x);
    for (let i = 0; i < 50; i++) {
      const l = (2*lo + hi) / 3, r = (lo + 2*hi) / 3;
      if (ratio(l) < ratio(r)) lo = l;
      else hi = r;
    }
    return ratio((lo + hi) / 2);
  }

  // Precomputed by _scripts/schubert-blocks.py at beta = i/40.
  const blocks = JSON.parse(document.getElementById('schubert-blocks').textContent);
  register('pp-cL', [3200, 4700, 0], (slide, step, t) => {
    const frame = step === 0 ? 0 : step === 1 ? Math.round(40*t)
      : step === 2 ? 40 + Math.round(80*t) : 120;
    const beta = frame / 40;
    const sizes = blocks[frame];
    const plot = slide.querySelector('.sb-plot');
    // Original 1335 x 792 figure, axes calibrated at beta = 0, 3 and c = 0, 1.
    const x = 370.4 + beta * 283.45, y = 726.3 - growth(beta) * 590.5;
    const marker = plot.querySelector('circle'), line = plot.querySelector('line');
    marker.setAttribute('cx', x);
    marker.setAttribute('cy', y);
    line.setAttribute('x1', x);
    line.setAttribute('x2', x);
    line.setAttribute('y1', y);
    slide.querySelector('.sb-beta').textContent = 'β = ' + Number(beta.toFixed(3));
    slide.querySelector('.sb-sizes').textContent = sizes.join(', ');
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
  });
});
