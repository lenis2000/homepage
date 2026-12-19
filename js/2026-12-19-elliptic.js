// Dan Betea, arXiv:1110.4176, section 5.2. Coordinates are (t,x).
function ellipticPaths(options, random = Math.random, onStep) {
  const {a: N, b, c, p, q, v1, v2, mode} = options;
  const T = b + c;
  const unit = mode === 'unit';
  const error = 'A split ratio is singular or nonpositive. Try a preset.';
  // On the circle use turns. The phases of 1-z cancel against the
  // prefactor q in the ratio, leaving signed sines and positive pairs.
  // On the real axis reduce z by theta(p z) = -theta(z)/z.
  function theta(k, v) {
    const u = v + k * q;
    const sin = Math.sin(Math.PI * u);
    let z = unit ? 0 : v * q ** k;
    let sign = 1, log = 0;
    if (!unit && p) {
      if (!Number.isFinite(z) || !z) return null;
      while (Math.abs(z) > 1) {
        log += Math.log(Math.abs(z));
        sign *= -Math.sign(z);
        z *= p;
      }
      while (Math.abs(z) < p) {
        z /= p;
        log -= Math.log(Math.abs(z));
        sign *= -Math.sign(z);
      }
    }
    const first = unit ? 2 * sin : 1 - z;
    if (Math.abs(first) < 1e-13 || (!unit && !z)) return null;
    sign *= Math.sign(first);
    log += Math.log(Math.abs(first));
    for (let r = p; r > 0; r *= p) {
      const pair = unit ? (1-r)**2 + 4*r*sin*sin : (1-r*z)*(1-r/z);
      if (pair < 1e-13) return null;
      log += Math.log(pair);
      if (r < 1e-17 * (unit ? 1 : Math.min(Math.abs(z), 1/Math.abs(z)))) break;
    }
    if (!Number.isFinite(log)) return null;
    return {sign, log};
  }
  if (!(p >= 0 && p <= 0.95) || (!unit && !(q > 0))) throw Error(error);
  // Only linearly many exponents occur across all the split ratios.
  // Zero signs mark singular entries. Reject them only when actually used.
  function table(v, lo, hi) {
    const sign = new Int8Array(hi-lo+1), log = new Float64Array(hi-lo+1);
    for (let k = lo; k <= hi; k++) {
      const value = theta(k,v);
      if (value) {
        sign[k-lo] = value.sign;
        log[k-lo] = value.log;
      }
    }
    const uniform = sign[0] !== 0 && sign.every(x => x === sign[0]);
    return {sign, log, lo, uniform};
  }
  // max(0,t+s+2-T) <= x < N+min(t,s) for every non-forced split.
  const f = table(unit ? 0 : 1, 1, N+T-2);
  const g = table(v1, 2-2*T-c, N-1-c);
  const h = table(v2, 1, N+T+c-1);
  const d = table(unit ? v1 + v2 : v1 * v2, 1-T, 2*N-1);
  const logQ = unit ? 0 : Math.log(q);
  // Each family occurs an even number of times, so constant signs cancel.
  const positive = f.uniform && g.uniform && h.uniform && d.uniform;
  function ratio(x, t, s) {
    // The B,C,F backward kernel decreases S, sending (v1,v2) to
    // (v1/q,q*v2) in canonical coordinates. Inputs describe the final box.
    const shift = c-s-1;
    const A = x-t-s+T-1-f.lo, B = x-t-T-1-shift-g.lo, C = x+t+1+shift-h.lo;
    const D = x-t-s-1-d.lo, E = 2*x-t-s+1-d.lo;
    const F = x+1-f.lo, G = x-2*t-s-1-shift-g.lo, H = x-s+T+1+shift-h.lo;
    const I = x-T+1-d.lo, J = 2*x-t-s-1-d.lo;
    if (!positive && f.sign[A]*g.sign[B]*h.sign[C]*d.sign[D]*d.sign[E]*
        f.sign[F]*g.sign[G]*h.sign[H]*d.sign[I]*d.sign[J] !== 1)
      throw Error(error);
    return logQ + f.log[A]+g.log[B]+h.log[C]+d.log[D]+d.log[E]
      - f.log[F]-g.log[G]-h.log[H]-d.log[I]-d.log[J];
  }

  const initial = Int32Array.from({length:N}, (_,i) => i);
  const rows = Array.from({length:T+1}, () => initial.slice());
  const weights = new Float64Array(N+1);
  const masses = new Float64Array(N+1);
  const ratios = new Float64Array(N+c);
  const {r,u,v} = sliderRegion(options).read(options);
  const guided = r > 0 && r < 1 && u > 0 && v > 0 && u+v < 1;
  onStep?.(0, rows);
  for (let s = 0; s < c; s++) {
    for (let t = 0; t < T; t++) {
      // Outside the guaranteed positive region, check even unseen splits.
      const floor = t+s+1-T;
      if (!guided) {
        for (let x = Math.max(0, floor+1); x < N+Math.min(t,s); x++)
          ratios[x] = ratio(x,t,s);
      }
      const X = rows[t+1], Y = rows[t]; // overwrite X with Z in place
      for (let i = 0; i < N;) {
        if (X[i] !== Y[i]) {
          X[i] = Math.max(X[i], Y[i]);
          i++;
          continue;
        }
        const k = X[i];
        let n = 1;
        while (i+n < N && X[i+n] === k+n && Y[i+n] === k+n) n++;
        // At the lower boundary theta(1)=0 forces the whole block up.
        let split = 0;
        if (k !== floor) {
          let peak = 0, total = 0;
          if (n === 1) {
            // The larger of the two rescaled masses is exactly one.
            const first = guided ? ratio(k,t,s) : ratios[k];
            weights[1] = first;
            peak = Math.max(0,first);
            const smaller = Math.exp(-Math.abs(first));
            masses[0] = first > 0 ? smaller : 1;
            total = 1 + smaller;
          } else {
            for (let j = 1; j <= n; j++) {
              const x = k+j-1;
              weights[j] = weights[j-1] + (guided ? ratio(x,t,s) : ratios[x]);
              peak = Math.max(peak, weights[j]);
            }
            for (let j = 0; j <= n; j++) {
              masses[j] = Math.exp(weights[j]-peak);
              total += masses[j];
            }
          }
          let r = random(weights, n, peak, total) * total;
          while (split < n && (r -= masses[split]) >= 0) split++;
        }
        for (let j = split; j < n; j++) X[i+j]++;
        i += n;
      }
    }
    onStep?.(s+1, rows);
  }
  return rows;
}

