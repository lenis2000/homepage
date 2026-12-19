// Temperley's bijection on an odd square. A nonzero arrow at square v
// represents one domino on v and v+arrow[v]. Its parent is v+2*arrow[v].
function dominoHole(side, random = Math.random) {
  if (!Number.isInteger(side) || !Number.isSafeInteger(side*side) || side < 3 || !(side & 1)) {
    throw new RangeError('Choose an odd side of at least 3 with an addressable square grid.');
  }
  const area = side * side;
  const arrow = side <= 32767 ? new Int16Array(area) : new Int32Array(area);
  const directions = [1, -1, side, -side];

  // Wilson's algorithm on the even-even squares. Overwrite the outgoing
  // arrow on each revisit. Following the last exits erases every loop.
  const used = new Uint8Array(area);
  used[0] = 1;
  for (let y = 0; y < side; y += 2) for (let x = 0; x < side; x += 2) {
    const start = side*y+x;
    let u = start;
    while (!used[u]) {
      const d = directions[Math.floor(4*random())];
      if (d === -1 && u%side === 0 || d === 1 && u%side === side-1) continue;
      const v = u+2*d;
      if (v < 0 || v >= area) continue;
      arrow[u] = d;
      u = v;
    }
    for (u = start; !used[u]; u += 2*arrow[u]) {
      used[u] = used[u+arrow[u]] = 1;
    }
  }

  // Orient the complementary dual tree by breadth-first search from
  // the exterior face. Every free boundary midpoint touches that face.
  const Queue = area <= 0xffffffff ? Uint32Array : Float64Array;
  const queue = new Queue(((side-1)/2)**2);
  let end = 0;
  for (let k = 1; k < side; k += 2) {
    for (const [mid,d] of [[k,-side],[area-side+k,side],[k*side,-1],[k*side+side-1,1]]) {
      if (!used[mid]) {
        arrow[mid-d] = d;
        used[mid] = 1;
        queue[end++] = mid-d;
      }
    }
  }
  for (let i = 0; i < end; i++) {
    const u = queue[i];
    for (const d of directions) {
      if (used[u+d]) continue;
      used[u+d] = 1;
      arrow[u+2*d] = -d;
      queue[end++] = u+2*d;
    }
  }

  return holeBoard(side, arrow);
}

function holeBoard(side, arrow) {
  const perimeter = [];
  let root = 0, corner = 0, bestPair;
  for (const d of [1, side, -1, -side]) {
    for (let i = 0; i < side-1; i += 2) {
      perimeter.push(corner);
      corner += 2*d;
    }
  }

  function path(target) {
    if (!Number.isInteger(target) || target < 0 || target >= arrow.length ||
        target%side%2 !== 0 || Math.floor(target/side)%2 !== 0) {
      throw new RangeError('The hole must be at a vertex of the primal tree.');
    }
    const vertices = [target];
    while (target !== root) {
      target += 2*arrow[target];
      vertices.push(target);
    }
    return vertices.reverse();
  }

  function slide(next) {
    if (next === root || next+2*arrow[next] !== root) throw new Error('Invalid tree step');
    arrow[root] = -arrow[next];
    arrow[next] = 0;
    root = next;
  }

  function longest() {
    if (bestPair) return bestPair;
    // Walk the perimeter in order, rerooting as we go. Removing a tree
    // edge partitions the boundary into two intervals by planarity, so
    // each edge is crossed at most twice. Restore the original root.
    const saved = root;
    let best = 0;
    function advance(v) {
      const route = path(v);
      for (let i = 1; i < route.length; i++) slide(route[i]);
      return route.length-1;
    }
    advance(perimeter[perimeter.length-1]);
    for (const v of perimeter) {
      const start = root, distance = advance(v);
      if (distance > best) {
        best = distance;
        bestPair = [start,v];
      }
    }
    advance(saved);
    return bestPair;
  }

  return {side, arrow, perimeter, path, slide, longest, get root() { return root; }};
}

