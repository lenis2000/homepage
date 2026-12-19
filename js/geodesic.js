// Counter form of Mulberry32. Regenerate any weight from the sample seed
// and the row-major site index, even when exploring a tiny part of a grid.
function passageWeight(seed,i) {
  let x = seed + Math.imul(i,0x6D2B79F5) | 0;
  x = Math.imul(x ^ x >>> 15,x | 1);
  x ^= x + Math.imul(x ^ x >>> 7,x | 61);
  return -Math.log((((x ^ x >>> 14) >>> 0)+0.5)/4294967296);
}

// Two bits per vertex: go left or down on the way back, right or up
// on the way forward. Each antidiagonal contributes exactly one site.
function passagePath(n, directions, i) {
  const path = new Int32Array(2*n-1);
  const t = i%n + Math.floor(i/n);
  path[t] = i;
  let v = i;
  for (let k = t; k > 0; --k) {
    v -= directions[v>>2] & (1 << (2*(v&3))) ? 1 : n;
    path[k-1] = v;
  }
  v = i;
  for (let k = t; k < path.length-1; ++k) {
    v += directions[v>>2] & (2 << (2*(v&3))) ? 1 : n;
    path[k+1] = v;
  }
  return path;
}

function passageData(n, weights, seed = Math.random()*4294967296 >>> 0) {
  const stride = Math.ceil(Math.sqrt(n));
  const directions = new Uint8Array(Math.ceil(n*n/4));
  const checkpoints = new Float64Array(n*Math.ceil(n/stride));
  const row = new Float64Array(n).fill(-Infinity);
  row[0] = 0;
  for (let y = 0; y < n; y++) {
    if (y%stride === 0) checkpoints.set(row,n*(y/stride));
    let left = -Infinity;
    for (let x = 0, i = y*n; x < n; ++x, ++i) {
      if (left >= row[x]) directions[i>>2] |= 1 << (2*(i&3));
      else left = row[x];
      left += weights ? weights[i] : passageWeight(seed,i);
      row[x] = left;
    }
  }
  const optimum = row[n-1];
  const winner = passagePath(n,directions,n*n-1);
  const future = new Float64Array(n).fill(-Infinity);
  future[n-1] = 0;
  const score = new Float64Array(stride*n), block = new Float64Array(stride*n);
  const counts = new Uint32Array(4001); // Budgets 0, 0.1, ..., 400.
  const size = Math.min(n,1536);
  const map = new Float64Array(size*size).fill(Infinity);
  const bucket = Int32Array.from({length:n},(_,x) => Math.floor((x+0.5)*size/n));
  let example = 0, best = 0;
  for (let base = n-1-(n-1)%stride; base >= 0; base -= stride) {
    // Replay the chosen predecessors from the checkpoint below this strip.
    // Keep only this strip of forward scores and one row of reverse scores.
    const stop = Math.min(base+stride,n), offset = n*(base/stride);
    row.set(checkpoints.subarray(offset,offset+n));
    for (let j = 0, i = base*n; i < stop*n; ++i, ++j) {
      const x = i%n;
      const w = block[j] = weights ? weights[i] : passageWeight(seed,i);
      const back = directions[i>>2] & (1 << (2*(i&3)));
      score[j] = row[x] = (back ? row[x-1] : row[x])+w;
    }
    for (let y = stop-1; y >= base; --y) {
      let right = -Infinity;
      const line = bucket[y]*size;
      for (let x = n-1, i = y*n+x; x >= 0; --x, --i) {
        const j = i-base*n;
        if (right >= future[x]) directions[i>>2] |= 2 << (2*(i&3));
        else right = future[x];
        // Exclude the current weight from the reverse score.
        const gap = winner[x+y] === i ? 0 : Math.max(0,optimum-score[j]-right);
        future[x] = right += block[j];
        if (gap <= 400) counts[Math.ceil(gap*10)]++;
        const p = line+bucket[x];
        if (gap < map[p]) map[p] = gap;
        const rank = Math.abs(x-winner[x+y]%n)/(1+gap);
        if (gap > 0 && rank > best) { best = rank; example = i; }
      }
    }
  }
  for (let k = 1; k < counts.length; k++) counts[k] += counts[k-1];
  return {n,seed,directions,winner,optimum,example,counts,map,size};
}

