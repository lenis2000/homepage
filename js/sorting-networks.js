// Uniform random sorting networks. The Edelman–Greene convention here follows
// Angel, Holroyd, Romik and Virág, https://arxiv.org/abs/math/0609538.
const SortingNetworks = (() => {
  'use strict';

  // Greene–Nijenhuis–Wilf hook walks on the staircase (n−1,n−2,...,1).
  // Until a cell gets its final label, its entry indexes the active list.
  function staircase(n, random = Math.random, report) {
    const count = n * (n - 1) / 2;
    const Cell = n*n <= 0xffffffff ? Uint32Array : Float64Array;
    const Label = count <= 0x7fffffff ? Int32Array : Float64Array;
    const cells = new Cell(count), tableau = new Label(n * n);
    const rows = new Int32Array(n), cols = new Int32Array(n);
    let index = 0;
    for (let i = 0; i < n; i++) {
      rows[i] = cols[i] = n - 1 - i;
      for (let j = 0; j < rows[i]; j++) {
        const cell = i * n + j;
        cells[index] = cell;
        tableau[cell] = index++;
      }
    }
    const interval = Math.ceil(count/100);
    for (let k = count; k > 0; k--) {
      if (report && k % interval === 0) report('Hook walks', 1 - k/count);
      const start = cells[Math.floor(random(k) * k)];
      let i = Math.floor(start / n), j = start % n;
      for (;;) {
        const arm = rows[i] - j - 1;
        const length = arm + cols[j] - i - 1;
        if (!length) break;
        const step = 1 + Math.floor(random(length) * length);
        if (step <= arm) j += step;
        else i += step - arm;
      }
      const cell = i * n + j, last = cells[k - 1];
      cells[tableau[cell]] = last;
      tableau[last] = tableau[cell];
      tableau[cell] = k;
      rows[i]--;
      cols[j]--;
    }
    return tableau;
  }

  // Read the columns of successive maxima in reverse order. Each slide
  // leaves a new minimum at the origin. Using decreasing minima avoids
  // incrementing every entry after a slide. Swap indices are zero-based.
  function consumeTableau(n, T, report) {
    const total = n * (n - 1) / 2;
    // The parallel loop needs at least 128 slides per path and signed
    // 32-bit differences between labels, including the sentinel.
    if (n >= 130 && 2*total+1 <= 0x7fffffff) return batchedSlides(n, T, report);
    const Rank = n <= 65536 ? Uint16Array : Uint32Array;
    const swaps = new Rank(total);
    const interval = Math.ceil(total/100);
    // Consume the tableau in place. Only a corner can hold the maximum.
    for (let k = total; k > 0; k--) {
      if (report && k % interval === 0) report('Edelman–Greene', 1 - k/total);
      let cell = n - 2;
      while (cell < T.length && T[cell] !== k) cell += n - 1;
      if (cell >= T.length) throw new Error('Invalid staircase tableau');
      let column = cell % n;
      swaps[k - 1] = column;
      while (cell >= n && column) {
        const up = T[cell - n] > T[cell - 1];
        const next = up ? cell - n : cell - 1;
        if (!up) column--;
        T[cell] = T[next];
        cell = next;
      }
      const stride = column ? 1 : n;
      for (; cell; cell -= stride) T[cell] = T[cell - stride];
      T[0] = k - total;
    }
    return swaps;
  }

  function batchedSlides(n, T, report) {
    const total = n * (n - 1) / 2;
    const swaps = new Uint16Array(total);
    const cells = new Int32Array((n+16)**2);
    cells.fill(-total-1); // an absent neighbor is smaller than every real label

    // A slide visits each antidiagonal d = row+column exactly once. Pack
    // strips of 16 diagonals together. Shifting alternate rows centers the
    // two possible predecessors around the current cell in memory.
    function index(d, column) {
      const r = d & 15;
      return (d-r)*(n+16) + 16*(column+9-(r>>1)) + r;
    }
    for (let d = 0; d <= n-2; ++d) {
      for (let j = 0; j <= d; ++j) cells[index(d,j)] = T[(d-j)*n+j];
    }
    const boundary = index(16,0)-index(15,0);
    function offset(d) {
      return !(d&15) ? boundary : (d&1 ? 1 : -15);
    }
    function advance(p, stride) {
      const a = cells[p-stride-16], b = cells[p-stride];
      const mask = (b-a)>>31; // -1 if the left predecessor wins, 0 otherwise
      cells[p] = b+((a-b)&mask);
      return p-stride+16*mask;
    }

    // A corner label stays in that column until its turn. Record the
    // column in the output array as soon as a new label reaches the rim.
    const rim = index(n-2,0);
    for (let j = 0; j < n-1; j++) swaps[cells[rim+16*j]-1] = j;
    function begin(k, steps) {
      const j = swaps[k-1], start = rim+16*j;
      if (cells[start] !== k) throw new Error('Invalid staircase tableau');
      let p = start;
      for (let d = n-2; d > n-2-steps; d--) p = advance(p,offset(d));
      if (cells[start] > 0) swaps[cells[start]-1] = j;
      return p;
    }
    function finish(p, k, remaining) {
      for (let d = remaining; d > 0; d--) p = advance(p,offset(d));
      cells[p] = k-total;
    }

    // Start successive paths one strip apart. Each reads two cells on
    // the next diagonal, already updated by all earlier paths. The eight
    // independent loads per iteration hide the memory latency of long paths.
    let k = total, nextReport = total;
    for (; k >= 8; k -= 8) {
      if (report && k <= nextReport) {
        report('Edelman–Greene', 1-k/total);
        nextReport -= Math.ceil(total/100);
      }
      let p0 = begin(k,128), p1 = begin(k-1,112), p2 = begin(k-2,96), p3 = begin(k-3,80);
      let p4 = begin(k-4,64), p5 = begin(k-5,48), p6 = begin(k-6,32), p7 = begin(k-7,16);
      for (let d = n-2-128; d > 0; d--) {
        const s = offset(d);
        p0 = advance(p0,s);
        p1 = advance(p1,s);
        p2 = advance(p2,s);
        p3 = advance(p3,s);
        p4 = advance(p4,s);
        p5 = advance(p5,s);
        p6 = advance(p6,s);
        p7 = advance(p7,s);
      }
      finish(p0,k,0);
      finish(p1,k-1,16);
      finish(p2,k-2,32);
      finish(p3,k-3,48);
      finish(p4,k-4,64);
      finish(p5,k-5,80);
      finish(p6,k-6,96);
      finish(p7,k-7,112);
    }
    for (; k > 0; k--) finish(begin(k,n-2),k,0);
    return swaps;
  }

  function edelmanGreene(n, tableau) {
    return consumeTableau(n, tableau.slice());
  }

  // Each particle participates in exactly n−1 of the N swaps. Store only
  // those event times and positions, then interpolate during a swap.
  function scaled(rank, n) { return (2*rank + 1 - n)/n; }

  function position({times, ranks}, step) {
    let lo = 0, hi = times.length;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (times[mid] <= step) lo = mid;
      else hi = mid;
    }
    if (hi === times.length) return scaled(ranks[lo], times.length);
    const fraction = step - times[hi] + 1;
    const rank = fraction > 0 ? ranks[lo] + fraction * (ranks[hi] - ranks[lo]) : ranks[lo];
    return scaled(rank, times.length);
  }

  function projection({x, y}, time) {
    return x * Math.cos(Math.PI * time) + y * Math.sin(Math.PI * time);
  }

  // Over integer swap times the maximum absolute error occurs next to a
  // jump, or at an integer nearest an extremum of the sinusoid on a plateau.
  function largestMiss({tracks, total}) {
    let best = {particle: 0, step: 0, error: 0};
    tracks.forEach((track, particle) => {
      function check(step, value) {
        const error = Math.abs(value - projection(track, step / total));
        if (error > best.error) best = {particle, step, error};
      }
      for (let j = 1; j < track.times.length; j++) {
        check(track.times[j] - 1, scaled(track.ranks[j - 1], tracks.length));
        check(track.times[j], scaled(track.ranks[j], tracks.length));
      }
      const turn = (Math.atan2(track.y, track.x) / Math.PI + 1) % 1 * total;
      for (const step of [Math.floor(turn), Math.ceil(turn)]) {
        check(step, position(track, step));
      }
    });
    return best;
  }

  function sample(n, random, report) {
    if (!Number.isInteger(n) || n < 2) throw new RangeError('Choose at least two particles');
    if (!Number.isSafeInteger(n*n)) throw new RangeError('Too many cells for exact indexing');
    const swaps = consumeTableau(n, staircase(n, random, report), report);
    const total = swaps.length;
    if (report) report('Collecting trajectories', 0);
    // Store integer ranks instead of floating point positions. All the
    // tracks share two buffers, so a worker can transfer them without copies.
    const Time = total <= 0xffffffff ? Uint32Array : Float64Array;
    const Rank = swaps.constructor;
    const order = Rank.from({length:n}, (_, i) => i);
    const allTimes = new Time(n*n), allRanks = new Rank(n*n);
    const tracks = Array.from(order, i => {
      const times = allTimes.subarray(i*n, i*n+n), ranks = allRanks.subarray(i*n, i*n+n);
      ranks[0] = i;
      return {times, ranks, x:scaled(i,n), y:0};
    });
    const counts = new Rank(n);
    function move(particle, rank, step) {
      order[rank] = particle;
      const j = ++counts[particle];
      tracks[particle].times[j] = step;
      tracks[particle].ranks[j] = rank;
    }
    for (let j = 0; j < total; j++) {
      const i = swaps[j], a = order[i], b = order[i + 1];
      move(a, i + 1, j + 1);
      move(b, i, j + 1);
    }
    for (const track of tracks) track.y = position(track, total / 2);
    return {n, total, swaps, tracks};
  }

  return {sample, staircase, edelmanGreene, scaled, position, projection, largestMiss};
})();

