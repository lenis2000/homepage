// Interactive version of the gap experiments in Christophe Charlier's MATLAB programs.
(() => {
  const root = document.getElementById('tiling-gaps');
  const el = id => root.querySelector('#gap-' + id);
  const sample = root.querySelector('[data-sample]');
  const save = root.querySelector('[data-tool="save"]');
  const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
  let config, geometry, sampler, active, pinned, history, preview, drag, transform;
  const workerURL = new URL('tiling-gaps-worker.js', document.currentScript.src);
  let worker, busy = false, renderFrame, matching, cache, shapes;
  let view = 'tiles';
  let customWeights = [[1,0.4],[0.4,1]];
  const scene = simulationCanvas(root, paint, {
    start(x,y) {
      const [u,v] = transform(x,y);
      const {r,k} = geometry.nearest(u,v);
      if (r < 1 || r > +el('r').max) return;
      const {lo,hi} = TilingGaps.bounds(config,r);
      if (k < lo || k > hi) return;
      drag = {r,k,u:geometry.site(r,k)[0]};
      preview = {r,lo:k,hi:k};
      scene.refresh();
    },
    move: moveGap,
    end(x,y) {
      if (!drag) return;
      moveGap(x,y);
      remember();
      active = preview;
      drag = preview = null;
      prepare();
    },
    cancel() { drag = preview = null; scene.refresh(); }
  });
  const palette = simulationPalette(root, 'Albina', scene.refresh);

  function moveGap(x,y) {
    if (!drag) return;
    const {r,k,u} = drag;
    const {lo,hi} = TilingGaps.bounds(config,r);
    const end = clamp(geometry.nearest(u,transform(x,y)[1]).k, lo, hi);
    preview = {r,lo:Math.min(k,end),hi:Math.max(k,end)};
    scene.refresh();
  }
  function remember() {
    history.push({pinned,active});
    if (history.length > 1000) history.shift();
  }
  function output(id) {
    root.querySelector('output[for="gap-' + id + '"]').value = el(id).value;
  }
  function setRange(r, lo, hi) {
    const range = TilingGaps.bounds(config,r);
    el('r').value = r;
    for (const id of ['lo','hi']) {
      const slider = el(id);
      slider.min = range.lo;
      slider.max = range.hi;
      slider.value = id === 'lo' ? lo : hi;
      output(id);
    }
    output('r');
  }
  function region(hex) {
    for (const id of hex ? ['A','B','C'] : ['n']) {
      if (!el(id).reportValidity()) return;
    }
    drag = preview = null;
    const side = id => +el(id).value;
    el('aztec').setAttribute('aria-pressed', String(!hex));
    el('hex').setAttribute('aria-pressed', String(hex));
    el('order').hidden = hex;
    el('box').hidden = !hex;
    (hex ? el('weights').parentNode : el('order')).append(sample);
    el('event-row').hidden = hex;
    config = hex ? {model:'hexagon',A:side('A'),B:side('B'),C:side('C')} :
                   {model:'aztec',n:side('n'),event:el('event').value};
    geometry = TilingGapsGeometry(config);
    const r = hex ? config.B : config.n;
    el('r').max = hex ? config.B + config.C - 1 : 2*r - 1;
    const {lo,hi} = TilingGaps.bounds(config,r);
    const half = Math.floor((hi-lo)/10);
    const mid = lo + Math.floor((hi-lo)/2);
    active = {r,lo:mid-half,hi:mid+half};
    pinned = [];
    history = [];
    scene.reset();
    weights();
  }
  function weights() {
    const custom = el('weights').value === 'custom';
    const p = +el('weights').value;
    el('matrix').hidden = !custom;
    el('weight-row').hidden = custom || p === 1;
    const rows = config.model === 'hexagon' && p % 2 ? 2*p : p;
    config.weights = custom ? customWeights : Array.from({length:rows}, (_,i) =>
      Array.from({length:p}, (_,j) => p > 1 && i % p === j ? +el('w').value : 1));
    if (config.model === 'hexagon' && config.weights.length % 2) {
      config.weights = config.weights.concat(config.weights);
    }
    output('w');
    prepare();
  }
  function prepare() {
    const gaps = active ? [...pinned,active] : pinned;
    if (active) setRange(active.r,active.lo,active.hi);
    el('pin').disabled = !active;
    el('undo').disabled = history.length === 0;
    el('clear').disabled = !gaps.length;
    request({...config,gaps});
  }
  function discard() {
    cancelAnimationFrame(renderFrame);
    renderFrame = null;
    matching = cache = shapes = sampler = null;
    for (const id of ['prob','log','z','z0']) el(id).value = '—';
    scene.refresh();
  }
  function cancel(message) {
    worker?.terminate();
    worker = null;
    busy = false;
    discard();
    sample.disabled = false;
    el('cancel').hidden = true;
    el('status').textContent = message;
  }
  el('cancel').onclick = () => cancel('Stopped. Press Sample to try again.');

  function request(settings) {
    // A change replaces an in-flight run. Keep an idle worker around so its
    // unrestricted partition function can be reused as the interval moves.
    if (busy) {
      worker?.terminate();
      worker = null;
    }
    const order = config.model === 'hexagon' ? config.A + config.B + config.C - 1 : config.n;
    if (order <= 100) {
      worker?.terminate();
      worker = null;
      busy = false;
      el('cancel').hidden = true;
      if (settings) sampler = TilingGaps.prepare(settings);
      const source = sampler.possible ? sampler : TilingGaps.prepare(config);
      finish(source.sample());
      return;
    }
    discard();
    busy = true;
    save.disabled = true;
    sample.disabled = true;
    el('cancel').hidden = false;
    el('status').textContent = 'Sampling…';
    try {
      const task = worker ??= new Worker(workerURL);
      task.onerror = () => {
        if (worker === task) cancel('Background sampling failed. Try a smaller region.');
      };
      task.onmessage = ({data}) => {
        if (worker !== task) return;
        if (data.error) return cancel(data.error);
        if (data.status) {
          el('status').textContent = data.status;
          return;
        }
        const {matching: cells, ...result} = data;
        sampler = result;
        finish((x, y) => cells[x + y * (result.N + 2)]);
      };
      task.postMessage({config: settings});
    } catch (error) {
      cancel(error.message);
    }
  }
  function finish(M) {
    const count = pinned.length + Number(!!active);
    const {possible,logP} = sampler;
    busy = false;
    el('cancel').hidden = true;
    sample.disabled = !possible;
    const exponent = Math.floor(logP / Math.LN10);
    el('prob').value = !possible ? '0' : exponent < -4 ?
      Math.exp(logP - exponent * Math.LN10).toFixed(4) + 'e' + exponent :
      String(+Math.exp(logP).toPrecision(6));
    el('log').value = possible ? String(+logP.toPrecision(7)) : '−∞';
    el('z').value = possible ? sampler.logZ.toFixed(6) : '−∞';
    el('z0').value = sampler.logZ0.toFixed(6);
    el('status').textContent = possible ?
      (count ? count + (count === 1 ? ' interval' : ' intervals') : 'Unconditioned sample') :
      'Impossible gap. Shorten it or undo.';
    matching = M;
    cache = null;
    cancelAnimationFrame(renderFrame);
    shapes = sampler.N <= 480 ? collect(M) : null;
    save.disabled = !shapes;
    scene.refresh();
  }
  function collect(M, clip) {
    const tiles = Array.from({length:4}, () => new Path2D());
    const paths = new Path2D();
    const points = new Path2D();
    function line(target,vertices) {
      target.moveTo(...vertices[0]);
      for (let i = 1; i < vertices.length; ++i) target.lineTo(...vertices[i]);
    }
    const particles = !clip || el('marks').checked;
    geometry.visit(M, (type,polygon,path,marks) => {
      if (!clip || view !== 'paths') {
        line(tiles[type],polygon);
        tiles[type].closePath();
      }
      if (!clip || view !== 'tiles') {
        if (path.length) line(paths,path);
        if (particles) for (const [x,y] of marks) {
          points.moveTo(x+0.19,y);
          points.arc(x,y,0.19,0,2*Math.PI);
        }
      }
    }, clip);
    return {tiles, paths, points};
  }
  function drawLayer(ctx, {tiles, paths, points}, pixel, ink, colors) {
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.globalAlpha = sampler.possible ? (view === 'both' ? 0.58 : 1) : 0.16;
    if (view !== 'paths') tiles.forEach((tile,i) => {
      ctx.fillStyle = colors[i];
      ctx.fill(tile);
      ctx.strokeStyle = el('edges').checked ? '#131d2a99' : colors[i];
      ctx.lineWidth = el('edges').checked ? Math.min(0.05,0.8*pixel) : 0.8*pixel;
      ctx.stroke(tile);
    });
    if (view !== 'tiles') {
      ctx.globalAlpha = sampler.possible ? 1 : 0.18;
      ctx.strokeStyle = ctx.fillStyle = view === 'paths' ? ink : '#101926';
      ctx.lineWidth = Math.max(0.085,0.8*pixel);
      ctx.stroke(paths);
      if (el('marks').checked) ctx.fill(points);
    }
    ctx.globalAlpha = 1;
  }
  // Keep only one viewport-sized bitmap. Stream clipped columns through
  // short-lived paths instead of retaining millions of polygons and arcs.
  function largeLayer(ctx, pixel, ink, colors) {
    const {width, height} = ctx.canvas;
    const m = ctx.getTransform();
    const key = [width,height,m.a,m.d,m.e,m.f,view,ink,...colors,el('edges').checked,el('marks').checked].join();
    if (cache?.key !== key) {
      cancelAnimationFrame(renderFrame);
      const layer = document.createElement('canvas');
      layer.width = width;
      layer.height = height;
      const target = layer.getContext('2d');
      target.setTransform(m);
      cache = {key, layer};
      const hex = config.model === 'hexagon';
      const scale = hex ? Math.sqrt(3)/2 : 1;
      let x = Math.max(1, Math.floor((-m.e/m.a - 2) / scale));
      const end = Math.min(sampler.N, Math.ceil(((width-m.e)/m.a + 2) / scale));
      const bottom = (height-m.f)/m.d - 2, top = -m.f/m.d + 2;
      const batch = Math.max(1, Math.floor(16000 / Math.min(sampler.N, top-bottom)));
      function chunk() {
        const until = performance.now() + 10;
        while (x <= end && performance.now() < until) {
          const clip = {first:x, last:Math.min(end, x+batch-1), bottom, top};
          drawLayer(target, collect(matching, clip), pixel, ink, colors);
          x += batch;
        }
        renderFrame = x <= end ? requestAnimationFrame(chunk) : null;
        save.disabled = !!renderFrame;
        scene.refresh();
      }
      chunk();
    }
    ctx.save();
    ctx.resetTransform();
    ctx.drawImage(cache.layer, 0, 0);
    ctx.restore();
  }
  function paint(ctx,width,height,zoom) {
    const {left,right,bottom,top} = geometry.bounds;
    const size = Math.min((width-16)/(right-left),(height-16)/(top-bottom));
    const dx = (width-size*(left+right))/2, dy = (height+size*(top+bottom))/2;
    transform = (x,y) => [(x-dx)/size,(dy-y)/size];
    const pixel = 1/(zoom*size);
    ctx.translate(dx,dy);
    ctx.scale(size,-size);
    const ink = getComputedStyle(root).getPropertyValue('--lab-ink').trim();
    const colors = palette();
    if (shapes) drawLayer(ctx, shapes, pixel, ink, colors);
    else if (matching) largeLayer(ctx, pixel, ink, colors);
    function mark(gap,color) {
      const [u,v] = geometry.site(gap.r,gap.lo);
      const [,end] = geometry.site(gap.r,gap.hi);
      const radius = Math.max(0.3,3*pixel);
      ctx.beginPath();
      ctx.moveTo(u,v);
      ctx.lineTo(u,end);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = radius*2;
      ctx.stroke();
      ctx.lineWidth = radius;
      ctx.strokeStyle = color;
      ctx.stroke();
      for (const y of [v,end]) {
        ctx.beginPath();
        ctx.arc(u,y,radius,0,2*Math.PI);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.3*pixel;
        ctx.stroke();
      }
    }
    if (el('show').checked || preview || !sampler?.possible) {
      for (const gap of pinned) mark(gap,'#522586');
      if (preview || active) mark(preview || active,'#cc0028');
    }
  }
  function newSample() {
    if (busy) return;
    const hex = config.model === 'hexagon';
    if ((hex ? ['A','B','C'] : ['n']).some(id => +el(id).value !== config[id])) return region(hex);
    if (!sampler) prepare();
    else if (sampler.possible) request();
  }
  sample.onclick = newSample;
  el('aztec').onclick = () => region(false);
  el('hex').onclick = () => region(true);
  for (const id of ['n','A','B','C']) el(id).onchange = () => region(id !== 'n');
  el('w').oninput = () => output('w');
  el('w').onchange = el('weights').onchange = weights;
  el('event').onchange = () => {
    config.event = el('event').value;
    prepare();
  };
  el('apply').onclick = () => {
    const matrix = el('input').value.trim().split(/\n/).map(line=>line.trim().split(/\s+/).map(Number));
    if (!matrix.every(row=>row.length === matrix[0].length && row.every(x=>x>0 && Number.isFinite(x)))) {
      el('error').textContent = 'Use equal row lengths and positive numbers. Previous weights still in use.';
      return;
    }
    el('error').textContent = '';
    customWeights = matrix;
    weights();
  };
  for (const id of ['r','lo','hi']) {
    el(id).oninput = () => {
      const r = +el('r').value;
      const range = TilingGaps.bounds(config,r);
      let lo = +el('lo').value, hi = +el('hi').value;
      if (id === 'r') {
        const span = Math.min(range.hi-range.lo,hi-lo);
        lo = clamp(lo,range.lo,range.hi-span);
        hi = lo + span;
      } else if (lo > hi) {
        if (id === 'lo') hi = lo;
        else lo = hi;
      }
      setRange(r,lo,hi);
      preview = {r,lo,hi};
      scene.refresh();
    };
    el(id).onchange = () => {
      if (!preview) return;
      remember();
      active = preview;
      preview = null;
      prepare();
    };
  }
  el('pin').onclick = () => {
    remember();
    pinned = [...pinned,active];
    active = null;
    prepare();
  };
  el('undo').onclick = () => {
    ({pinned,active} = history.pop());
    prepare();
  };
  el('clear').onclick = () => {
    remember();
    pinned = [];
    active = null;
    prepare();
  };
  for (const id of ['edges','marks','show']) el(id).onchange = scene.refresh;
  for (const button of root.querySelectorAll('[data-view]')) button.onclick = () => {
    view = button.dataset.view;
    root.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed',String(b === button)));
    el('marks').disabled = view === 'tiles';
    el('edges').disabled = view === 'paths';
    scene.refresh();
  };
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,select,textarea')) return;
    if (e.key.toLowerCase() === 's') newSample();
  });
  el('marks').disabled = true;
  region(false);
})();