// One bit per path segment per step, about 250 MB at 1000 × 1000 × 1000.
function growth(options, progress) {
  const {a,b,c} = options;
  const T = b+c;
  const jumps = new Uint8Array(Math.ceil(a*T*(c+1)/8));
  ellipticPaths(options, Math.random, (s, rows) => {
    let at = s*a*T;
    for (let t = 0; t < T; t++) {
      const from = rows[t], to = rows[t+1];
      for (let i = 0; i < a; i++, at++)
        jumps[at >> 3] |= (to[i]-from[i]) << (at & 7);
    }
    if (s % 10 === 0) progress?.(s);
  });
  return jumps;
}

if (typeof WorkerGlobalScope !== 'undefined') {
  self.onmessage = ({data}) => {
    try {
      const jumps = growth(data, step => self.postMessage({step}));
      self.postMessage({jumps}, [jumps.buffer]);
    } catch (err) {
      self.postMessage({error:err.message});
    }
  };
}

// A sufficient positive region, smaller than the domain allowed by direct
// entry. For turns require v1 > A*q, v2 > -q, v1+v2 < 1-(2a-1)*q.
// For real inputs put y=-M log(q), M bounding all theta exponents.
// Require y < log(v2) < -log(v1)-y < R-2y, where R <= -log(p).
// In either triangle u and v are fractions of the remaining interval.
function sliderRegion({a,b,c,mode,p}) {
  const A = 2*(b+c)+c-2, D = A+2*a-2;
  const M = 2*(a+b+c)+c, R = -Math.log(Math.max(p,1e-12));
  const unit = mode === 'unit';
  return {
    read({q,v1,v2}) {
      if (unit) {
        const r = D*q;
        return {r, u:(v1-A*q)/(1-r), v:(v2+q)/(1-r)};
      }
      const y = -M*Math.log(q), gap = R-3*y;
      return {r:1-Math.cbrt(3*y/R), u:(Math.log(v1)+R-y)/gap, v:(Math.log(v2)-y)/gap};
    },
    values({r,u,v}) {
      if (unit) {
        const q = r/D;
        return {q, v1:A*q+u*(1-r), v2:-q+v*(1-r)};
      }
      const y = R*(1-r)**3/3, gap = R-3*y;
      return {q:Math.exp(-y/M), v1:Math.exp(y-R+u*gap), v2:Math.exp(y+v*gap)};
    }
  };
}