if (typeof module !== 'undefined' && module.exports) module.exports = dominoHole;
else if (typeof document === 'undefined') {
  self.onmessage = ({data}) => {
    const {arrow} = dominoHole(data);
    self.postMessage(arrow, [arrow.buffer]);
  };
} else initDominoHole(document.getElementById('domino-hole'), document.currentScript.src);

function initDominoHole(lab, script) {
  const field = id => lab.querySelector('#hole-'+id);
  const buttons = [...lab.querySelectorAll('[data-view]')];
  const animate = field('animate'), play = field('play'), steps = field('steps');
  const speed = field('speed'), caption = field('caption'), side = field('side');
  const viewport = simulationCanvas(lab, paint, {
    hover: (x,y) => highlight(pick(x,y)), leave: () => highlight(-1),
    end(x,y) {
      const v = pick(x,y);
      if (v >= 0) move(v);
    }
  });
  const palette = simulationPalette(lab, 'Arctic Frost', viewport.refresh);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  animate.checked = !reduced.matches;
  let board, route, step, fraction, frame, lastTime, focus = -1, plot;
  let view = 'tiles';
  let worker, tileCache, treeCache;

  function position(v) {
    return '('+(v%board.side+1)+', '+(Math.floor(v/board.side)+1)+')';
  }

  function describe() {
    if (focus >= 0 && focus !== board.root) {
      const distance = board.path(focus).length-1;
      caption.textContent = 'Move to '+position(focus)+' in '+distance+(distance === 1 ? ' slide.' : ' slides.');
    } else if (frame) {
      caption.textContent = 'Moving from '+position(route[0])+' to '+position(route[route.length-1])+'.';
    } else {
      const summary = route.length === 1 ? '' : step === route.length-1
        ? 'Hole moved '+field('distance').value+', '+step+(step === 1 ? ' domino slid. ' : ' dominoes slid. ')
        : step+' of '+(route.length-1)+' dominoes moved. ';
      caption.textContent = summary+'Choose a dot on the boundary to move the hole.';
    }
  }

  function seek(t) {
    const whole = Math.floor(t);
    while (step < whole) slide(route[++step]);
    while (step > whole) slide(route[--step]);
    fraction = t-whole;
    steps.value = step;
    field('count').value = step+' / '+(route.length-1);
    field('position').value = position(board.root);
    viewport.refresh();
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    seek(step);
    play.textContent = step === route.length-1 ? 'Replay' : 'Play';
    describe();
  }

  function tick(now) {
    const dt = Math.max(0,Math.min(0.1,(now-lastTime)/1000));
    lastTime = now;
    // Short routes take about 180 ms per slide, long ones about six seconds total.
    const rate = Number(speed.value) * Math.max(5.5, (route.length-1)/6);
    seek(Math.min(route.length-1, step+fraction+dt*rate));
    if (step === route.length-1) pause();
    else frame = requestAnimationFrame(tick);
  }

  function run() {
    if (step === route.length-1) seek(0);
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
    play.textContent = 'Pause';
    describe();
  }

  function move(v, instant = false) {
    cancelAnimationFrame(frame);
    frame = 0;
    focus = -1;
    route = board.path(v);
    step = 0;
    const u = board.root, n = board.side;
    const distance = Math.abs(v%n-u%n)+Math.abs(Math.floor(v/n)-Math.floor(u/n));
    field('distance').value = distance+' cells';
    steps.max = route.length-1;
    play.disabled = steps.disabled = route.length === 1;
    if (instant || !animate.checked || play.disabled) {
      seek(route.length-1);
      pause();
    } else {
      seek(0);
      run();
    }
  }

  function detour(instant = false) {
    const [a,b] = board.longest();
    for (const v of board.path(a).slice(1)) slide(v);
    move(b,instant);
  }

  function useBoard(next) {
    board = next;
    tileCache = treeCache = null;
    move(board.root,true);
    viewport.reset();
  }

  function stopWorker(message = '') {
    worker?.terminate();
    worker = null;
    field('sample').textContent = 'Sample';
    field('status').textContent = message;
    side.disabled = false;
  }

  function sample() {
    if (worker) return stopWorker('Canceled. The previous board is unchanged.');
    if (!side.reportValidity()) return;
    const n = side.valueAsNumber;
    pause();
    field('status').textContent = '';
    if (n < 201) return useBoard(dominoHole(n));
    try {
      const task = worker = new Worker(script);
      side.disabled = true;
      field('sample').textContent = 'Cancel';
      field('status').textContent = 'Sampling a '+n+' × '+n+' board…';
      task.onmessage = ({data}) => {
        if (task !== worker) return;
        stopWorker();
        useBoard(holeBoard(n,data));
      };
      task.onerror = () => {
        if (task === worker) stopWorker('Sampling failed. Try a smaller board.');
      };
      task.postMessage(n);
    } catch {
      stopWorker('This browser could not start the sampling worker.');
    }
  }

  function highlight(v) {
    if (v === focus) return;
    focus = v;
    describe();
    viewport.refresh();
  }

  function pick(x,y) {
    if (!plot) return -1;
    const dx = (x-plot.left)/plot.cell, dy = (y-plot.top)/plot.cell;
    let closest = -1, best = Math.max(1.5,(5*plot.pixel)**2);
    for (const v of board.perimeter) {
      const dist = (v%board.side-dx)**2+(Math.floor(v/board.side)-dy)**2;
      if (dist < best) {
        best = dist;
        closest = v;
      }
    }
    return closest;
  }

  function setView(mode) {
    view = mode;
    buttons.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.view === mode)));
    field('dual').disabled = view === 'tiles';
    field('edges').disabled = view === 'trees';
    lab.querySelector('[data-palette]').disabled = view === 'trees';
    lab.querySelector('[data-random-palette]').disabled = view === 'trees';
    viewport.refresh();
  }
  buttons.forEach(b => b.onclick = () => setView(b.dataset.view));
  field('sample').onclick = sample;
  field('longest').onclick = () => detour();
  side.onkeydown = e => { if (e.key === 'Enter') sample(); };
  play.onclick = () => frame ? pause() : run();
  steps.oninput = () => {
    seek(steps.valueAsNumber);
    pause();
  };
  animate.onchange = () => {
    if (!animate.checked && frame) {
      seek(route.length-1);
      pause();
    }
  };
  reduced.onchange = e => {
    animate.checked = !e.matches;
    animate.onchange();
  };
  for (const id of ['trail','edges','dual']) field(id).onchange = viewport.refresh;
  document.addEventListener('keydown', e => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.target.matches('input,select,textarea')) return;
    const key = e.key.toLowerCase();
    if (key === 's') sample();
    else if (key === 'l') detour();
    else if (key === 't') setView(buttons[(buttons.findIndex(b => b.dataset.view === view)+1)%3].dataset.view);
    else if (e.target === viewport.canvas) {
      const rim = board.perimeter;
      if (key.startsWith('arrow')) {
        const delta = key === 'arrowright' || key === 'arrowdown' ? 1 : -1;
        const i = rim.indexOf(focus >= 0 ? focus : board.root);
        highlight(rim[(Math.max(i,0)+delta+rim.length)%rim.length]);
      } else if (key === 'enter' && focus >= 0) move(focus);
      else return;
      e.preventDefault();
    }
  });
  setView(view);
  useBoard(dominoHole(Number(side.defaultValue)));
  detour(true);

  function colorIndex(d) {
    return Math.abs(d) === 1 ? (d > 0 ? 0 : 1) : (d > 0 ? 2 : 3);
  }

  // Below three CSS pixels per square, cache a pixel per cell and an
  // optional higher-resolution tree layer. The unoriented tree stays fixed.
  function raster(size, colors, fill) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    // Let the browser convert CSS colors to its native byte order.
    colors.forEach((color,i) => {
      ctx.fillStyle = color;
      ctx.fillRect(i,0,1,1);
    });
    const rgba = new Uint32Array(ctx.getImageData(0,0,colors.length,1).data.buffer);
    const pixels = ctx.createImageData(size,size);
    fill(new Uint32Array(pixels.data.buffer),rgba);
    ctx.putImageData(pixels,0,0);
    return {canvas,ctx,colors};
  }

  function slide(next) {
    const u = board.root, n = board.side;
    board.slide(next);
    if (!tileCache) return;
    const {ctx,colors} = tileCache;
    const d = board.arrow[u];
    ctx.fillStyle = colors[colorIndex(d)];
    ctx.fillRect(u%n,Math.floor(u/n),1,1);
    ctx.fillRect((u+d)%n,Math.floor((u+d)/n),1,1);
    ctx.clearRect(next%n,Math.floor(next/n),1,1);
  }

  function tiles(colors) {
    const {side:n,arrow} = board;
    if (tileCache?.colors !== colors) {
      tileCache = raster(n, colors, (pixels,rgba) => {
        for (let v = 0; v < arrow.length; v += 2) {
          const d = arrow[v];
          if (d) pixels[v] = pixels[v+d] = rgba[colorIndex(d)];
        }
      });
    }
    return tileCache.canvas;
  }

  function trees(tree, dual) {
    const {side:n,arrow} = board;
    if (treeCache?.colors[0] !== tree || treeCache.colors[1] !== dual) {
      treeCache = raster(2*n, [tree,dual], (pixels,rgba) => {
        for (let j = 0; j < n; j++) {
          const odd = j%2;
          if (odd && !dual) continue;
          for (let i = odd; i < n; i += 2) {
            const d = arrow[j*n+i];
            if (!d) continue;
            const start = (2*j+1)*(2*n)+2*i+1;
            const delta = Math.abs(d) === 1 ? d : 2*d;
            const mid = j*n+i+d;
            const exterior = mid < n || mid >= n*(n-1) || mid%n === 0 || mid%n === n-1;
            for (let k = 0; k <= (exterior ? 2 : 4); k++) pixels[start+k*delta] = rgba[odd];
          }
        }
      });
    }
    return treeCache.canvas;
  }

  function paint(ctx,w,h,zoom) {
    const {side:n,arrow,root} = board;
    const cell = Math.max(1,Math.min(w,h)- (n > 100 ? 16 : 0))/(n+1.5);
    const left = (w-(n-1)*cell)/2, top = (h-(n-1)*cell)/2;
    const pixel = 1/(cell*zoom);
    plot = {left,top,cell,pixel};
    const x = v => v%n, y = v => Math.floor(v/n);
    const colors = palette();
    const dark = document.documentElement.dataset.theme === 'dark';
    const ink = '#13213b', paper = '#fff', orange = '#ff8d17';
    const inMotion = fraction ? route[step+1] : -1;
    const trail = field('trail').checked && (step || fraction);
    ctx.translate(left,top);
    ctx.scale(cell,cell);
    ctx.lineJoin = ctx.lineCap = 'round';
    const dense = pixel > 1/3;
    field('edges').disabled = dense || view === 'trees';
    const m = ctx.getTransform();
    const i0 = Math.max(0,2*Math.floor((-m.e/m.a-2)/2));
    const j0 = Math.max(0,2*Math.floor((-m.f/m.d-2)/2));
    const i1 = Math.min(n,Math.ceil((ctx.canvas.width-m.e)/m.a)+2);
    const j1 = Math.min(n,Math.ceil((ctx.canvas.height-m.f)/m.d)+2);

    function circle(v,r,fill,stroke,width) {
      ctx.beginPath();
      ctx.arc(x(v),y(v),r,0,2*Math.PI);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }

    if (view !== 'trees') {
      const edges = field('edges').checked;
      ctx.fillStyle = ink;
      ctx.fillRect(-0.5,-0.5,n,n);
      if (fraction) {
        ctx.fillStyle = paper;
        for (const v of [root,inMotion]) ctx.fillRect(x(v)-0.5,y(v)-0.5,1,1);
      }
      const inset = edges ? Math.min(0.07,0.45*pixel) : 0;
      if (dense) {
        ctx.imageSmoothingEnabled = m.a < 1;
        ctx.drawImage(tiles(colors),-0.5,-0.5,n,n);
      } else for (let j = j0; j < j1; j++) for (let i = i0+j%2; i < i1; i += 2) {
        const v = n*j+i;
        const d = arrow[v];
        if (!d) continue;
        const horizontal = Math.abs(d) === 1;
        const dx = horizontal ? d : 0, dy = horizontal ? 0 : d/n;
        const shift = v === inMotion ? fraction : 0;
        const u = x(v)+Math.min(0,dx)-0.5+dx*shift;
        const t = y(v)+Math.min(0,dy)-0.5+dy*shift;
        ctx.fillStyle = colors[colorIndex(d)];
        ctx.fillRect(u+inset,t+inset,1+Math.abs(dx)-2*inset,1+Math.abs(dy)-2*inset);
      }
      if (view === 'both') {
        ctx.fillStyle = 'rgba(255,255,255,.67)';
        ctx.fillRect(-0.5,-0.5,n,n);
      }
    }

    if (view !== 'tiles') {
      const night = dark && view === 'trees';
      const tree = night ? '#8bd6ff' : '#003d7b', dual = night ? '#ff9b97' : '#ad3541';
      if (dense) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(trees(tree,field('dual').checked ? dual : ''),-0.5,-0.5,n,n);
      } else for (const odd of [1,0]) {
        if (odd && !field('dual').checked) continue;
        ctx.strokeStyle = odd ? dual : tree;
        ctx.lineWidth = Math.max(0.095,0.8*pixel);
        ctx.beginPath();
        for (let j = j0+odd; j < j1; j += 2) for (let i = i0+odd; i < i1; i += 2) {
          const d = arrow[n*j+i];
          if (!d) continue;
          const dx = Math.abs(d) === 1 ? d : 0, dy = dx ? 0 : d/n;
          ctx.moveTo(i,j);
          ctx.lineTo(i+2*dx,j+2*dy);
          if (pixel < 0.17) {
            ctx.moveTo(i+0.84*dx+0.21*dy,j+0.84*dy-0.21*dx);
            ctx.lineTo(i+1.14*dx,j+1.14*dy);
            ctx.lineTo(i+0.84*dx-0.21*dy,j+0.84*dy+0.21*dx);
          }
        }
        ctx.stroke();
      }
    }

    if (trail) {
      ctx.beginPath();
      ctx.moveTo(x(route[0]),y(route[0]));
      for (let i = 1; i <= step; i++) ctx.lineTo(x(route[i]),y(route[i]));
      if (fraction) ctx.lineTo(x(root)+fraction*(x(inMotion)-x(root)),y(root)+fraction*(y(inMotion)-y(root)));
      const width = Math.max(0.23,1.5*pixel);
      ctx.strokeStyle = ink;
      ctx.lineWidth = width+Math.max(0.13,pixel);
      ctx.stroke();
      ctx.strokeStyle = orange;
      ctx.lineWidth = width;
      ctx.stroke();
      circle(route[0],Math.max(0.28,2*pixel),ink,orange,Math.max(0.13,pixel));
    }
    for (let j = 0; j < board.perimeter.length; j += dense ? Math.ceil(4*pixel) : 1) {
      const v = board.perimeter[j];
      if (v === root || (v === route[0] && trail)) continue;
      circle(v,Math.max(0.13,pixel),paper,ink,Math.max(0.055,pixel*0.7));
    }
    if (step < route.length-1) circle(route[route.length-1],Math.max(0.33,3*pixel),orange,ink,Math.max(0.1,pixel));
    if (!fraction || dense) {
      ctx.fillStyle = paper;
      ctx.fillRect(x(root)-0.5,y(root)-0.5,1,1);
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.1;
      ctx.strokeRect(x(root)-0.5,y(root)-0.5,1,1);
      circle(root,Math.max(0.29,3*pixel),ink,orange,Math.max(0.14,1.5*pixel));
    }
    if (focus >= 0 && focus !== root) {
      circle(focus,Math.max(0.45,5*pixel),paper,ink,Math.max(0.15,pixel));
      circle(focus,Math.max(0.28,3*pixel),orange,ink,Math.max(0.06,pixel));
    }
  }
}