if (typeof module !== 'undefined' && module.exports) module.exports = SortingNetworks;

// The page loads this same file as a dedicated worker for sampling. A
// cancelled request can be terminated even in the middle of a long slide.
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = ({data:n}) => {
    const report = (label, fraction) => self.postMessage({status:label +
      (fraction ? ' ' + Math.floor(100*fraction) + '%' : '…')});
    try {
      const result = SortingNetworks.sample(n, Math.random, report);
      report('Finding the largest miss', 0);
      result.miss = SortingNetworks.largestMiss(result);
      const first = result.tracks[0];
      self.postMessage({result}, [result.swaps.buffer, first.times.buffer, first.ranks.buffer]);
    } catch (error) {
      self.postMessage({error:error.message});
    }
  };
}

if (typeof document !== 'undefined') (() => {
  'use strict';
  const root = document.getElementById('sorting-networks');
  if (!root) return;
  const el = id => root.querySelector('#sn-' + id);
  const {sample, scaled, position, projection, largestMiss} = SortingNetworks;
  const workerURL = document.currentScript.src;
  const canvas = el('view'), ctx = canvas.getContext('2d');
  const backing = document.createElement('canvas'), bg = backing.getContext('2d');
  let network, selected, step, animation, lastFrame, frame, colors, gain;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const number = x => (Math.abs(x) < 0.0005 ? 0 : x).toFixed(3).replace('-', '−');
  const time = () => step / network.total;

  function stroke(c, color, width = 1, dash = []) {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.setLineDash(dash);
    c.stroke();
    c.setLineDash([]);
  }
  function line(c, x, y, u, v, color, width, dash) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    stroke(c, color, width, dash);
  }
  function circle(c, x, y, radius, fill, border) {
    c.beginPath();
    c.arc(x, y, radius, 0, 2*Math.PI);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (border) stroke(c, border, 1.8);
  }
  function label(c, text, x, y, align = 'center', color = colors.ink) {
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(text, x, y);
  }

  // Keep the projection, actual rank and trajectory plot on the same
  // vertical scale. On narrow screens the time plot moves below the disk.
  function layout() {
    const width = canvas.getBoundingClientRect().width, stacked = width < 580;
    const r = Math.min(stacked ? 114 : 195, width * (stacked ? 0.31 : 0.202));
    const dx = stacked ? (width - 58) / 2 : r + 10, dy = r + 28;
    const predicted = dx + r + 18, actual = predicted + 24;
    const left = stacked ? 28 : actual + 36, right = width - 12;
    const top = stacked ? 2*r + 61 : 28;
    const bottom = top + (stacked ? Math.min(198, width*0.49) : 2*r);
    const errorY = bottom + (stacked ? 66 : 82), errorR = stacked ? 31 : 45;
    const height = errorY + errorR + 23;
    const extent = network.tracks.reduce((r,t) => Math.max(r, Math.hypot(t.x,t.y)), 1);
    const disk = r / extent;
    const xPlot = t => left + (right - left) * t;
    const yPlot = p => (top + bottom) / 2 - p * (bottom - top) / (2 * extent);
    frame = {width, height, stacked, dx, dy, disk, predicted, actual, top, bottom,
      left, right, errorY, errorR, xPlot, yPlot};
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.style.height = height + 'px';
    canvas.width = backing.width = Math.round(width * dpr);
    canvas.height = backing.height = Math.round(height * dpr);
    for (const c of [ctx, bg]) {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.font = '14px "franklingothic-book", Arial, sans-serif';
      c.lineJoin = c.lineCap = 'round';
    }
    const style = getComputedStyle(root);
    const css = name => style.getPropertyValue('--' + name).trim();
    const dark = document.documentElement.dataset.theme === 'dark';
    colors = {paper:css('lab-paper'), ink:css('lab-ink'), rule:css('lab-rule'),
      actual:css('sn-actual'), predicted:css('sn-prediction'), error:css('sn-error'),
      particles:network.tracks.map(t => 'hsl(' + (150 - t.x*101) + ',68%,' + (dark ? '67%' : '37%') + ')')};
    background();
  }

  function trace(track, overview = false) {
    const {xPlot, yPlot, right, left} = frame;
    const {times, ranks} = track;
    bg.beginPath();
    bg.moveTo(xPlot(0), yPlot(track.x));
    const pixels = Math.ceil(right - left);
    if (overview && times.length > pixels) {
      for (let j = 1; j <= pixels; j++) {
        bg.lineTo(xPlot(j/pixels), yPlot(position(track, j/pixels*network.total)));
      }
      return;
    }
    for (let j = 1; j < times.length; j++) {
      bg.lineTo(xPlot((times[j] - 1) / network.total), yPlot(scaled(ranks[j - 1], network.n)));
      bg.lineTo(xPlot(times[j] / network.total), yPlot(scaled(ranks[j], network.n)));
    }
    bg.lineTo(xPlot(1), yPlot(-track.x));
  }

  function errorPlot(track) {
    const {left, right, xPlot, errorY, errorR} = frame;
    // Include both ends of every swap even at subpixel resolution.
    const samples = Math.ceil((right - left) * 2);
    const times = Array.from({length:samples+1}, (_,i) => i/samples);
    for (const k of track.times) if (k) times.push((k-1)/network.total, k/network.total);
    times.sort((a,b) => a-b);
    const errors = times.map(t => position(track, t*network.total) - projection(track, t));
    const peak = errors.reduce((max,e) => Math.max(max, Math.abs(e)), 0);
    gain = +el('gain').value || (peak ? 0.95 / peak : 1);
    const clipped = gain * peak > 1;
    label(bg, 'Error ×' + (+gain.toFixed(1)) + (clipped ? ' (clipped)' : ''),
      left, errorY - errorR - 10, 'left', colors.error);
    line(bg, left, errorY, right, errorY, colors.ink);
    label(bg, '0', left - 8, errorY + 4, 'right');
    bg.save();
    bg.beginPath();
    bg.rect(left - 1, errorY - errorR, right - left + 2, 2*errorR);
    bg.clip();
    bg.beginPath();
    times.forEach((t,i) => bg.lineTo(xPlot(t), errorY - errors[i]*gain*errorR));
    stroke(bg, colors.error, 1.65);
    bg.restore();
  }

  // Rasterize the full network once per selection. Playback then costs
  // one disk rotation and one position query per particle per frame.
  function background() {
    const {width, height, stacked, dx, dy, disk, predicted, actual, left, right,
      top, bottom, errorY, errorR, xPlot, yPlot} = frame;
    bg.fillStyle = colors.paper;
    bg.fillRect(0, 0, width, height);
    label(bg, 'Rotating disk', dx, 15);
    label(bg, 'Trajectories', (left + right)/2, top - 13);
    circle(bg, dx, dy, disk, null, colors.rule);
    for (const x of [predicted, actual]) line(bg, x, dy-disk, x, dy+disk, colors.rule);
    circle(bg, predicted, 11, 4, colors.paper, colors.predicted);
    circle(bg, actual, 11, 4, colors.actual);
    for (const v of [-1,0,1]) {
      label(bg, String(v).replace('-', '−'), left-8, yPlot(v)+4, 'right');
      line(bg, left, yPlot(v), right, yPlot(v), colors.rule);
    }
    for (const t of [0,0.5,1]) {
      line(bg, xPlot(t), top, xPlot(t), bottom, colors.rule);
      line(bg, xPlot(t), errorY-errorR, xPlot(t), errorY+errorR, colors.rule);
      label(bg, t === 0.5 ? '½' : String(t), xPlot(t), height-5);
    }
    const rows = Math.min(network.n, Math.ceil(bottom-top));
    el('dense').hidden = !el('others').checked || (rows === network.n && network.n <= right-left);
    if (el('others').checked) {
      bg.globalAlpha = clamp(23/rows, 0.075, 0.42);
      for (let j = 0; j < rows; j++) {
        const i = Math.floor((j + 0.5)*network.n/rows);
        if (i === selected) continue;
        trace(network.tracks[i], true);
        stroke(bg, colors.particles[i], 1);
      }
      bg.globalAlpha = 1;
    }
    const track = network.tracks[selected];
    trace(track);
    stroke(bg, colors.paper, 4);
    stroke(bg, colors.actual, 2.1);
    bg.beginPath();
    for (let j = 0; j <= 250; j++) bg.lineTo(xPlot(j/250), yPlot(projection(track, j/250)));
    stroke(bg, colors.paper, 4.5, [7,4]);
    stroke(bg, colors.predicted, 2.5, [7,4]);
    errorPlot(track);
    if (!stacked) {
      label(bg, 'Particle ' + (selected + 1), dx, errorY - 27);
      label(bg, 'Start   ' + number(track.x), dx, errorY - 2);
      label(bg, 'Halfway   ' + number(track.y), dx, errorY + 20);
    }
    paint();
  }

  function paint() {
    const {width, height, dx, dy, disk, predicted, actual, top, bottom, errorY, errorR, xPlot, yPlot} = frame;
    ctx.drawImage(backing, 0, 0, width, height);
    const t = time(), cos = Math.cos(Math.PI*t), sin = Math.sin(Math.PI*t);
    const track = network.tracks[selected], x = xPlot(t);
    const a = position(track, step), p = projection(track, t);
    const u = dx + disk * (track.y*cos - track.x*sin), v = dy - disk*p;
    for (const [sx, sy] of [[cos,-sin], [sin,cos]]) {
      line(ctx, dx - disk*sx, dy - disk*sy, dx + disk*sx, dy + disk*sy, colors.rule);
    }
    const size = clamp(disk / Math.sqrt(network.n) * 0.27, 1.6, 5);
    network.tracks.forEach((particle, i) => {
      const y = dy - disk * (particle.x*cos + particle.y*sin);
      const color = colors.particles[i];
      circle(ctx, dx + disk * (particle.y*cos - particle.x*sin), y, size, color);
      circle(ctx, predicted, y, Math.min(size,2.5), color);
      circle(ctx, actual, dy - disk*position(particle,step), Math.min(size,2.5), color);
    });
    line(ctx, u, v, predicted, v, colors.predicted, 1.6, [5,3]);
    line(ctx, predicted, v, actual, dy-disk*a, colors.error, 2);
    line(ctx, x, top, x, bottom, colors.ink, 1, [2,4]);
    line(ctx, x, errorY-errorR, x, errorY+errorR, colors.ink, 1, [2,4]);
    circle(ctx, u, v, 6, colors.predicted, colors.paper);
    circle(ctx, predicted, v, 5, colors.paper, colors.predicted);
    circle(ctx, actual, dy-disk*a, 5, colors.actual, colors.paper);
    circle(ctx, x, yPlot(a), 5, colors.actual, colors.paper);
    circle(ctx, x, yPlot(p), 6, null, colors.predicted);
    if (Math.abs((a-p)*gain) <= 1) circle(ctx, x, errorY-(a-p)*gain*errorR, 4, colors.error, colors.paper);
    el('time').value = Math.round(step*2);
    el('clock').value = t.toFixed(3);
    el('time').setAttribute('aria-valuetext', 'Time ' + t.toFixed(3));
    el('step').value = Math.floor(step) + ' / ' + network.total;
    el('pos').value = number(a);
    el('proj').value = number(p);
    el('residual').value = number(a-p);
    el('prev').disabled = step <= 0;
    el('next').disabled = step >= network.total;
    if (!animation) {
      el('status').textContent = 'Particle ' + (selected+1) + ' at time ' + t.toFixed(3) +
        ', actual ' + number(a) + ', projection ' + number(p) + ', error ' + number(a-p);
    }
  }

  function pause() {
    cancelAnimationFrame(animation);
    animation = 0;
    el('play').textContent = 'Play';
    el('play').setAttribute('aria-label', 'Play');
  }
  function tick(now) {
    step = Math.min(network.total, step + (now-lastFrame)*network.total*(+el('speed').value)/12000);
    lastFrame = now;
    if (step >= network.total) pause();
    else animation = requestAnimationFrame(tick);
    paint();
  }
  function play() {
    if (animation) {
      pause();
      paint();
      return;
    }
    if (step >= network.total) step = 0;
    el('play').textContent = 'Pause';
    el('play').setAttribute('aria-label', 'Pause');
    lastFrame = performance.now();
    animation = requestAnimationFrame(tick);
  }
  function seek(value) {
    pause();
    step = clamp(value, 0, network.total);
    paint();
  }
  function choose(index) {
    selected = index;
    el('particle').value = el('label').value = index + 1;
    background();
  }
  function install(result) {
    pause();
    const n = result.n;
    el('n').value = n;
    const previous = network;
    network = result;
    step = Math.round(network.total * 0.28);
    selected = previous ? Math.min(selected, n-1) : Math.floor(n/4);
    el('particle').max = n;
    el('particle').value = el('label').value = selected + 1;
    el('time').max = network.total * 2;
    layout();
  }
  let worker;
  function stopWorker(message = '') {
    if (worker) worker.terminate();
    worker = null;
    el('sample').disabled = false;
    el('work').hidden = !message;
    el('progress').textContent = message;
    el('cancel').hidden = true;
  }
  function generate() {
    if (!el('n').reportValidity()) return;
    const n = +el('n').value;
    pause();
    stopWorker('Sampling ' + n + ' particles…');
    el('sample').disabled = true;
    el('cancel').hidden = false;
    try {
      const job = worker = new Worker(workerURL);
      job.onmessage = ({data}) => {
        if (job !== worker) return;
        if (data.status) el('progress').textContent = data.status;
        else if (data.error) stopWorker('Sampling failed. ' + data.error);
        else {
          stopWorker();
          install(data.result);
        }
      };
      job.onerror = () => {
        if (job === worker) stopWorker('Sampling stopped. Try a smaller network.');
      };
      job.postMessage(n);
    } catch (error) {
      stopWorker('Cannot start the sampler. ' + error.message);
    }
  }
  canvas.onclick = event => {
    const {dx, dy, disk, predicted, actual, left, right, top, bottom, yPlot} = frame;
    const {offsetX:x, offsetY:y} = event;
    const chart = x >= left && x <= right && y >= top;
    if (chart) {
      pause();
      step = network.total * (x-left)/(right-left);
      if (y > bottom) return paint();
    } else if (y > dy + disk + 20 || x > actual + 12) return;
    const cos = Math.cos(Math.PI*time()), sin = Math.sin(Math.PI*time());
    let best = Infinity, nearest = selected;
    network.tracks.forEach((track,i) => {
      const p = projection(track,time()), a = position(track,step);
      const distance = chart ? Math.abs(y-yPlot(a)) :
        x >= actual - 12 ? Math.abs(y-dy+disk*a) :
        x >= predicted - 9 ? Math.abs(y-dy+disk*p) :
        Math.hypot(x-dx-disk*(track.y*cos-track.x*sin), y-dy+disk*p);
      if (distance < best) { best = distance; nearest = i; }
    });
    choose(nearest);
  };
  el('play').onclick = play;
  el('sample').onclick = generate;
  el('n').onchange = generate;
  el('cancel').onclick = () => stopWorker('Cancelled. Showing ' + network.n + ' particles.');
  el('prev').onclick = () => seek(Math.ceil(step)-1);
  el('next').onclick = () => seek(Math.floor(step)+1);
  el('half').onclick = () => seek(network.total/2);
  el('time').oninput = e => seek(+e.target.value/2);
  el('particle').oninput = e => choose(+e.target.value-1);
  el('gain').onchange = el('others').onchange = background;
  el('miss').onclick = () => {
    pause();
    const miss = network.miss || largestMiss(network);
    step = miss.step;
    choose(miss.particle);
  };
  function save(blob, extension, n = network.n) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'sorting-network-' + n + '.' + extension;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  el('png').onclick = () => canvas.toBlob(blob => save(blob, 'png'));
  el('csv').onclick = async () => {
    const {swaps, n} = network;
    const chunks = ['step,left_rank,right_rank\n'];
    const button = el('csv');
    button.disabled = true;
    try {
      // Bound temporary string storage and yield between chunks so that
      // even a network with millions of swaps can be exported.
      const batch = 32768;
      for (let start = 0; start < swaps.length; start += batch) {
        const lines = [];
        for (let i = start; i < Math.min(swaps.length, start + batch); i++) {
          lines.push((i+1) + ',' + (swaps[i]+1) + ',' + (swaps[i]+2) + '\n');
        }
        chunks.push(new Blob([lines.join('')]));
        if (start + batch < swaps.length) {
          button.textContent = Math.floor(100*(start+batch)/swaps.length) + '%';
          await new Promise(resolve => setTimeout(resolve, 0));
        }
      }
      save(new Blob(chunks, {type:'text/csv'}), 'csv', n);
    } finally {
      button.disabled = false;
      button.textContent = 'Swaps CSV';
    }
  };
  document.addEventListener('keydown', e => {
    if (worker && e.key === 'Escape') return el('cancel').click();
    if (e.altKey || e.metaKey || e.ctrlKey || e.target.matches('input,select,textarea')) return;
    const id = {p:'play', h:'half', s:'sample', arrowleft:'prev', arrowright:'next'}[e.key.toLowerCase()];
    if (!id) return;
    e.preventDefault();
    el(id).click();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  root.querySelectorAll('output').forEach(output => output.setAttribute('aria-live','off'));
  // Show the starting example immediately. User-requested samples run
  // independently, leaving the existing network interactive until ready.
  install(sample(+el('n').defaultValue));
  new ResizeObserver(layout).observe(canvas.parentElement);
  new MutationObserver(layout).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
})();