function visitTiles({a,b,c,jumps}, s, tile) {
  const T = b+c;
  const positions = Int32Array.from({length:a}, (_,i) => i);
  let at = s*a*T;
  for (let t = 0; t < T; t++) {
    let i = 0;
    for (let x = Math.max(0,t+s-T); x < a+Math.min(t,s); x++) {
      const rises = x-i;
      if (positions[i] === x) {
        const jump = (jumps[at >> 3] >> (at & 7)) & 1;
        at++;
        tile(jump,t-rises,rises,i);
        positions[i++] += jump;
      } else {
        tile(2,t-rises-1,rises,i);
      }
    }
  }
}

if (typeof module !== 'undefined') {
  module.exports = ellipticPaths;
  Object.assign(module.exports, {growth, sliderRegion, visitTiles});
}

if (typeof document !== 'undefined') {
  const root = document.querySelector('#elliptic');
  const form = root.querySelector('form'), fields = form.elements;
  const canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
  const message = root.querySelector('[role=alert]');
  const caption = root.querySelector('figcaption');
  const timeline = root.querySelector('[name=step]');
  const play = root.querySelector('[name=play]');
  const start = root.querySelector('[name=start]');
  const view = root.querySelector('.surface');
  const flat = root.querySelector('[name=flat]');
  const solid = root.querySelector('[name=solid]');
  const projection = root.querySelector('[name=projection]');
  const camera = root.querySelector('[name=camera]');
  const figure = root.querySelector('figure');
  const help = root.querySelector('dialog');
  const fullscreen = root.querySelector('[name=fullscreen]');
  const permutations = [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
  let permutation = 0;
  let surface, is3D = false, unavailable = false;
  const status = root.querySelector('output');
  const scriptURL = document.currentScript.src;
  let current, count = 0, timer, worker, pending, playback, linked, revision = 0;
  ColorSchemes.forEach(({name}, i) => fields.palette.add(new Option(name, i)));

  function preset() {
    const key = fields.preset.value;
    if (key === 'custom' || !['a','b','c'].every(k => fields[k].validity.valid)) return;
    const T = +fields.b.value + +fields.c.value;
    // Leave room for the backward shifts and avoid exact theta zeros.
    const extra = +fields.c.value - 1;
    const margin = key === 'border' ? 0.0001 : 0.05;
    const q = 1 / (2*(T + +fields.a.value) + extra - 3 + 4*margin);
    const params = key === 'real'
      ? {mode:'real', p:1e-7, q:0.999999995, v1:0.0000214, v2:1.00675}
      : {mode:'unit', p:{wide:0.00186743, thin:0.2, border:0.00186743, zero:0}[key],
        q, v1:(2*T+extra-1+margin)*q, v2:(margin-1)*q};
    for (const [k,v] of Object.entries(params)) fields[k].value = v;
  }

  function tileColors() {
    const palette = ColorSchemes[fields.palette.value].colors;
    return permutations[permutation].map(i => palette[i]);
  }

  // A camera change reuses the current sample and any uploaded GPU geometry.
  const viewport = ellipticViewport(root.querySelector('.viewport'), () => {
    if (current && !is3D) canvas.hidden ? surface.resize() : planar();
  });
  new ResizeObserver(() => {
    if (current && !canvas.hidden) planar();
  }).observe(canvas);

  function planar() {
    const {a} = current, c = timeline.valueAsNumber, b = current.b+current.c-c;
    const colors = tileColors(), edges = fields.edges.value;
    const dx = Math.sqrt(3)/2, width = (b+c)*dx, height = a+(b+c)/2;
    const w = canvas.clientWidth*2, h = canvas.clientHeight*2;
    if (!w || !h) return;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const box = viewport.frame();
    const scale = w/(box.right-box.left), scaleY = h/(box.top-box.bottom);
    const centerX = width/2+box.x, centerY = (height-b)/2+box.y;
    ctx.resetTransform();
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(scale,0,0,-scaleY,w/2-centerX*scale,h/2+centerY*scaleY);
    const strength = {auto:Math.min(0.55,scale/26), fine:0.23, bold:0.8, off:0}[edges];
    ctx.lineWidth = strength ? Math.max(1/scale,edges === 'bold' ? 0.065 : 0.025) : 1/scale;
    function tile(type,x,y,u,v,w,z) {
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(x+u,y+v);
      ctx.lineTo(x+u+w,y+v+z);
      ctx.lineTo(x+w,y+z);
      ctx.closePath();
      ctx.fillStyle = colors[type];
      ctx.fill();
      ctx.strokeStyle = strength ? 'rgba(0,0,0,'+strength+')' : colors[type];
      ctx.stroke();
    }
    visitTiles(current,c,(type,x,y,z) => {
      const u = (x+y)*dx, v = z+(y-x)/2;
      if (Math.abs(u-centerX) > w/(2*scale)+2 || Math.abs(v-centerY) > h/(2*scaleY)+2) return;
      if (type === 2) tile(2,u,v,dx,-0.5,dx,0.5);
      else tile(type,u,v,0,1,dx,type-0.5);
    });
  }

  function draw() {
    if (!current) return;
    const {a} = current, c = timeline.valueAsNumber, b = current.b+current.c-c;
    viewport.region(a,b+c,is3D);
    const dense = a*b+b*c+c*a > 120000;
    if (!unavailable && (is3D || dense)) {
      try {
        view.hidden = false;
        canvas.hidden = true;
        surface ??= ellipticSurface(view,viewport);
        surface.draw(a,b,c,tileColors(),fields.edges.value,!is3D,fn => visitTiles(current,c,fn));
      } catch (error) {
        unavailable = true;
        is3D = false;
        viewport.region(a,b+c,false);
        solid.disabled = true;
        message.textContent = 'WebGL unavailable. Showing the 2D tiling.';
        console.error(error);
      }
    }
    if (unavailable || (!is3D && !dense)) {
      view.hidden = true;
      canvas.hidden = false;
      planar();
    }
    view.setAttribute('aria-label',is3D ? 'Stepped surface' : 'Random elliptic lozenge tiling');
    projection.hidden = camera.hidden = !is3D;
    flat.setAttribute('aria-pressed',!is3D);
    solid.setAttribute('aria-pressed',is3D);
    caption.textContent = a+' × '+b+' × '+c+' · '+(a*b+b*c+c*a).toLocaleString()+' lozenges · Sample '+count;
    status.textContent = 'S = '+c+' / '+current.c;
    timeline.setAttribute('aria-valuetext',status.textContent);
    start.disabled = root.querySelector('[name=back]').disabled = c === 0;
    root.querySelector('[name=next]').disabled = c === current.c;
  }

  flat.onclick = () => { is3D = false; draw(); };
  solid.onclick = () => { is3D = true; draw(); };
  camera.onclick = () => surface.reset();
  projection.onclick = () => {
    const ortho = projection.getAttribute('aria-pressed') !== 'true';
    projection.setAttribute('aria-pressed',ortho);
    surface.project(ortho);
  };

  function pause() {
    clearTimeout(playback);
    playback = null;
    play.textContent = 'Play';
    play.setAttribute('aria-label','Play growth');
  }
  function step(delta) {
    timeline.valueAsNumber += delta;
    draw();
  }
  function advance() {
    playback = setTimeout(() => {
      step(1);
      if (timeline.value === timeline.max) pause();
      else advance();
    }, 1000/root.querySelector('[name=speed]').value);
  }
  play.onclick = () => {
    if (playback) return pause();
    if (timeline.value === timeline.max) {
      timeline.value = 0;
      draw();
    }
    play.textContent = 'Pause';
    play.setAttribute('aria-label','Pause growth');
    advance();
  };
  timeline.oninput = () => { pause(); draw(); };
  start.onclick = () => { pause(); timeline.value = 0; draw(); };
  root.querySelector('[name=back]').onclick = () => { pause(); step(-1); };
  root.querySelector('[name=next]').onclick = () => { pause(); step(1); };

  function readOptions() {
    const options = {mode:fields.mode.value};
    for (const k of ['a','b','c','p','q','v1','v2']) options[k] = fields[k].valueAsNumber;
    return options;
  }

  function syncRanges() {
    const options = readOptions();
    const {r,u,v} = sliderRegion(options).read(options);
    linked = r > 0 && r < 1 && u > 0 && v > 0 && u+v < 1 ? {r,u,v} : null;
    fields.pRange.value = (options.p/0.95)**0.25;
    for (const [key,value] of Object.entries({q:r,v1:u/(1-v),v2:v/(1-u)})) {
      const range = fields[key+'Range'];
      range.disabled = !linked;
      if (linked) range.value = value;
    }
    root.querySelector('.hint').textContent = linked
      ? 'Drag to resample. Sliders adjust related values to keep weights positive. Type numbers to set them independently.'
      : 'These values are outside the slider range. Use the number fields or reset to restore the sliders.';
  }

  function slide(key,value) {
    if (key === 'pRange') fields.p.value = +(0.95*value**4).toPrecision(10);
    if (!linked || (key === 'pRange' && fields.mode.value === 'unit')) return;
    const {u,v} = linked;
    const fraction = Math.min(0.9999,Math.max(0.0001,value));
    if (key === 'qRange') linked.r = fields.mode.value === 'unit'
      ? Math.max(0.00001,Math.min(0.99999,value)) : Math.min(0.995,fraction);
    if (key === 'v1Range') linked.u = fraction*(1-v);
    if (key === 'v2Range') linked.v = fraction*(1-u);
    writeLinked();
  }

  function writeLinked() {
    const values = sliderRegion(readOptions()).values(linked);
    for (const [key,value] of Object.entries(values)) fields[key].value = value;
  }

  // A single in-flight sample and the latest requested settings bound the
  // work queue while dragging. Large boxes stay off the browser UI thread.
  function sample(options) {
    if (!worker) {
      worker = new Worker(scriptURL);
      worker.onerror = () => {
        worker.terminate();
        worker = null;
        pending = null;
        message.textContent = 'Could not load the sampler. Reload the page to retry.';
        if (current) draw();
      };
    }
    if (pending) {
      pending = options;
      return;
    }
    pending = options;
    worker.onmessage = ({data}) => {
      if (data.step !== undefined) {
        if (options.revision === revision) status.textContent = 'Sampling '+data.step+'/'+options.c;
        return;
      }
      const latest = pending;
      pending = null;
      if (latest !== options) return sample(latest);
      if (options.revision !== revision) return;
      if (data.error) {
        message.textContent = data.error + (current ? ' Previous sample retained.' : '');
      } else {
        pause();
        const keepStep = current && timeline.value !== timeline.max && current.c === options.c;
        current = {...options, jumps:data.jumps};
        count++;
        timeline.max = options.c;
        if (!keepStep) timeline.value = options.c;
        timeline.disabled = play.disabled = false;
      }
      draw();
    };
    worker.postMessage(options);
  }

  function schedule(delay) {
    revision++;
    // Round the preview only. Focus exposes the exact value used for sampling.
    for (const k of ['p','q','v1','v2']) {
      const field = fields[k];
      field.title = field.value;
      const rounded = +field.valueAsNumber.toPrecision(9);
      field.parentElement.dataset.short = rounded === 1 && field.valueAsNumber !== 1
        ? (field.valueAsNumber < 1 ? '≈ 1 (below)' : '≈ 1 (above)') : String(rounded);
      fields[k+'Range'].setAttribute('aria-valuetext',field.value);
    }
    // Abandon an expensive obsolete run instead of queuing behind it.
    if (pending && pending.a*(pending.b+pending.c)*pending.c > 8000000) {
      worker.terminate();
      worker = pending = null;
    }
    pause();
    clearTimeout(timer);
    message.textContent = '';
    if (!form.checkValidity()) {
      if (current) draw();
      return;
    }
    status.textContent = 'Sampling…';
    timer = setTimeout(() => sample({...readOptions(), revision}), delay);
  }

  function updateControls(e) {
    const key = e.target.name;
    if (key === 'palette') permutation = 0;
    if (['palette','edges'].includes(key)) return draw();
    if (key === 'mode') fields.preset.value = fields.mode.value === 'unit' ? 'wide' : 'real';
    if (['a','b','c','preset','mode'].includes(key)) {
      if (fields.preset.value !== 'custom') preset();
      else if (linked && form.checkValidity()) writeLinked();
    } else {
      fields.preset.value = 'custom';
      if (e.target.type === 'range') slide(key,e.target.valueAsNumber);
    }
    if (form.checkValidity()) syncRanges();
    schedule(e.target.type === 'number' ? 280 : 50);
  }
  form.addEventListener('input', e => {
    if (!e.target.matches('select')) updateControls(e);
  });
  form.addEventListener('change', e => {
    if (e.target.matches('select')) updateControls(e);
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    schedule(0);
  });
  fields.restore.onclick = () => {
    form.reset();
    permutation = 0;
    viewport.reset();
    timeline.value = timeline.max;
    preset();
    syncRanges();
    schedule(0);
  };
  root.querySelector('[name=help]').onclick = () => help.showModal();
  help.querySelector('button').onclick = () => help.close();
  fullscreen.onclick = () => {
    const expanded = figure.classList.toggle('expanded');
    fullscreen.setAttribute('aria-pressed',expanded);
    fullscreen.title = expanded ? 'Exit fullscreen (F)' : 'Fullscreen (F)';
    fullscreen.setAttribute('aria-label',fullscreen.title);
    if (expanded) fullscreen.focus({preventScroll:true});
  };

  function cycle(select,delta) {
    select.selectedIndex = (select.selectedIndex+delta+select.length)%select.length;
    select.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function doubleSides() {
    if (!form.reportValidity()) return;
    const sides = [fields.a,fields.b,fields.c];
    if (sides.some(field => 2*field.valueAsNumber > Number(field.max))) {
      message.textContent = 'To double the box, each side must start at '+Math.floor(fields.a.max/2)+' or less.';
      return;
    }
    for (const field of sides) field.valueAsNumber *= 2;
    fields.a.dispatchEvent(new Event('input',{bubbles:true}));
  }
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    const key = e.key.toLowerCase();
    if (help.open) {
      if (key === '?') help.close();
      return;
    }
    if (figure.classList.contains('expanded')) {
      if (key === 'escape') {
        fullscreen.click();
        return;
      }
      if (key === 'tab') {
        const items = [...figure.querySelectorAll('button:enabled,select,input:enabled,canvas')]
          .filter(el => el.getClientRects().length);
        if (e.target === (e.shiftKey ? items[0] : items.at(-1))) {
          e.preventDefault();
          (e.shiftKey ? items.at(-1) : items[0]).focus();
        }
        return;
      }
    }
    if (e.target.matches?.('input,select,textarea,[contenteditable]')) return;
    if (key === ' ' && e.target.closest?.('button,a')) return;
    if (e.repeat && !['+','=','-','a','z','arrowleft','arrowright','arrowup','arrowdown'].includes(key)) return;
    if (e.shiftKey && key.startsWith('arrow')) {
      if (is3D) return;
      const dx = (key === 'arrowleft') - (key === 'arrowright');
      const dy = (key === 'arrowdown') - (key === 'arrowup');
      viewport.move(1,0,0,50*dx,50*dy);
    } else switch (key) {
      case '?': help.showModal(); break;
      case 'f': fullscreen.click(); break;
      case 's': form.requestSubmit(); break;
      case 'u': doubleSides(); break;
      case 'g': case ' ': play.click(); break;
      case 'a': root.querySelector('[name=next]').click(); break;
      case 'z': root.querySelector('[name=back]').click(); break;
      case '0': start.click(); break;
      case '3': case 'v': (is3D ? flat : solid).click(); break;
      case 'o': if (is3D && surface) projection.click(); break;
      case 'r': is3D ? surface?.reset() : viewport.reset(); break;
      case '+': case '=': case '-': {
        const factor = key === '-' ? 0.7 : 1.3;
        if (is3D) surface?.zoom(factor);
        else viewport.move(factor);
        break;
      }
      case 'c': cycle(fields.palette,e.shiftKey ? -1 : 1); break;
      case 'arrowleft': case 'arrowright': cycle(fields.palette,key === 'arrowleft' ? -1 : 1); break;
      case 'p':
        permutation = (permutation+1)%permutations.length;
        draw();
        break;
      case 'b': cycle(fields.edges,1); break;
      default: return;
    }
    e.preventDefault();
  });
  preset();
  syncRanges();
  form.requestSubmit();
}