function passageView(data, weights) {
  const {n,seed,directions,winner,optimum,example,counts,map,size} = data;
  const weightAt = weights ? i => weights[i] : i => passageWeight(seed,i);
  const through = i => passagePath(n,directions,i);
  function priceAt(i, path) {
    if (size === n) return map[i];
    const t = i%n + Math.floor(i/n);
    if (winner[t] === i) return 0;
    // Sum in exactly the order used by both sweeps, independent of how
    // many sites are represented by one pixel in the overview.
    if (!path) path = through(i);
    let forward = 0, reverse = 0;
    for (let k = 0; k <= t; k++) forward += weightAt(path[k]);
    for (let k = path.length-1; k > t; k--) reverse += weightAt(path[k]);
    return Math.max(0,optimum-forward-reverse);
  }
  return {n,weightAt,priceAt,through,winner,optimum,example,counts,map,size};
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = (n,weights,seed) => passageView(passageData(n,weights,seed),weights);
} else if (typeof document === 'undefined') {
  self.onmessage = ({data:n}) => {
    const data = passageData(n);
    self.postMessage(data, [data.directions.buffer,data.winner.buffer,data.map.buffer,data.counts.buffer]);
  };
} else (() => {
  const script = document.currentScript.src;
  const root = document.getElementById('geodesic');
  const el = id => root.querySelector('#geo-' + id);
  const layer = document.createElement('canvas');
  const pixels = layer.getContext('2d');
  const clamp = (x, limit) => Math.max(0, Math.min(limit, x));
  let field, selected, alternative, cost, locked, start, frame, worker, repaint, mode = 'price';
  const viewport = simulationCanvas(root, draw, {
    hover(x,y) {
      if (!locked) pick(site(x,y));
    },
    start(x,y,e) {
      const i = site(x,y);
      if (i === null) return;
      pick(i);
      lock(true);
      start = {y:e.clientY,value:+el('bonus').value};
    },
    move(x,y,e) {
      if (start) {
        const distance = Math.min(120,viewport.canvas.clientHeight/4);
        el('bonus').value = start.value + (start.y-e.clientY)/distance;
        update();
      }
    },
    end() { start = null; },
    cancel() { start = null; }
  });

  function site(x,y) {
    if (!frame) return null;
    const {u,v,d} = frame;
    const a = Math.floor((x-u)/d), b = Math.floor((v-y)/d);
    const n = field.n;
    return a < 0 || b < 0 || a >= n || b >= n ? null : a+n*b;
  }
  function lock(value) {
    locked = value;
    el('lock').setAttribute('aria-pressed',String(value));
    el('lock').textContent = value ? 'Unlock site' : 'Lock site';
  }
  function pick(i) {
    if (i === null || selected === i) return;
    selected = i;
    alternative = field.through(i);
    cost = field.priceAt(i,alternative);
    let changes = 0;
    for (let k = 0; k < field.winner.length; ++k) changes += field.winner[k] !== alternative[k];
    el('changes').value = changes;
    el('bonus').value = 0;
    update();
  }
  function use(data) {
    field = passageView(data);
    frame = null;
    selected = null;
    start = null;
    lock(false);
    pick(field.example);
    el('overview').hidden = field.size === field.n;
    raster();
    viewport.reset();
  }

  function stop(message = '') {
    worker?.terminate();
    worker = null;
    el('status').textContent = message;
    el('cancel').hidden = true;
    el('sample').disabled = false;
  }
  function sample() {
    if (!el('n').reportValidity()) return;
    const n = el('n').valueAsNumber;
    stop();
    if (n < 600) return use(passageData(n));
    try {
      const task = worker = new Worker(script);
      el('status').textContent = 'Computing paths on a '+n+' × '+n+' grid…';
      el('cancel').hidden = false;
      el('sample').disabled = true;
      task.onmessage = e => {
        if (worker !== task) return;
        stop();
        use(e.data);
      };
      task.onerror = () => {
        if (worker === task) stop('Sampling failed. Try a smaller grid.');
      };
      task.postMessage(n);
    } catch {
      stop('This browser could not start the sampling worker.');
    }
  }
  function raster() {
    const {n,weightAt,map,size,counts} = field;
    const budget = +el('budget').value;
    el('budget-value').value = budget.toFixed(1);
    el('budget').disabled = el('budget-value').disabled = mode === 'weights';
    el('count').textContent = counts[Math.round(10*budget)].toLocaleString() + ' affordable sites';
    el('count').hidden = mode !== 'price';
    cancelAnimationFrame(repaint);
    repaint = requestAnimationFrame(() => {
      if (layer.width !== size) layer.width = layer.height = size;
      const image = pixels.createImageData(size,size);
      const center = Int32Array.from({length:size},(_,x) => Math.floor((x+0.5)*n/size));
      const weights = mode === 'weights';
      for (let y = 0; y < size; ++y) {
        let j = 4*(size-1-y)*size;
        for (let x = 0; x < size; ++x) {
          const p = map[y*size+x];
          const heat = weights ? 1-Math.exp(-weightAt(n*center[y]+center[x])/2) :
            (p <= budget ? 1-0.58*p/(budget || 1) : 0.18*Math.exp(-(p-budget)/7));
          image.data[j++] = 12 + 43*heat;
          image.data[j++] = 25 + 175*heat;
          image.data[j++] = 47 + 136*heat;
          image.data[j++] = 255;
        }
      }
      pixels.putImageData(image,0,0);
      viewport.refresh();
    });
  }
  function bonus() {
    return cost * Number(el('bonus').value);
  }
  function update() {
    const {n,weightAt} = field;
    const offer = bonus();
    el('site').value = '(' + selected%n + ', ' + Math.floor(selected/n) + ')';
    el('weight').value = weightAt(selected).toFixed(4);
    el('cost').value = cost.toFixed(4);
    el('offer').value = offer.toFixed(4);
    el('factor').value = el('bonus').value;
    el('result').textContent = !cost ? 'Already on a winning route' :
      offer === cost ? 'Tie · both routes win' :
      offer > cost ? 'Detour wins by ' + (offer-cost).toFixed(4) :
                     'Original wins by ' + (cost-offer).toFixed(4);
    for (const id of ['tie','win','bonus','factor']) el(id).disabled = !cost;
    el('bonus').setAttribute('aria-valuetext',offer.toFixed(4));
    viewport.refresh();
  }
  function draw(ctx,width,height,zoom) {
    const {n,winner} = field;
    const size = Math.min(width,height)-4;
    const d = size/n, u = (width-size)/2, v = (height+size)/2;
    frame = {d,u,v};
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(layer,u,v-size,size,size);
    const x = i => u+d*(i%n+0.5);
    const y = i => v-d*(Math.floor(i/n)+0.5);
    const thickness = Math.max(2.4/zoom,Math.min(0.42*d,5));
    function trace(route,color,primary) {
      ctx.beginPath();
      ctx.lineJoin = ctx.lineCap = 'round';
      for (const i of route) ctx.lineTo(x(i),y(i));
      ctx.strokeStyle = '#0a1526';
      ctx.lineWidth = thickness+1.6/zoom;
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = primary ? thickness : thickness*0.74;
      if (!primary) ctx.setLineDash([5/zoom,3/zoom]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const offer = bonus();
    if (offer > cost) {
      trace(winner,'#fff',false);
      trace(alternative,'#ffb936',true);
    } else {
      trace(alternative,'#ffb936',offer === cost);
      trace(winner,'#fff',true);
    }
    const r = Math.max(5/zoom,thickness*1.4);
    ctx.beginPath();
    ctx.arc(x(selected),y(selected),r,0,2*Math.PI);
    ctx.fillStyle = '#ffb936';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5/zoom,r*0.25);
    ctx.strokeStyle = '#071628';
    ctx.stroke();
    const text = 'Δ ' + cost.toFixed(3);
    ctx.font = (13/zoom) + 'px monospace';
    const w = ctx.measureText(text).width + 14/zoom, h = 25/zoom;
    const left = u+clamp(x(selected)-u-w/2,size-w);
    let top = y(selected) - r - h - 5/zoom;
    if (top < v-size) top = y(selected) + r + 5/zoom;
    ctx.fillStyle = '#ffcb65';
    ctx.fillRect(left,top,w,h);
    ctx.fillStyle = '#08182c';
    ctx.textBaseline = 'middle';
    ctx.fillText(text,left+7/zoom,top+h/2);
  }
  el('sample').onclick = sample;
  el('cancel').onclick = () => {
    stop('Canceled. Showing the previous grid.');
    el('n').value = field.n;
  };
  el('n').onchange = sample;
  el('lock').onclick = () => lock(!locked);
  el('example').onclick = () => {
    lock(true);
    selected = null;
    pick(field.example);
  };
  function setOffer(value) {
    lock(true);
    el('bonus').value = value;
    update();
  }
  el('tie').onclick = () => setOffer(1);
  el('win').onclick = () => setOffer(1.1);
  el('reset').onclick = () => setOffer(0);
  el('bonus').oninput = () => setOffer(el('bonus').value);
  el('factor').onchange = () => setOffer(el('factor').value);
  el('budget').oninput = raster;
  el('budget-value').onchange = () => {
    el('budget').value = el('budget-value').value;
    raster();
  };
  for (const button of root.querySelectorAll('[data-map]')) button.onclick = () => {
    mode = button.dataset.map;
    root.querySelectorAll('[data-map]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    raster();
  };
  viewport.canvas.addEventListener('keydown',e=>{
    const n = field.n, x = selected%n, y = Math.floor(selected/n);
    const step = {ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
    if (!step) return;
    e.preventDefault();
    lock(true);
    pick(clamp(x+step[0],n-1) + n*clamp(y+step[1],n-1));
  });
  document.addEventListener('keydown',e=>{
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,select,textarea')) return;
    if (e.key.toLowerCase() === 's') sample();
    if (e.key.toLowerCase() === 't') setOffer(1);
    if (e.key.toLowerCase() === 'w') setOffer(1.1);
    if (e.key === 'Escape') lock(false);
  });
  use(passageData(Number(el('n').defaultValue)));
})();
