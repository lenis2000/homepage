// Based on Dan Romik's ASM Simulator (2009). See assets/asm/About-ASM-Simulator.rtf.
(() => {
  'use strict';

  // Store northwest corner sums C with a zero row and column at the top and left.
  // All adjacent increments to the right or down must be 0 or 1.
  function extreme(n, high) {
    const c = new Int16Array((n + 1) ** 2);
    for (let i = 0; i <= n; ++i) {
      for (let j = 0; j <= n; ++j) {
        c[i * (n + 1) + j] = high ? Math.min(i, j) : Math.max(0, i + j - n);
      }
    }
    return c;
  }

  function matrix(c) {
    const n = Math.sqrt(c.length) - 1;
    const a = new Int8Array(n * n);
    for (let i = 0; i < n; ++i) {
      for (let j = 0; j < n; ++j) {
        const k = i * (n + 1) + j;
        a[i * n + j] = c[k + n + 2] - c[k + 1] - c[k + n + 1] + c[k];
      }
    }
    return a;
  }

  // Romik's growth rule on corner sums. The free entries of the next array
  // correspond exactly to the +1s, each controlled by an independent coin.
  function grow(c, coins) {
    const n = Math.sqrt(c.length) - 1;
    const b = new Int16Array((n + 2) ** 2);
    for (let i = 1; i <= n + 1; ++i) {
      b[i * (n + 2) + n + 1] = b[(n + 1) * (n + 2) + i] = i;
    }
    for (let i = 0; i < n; ++i) {
      for (let j = 0; j < n; ++j) {
        const k = i * (n + 1) + j;
        const se = c[k + n + 2], nw = c[k];
        const free = se + nw > c[k + 1] + c[k + n + 1];
        b[(i + 1) * (n + 2) + j + 1] = free
          ? nw + (coins ? coins[i * n + j] : Number(Math.random() < 0.5))
          : Math.min(se, nw + 1);
      }
    }
    return b;
  }

  function dominoSample(n) {
    let c = extreme(1, true);
    for (let k = 1; k < n; ++k) c = grow(c);
    return c;
  }

  function heatBath(c, k, stride, up) {
    const north = c[k - stride], west = c[k - 1], south = c[k + stride], east = c[k + 1];
    c[k] = up
      ? Math.min(north + 1, west + 1, south, east)
      : Math.max(north, west, south - 1, east - 1);
  }

  // Scalar reference for small test cases. The browser uses asm-sampler.js,
  // which regenerates the random bits instead of storing sweeps.
  function* uniformSample(n, random = Math.random) {
    const sweeps = [];
    const words = Math.ceil((n - 1) ** 2 / 32);
    for (let horizon = 1; ; horizon *= 2) {
      const lo = extreme(n, false), hi = extreme(n, true);
      for (let t = horizon - 1; t >= 0; --t) {
        if (!sweeps[t]) {
          const bits = new Uint32Array(words);
          for (let i = 0; i < words; ++i) bits[i] = random() * 4294967296;
          sweeps[t] = bits;
        }
        const bits = sweeps[t];
        let bit = 0;
        for (let i = 1; i < n; ++i) {
          for (let j = 1; j < n; ++j, ++bit) {
            const k = i * (n + 1) + j;
            const up = (bits[bit >> 5] >>> (bit & 31)) & 1;
            heatBath(lo, k, n + 1, up);
            heatBath(hi, k, n + 1, up);
          }
        }
        yield horizon;
      }
      if (lo.every((x, k) => x === hi[k])) return lo;
    }
  }

  // Each diamond square is centered at the midpoint of an ASM grid edge.
  // Encode a domino by its two directions from a vertex. 0,1,2,3 = N,E,S,W.
  function dominoes(c, a, coins, visit) {
    const n = Math.sqrt(a.length);
    for (let k = 0; k < a.length; ++k) {
      const i = Math.floor(k / n), j = k % n;
      if (a[k] === 1) {
        visit(i, j, 0, coins[k] ? 3 : 1);
        visit(i, j, 2, coins[k] ? 1 : 3);
      } else if (!a[k]) {
        const p = k + i;
        visit(i, j, c[p + 1] > c[p] ? 2 : 0, c[p + n + 1] > c[p] ? 1 : 3);
      }
    }
  }

  const dx = [0, 1, 0, -1], dy = [-1, 0, 1, 0];

  // Bit d is set for an outward pointing arrow in direction d.
  function arrows(c, n, i, j) {
    const p = i * (n + 1) + j;
    const nw = c[p], ne = c[p + 1], sw = c[p + n + 1], se = c[p + n + 2];
    return (1 - ne + nw) | ((1 - se + ne) << 1) | ((se - sw) << 2) | ((sw - nw) << 3);
  }

  // Retain arrows from even to odd sites. Trace boundary strands before
  // closed loops so a path is never split into two pieces.
  function fullyPacked(c, compact = false) {
    const n = Math.sqrt(c.length) - 1;
    const edges = new Uint8Array(n * n);
    const paths = [];
    let count = 0;
    for (let i = 0; i < n; ++i) {
      for (let j = 0; j < n; ++j) {
        edges[i*n + j] = arrows(c, n, i, j) ^ ((i + j) % 2 ? 15 : 0);
      }
    }
    function trace(i, j, incoming) {
      const start = edges[i*n + j];
      if (start >= 16 || !(start & (1 << incoming))) return;
      const path = compact ? null : [[j + dx[incoming], i + dy[incoming]]];
      // Low four bits encode the segments at this vertex. The high bits
      // mark it visited and retain its strand color in the same byte.
      const tag = 16 | ((count % 4) << 5);
      while (i >= 0 && j >= 0 && i < n && j < n) {
        const k = i*n + j, mask = edges[k];
        if (mask >= 16) break;
        if (path) path.push([j, i]);
        const out = 31 - Math.clz32(mask ^ (1 << incoming));
        edges[k] = mask | tag;
        i += dy[out];
        j += dx[out];
        incoming = out ^ 2;
      }
      if (path) {
        if (i < 0 || j < 0 || i >= n || j >= n) path.push([j, i]);
        paths.push(path);
      }
      count++;
    }
    for (let k = 0; k < n; ++k) {
      trace(0, k, 0);
      trace(k, n - 1, 1);
      trace(n - 1, n - 1 - k, 2);
      trace(n - 1 - k, 0, 3);
    }
    for (let k = 0; k < edges.length; ++k) {
      if (edges[k] < 16) trace(Math.floor(k / n), k % n, 31 - Math.clz32(edges[k]));
    }
    return compact ? {edges, length:count} : paths;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { extreme, matrix, grow, dominoSample, heatBath, uniformSample, dominoes, arrows, fullyPacked };
    return;
  }

  const app = document.getElementById('asm-lab');
  const get = name => document.getElementById('asm-' + name);
  const checked = name => get(name).checked;
  const views = [...app.querySelectorAll('.asm-view')].map(node => ({
    node, select: node.querySelector('select'), canvas: node.querySelector('canvas'),
    button: node.querySelector('button'), image: document.createElement('canvas')
  }));
  const visible = () => views.filter(v => !v.node.hidden);
  const mode = v => v.select.value;
  const order = get('order'), form = app.querySelector('form');
  const dominoLimit = +order.max;
  const palette = get('palette');
  for (const scheme of ColorSchemes) palette.add(new Option(scheme.name, scheme.name));
  palette.value = 'Albina';
  const dark = () => document.documentElement.dataset.theme === 'dark';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let c, a, n, coins, paths, uniform = false, timer, pending, shownUniform = false;
  const workerUrl = new URL('asm-sampler.js', document.currentScript.src);
  let focusCell = -1, spread = 0, transition;

  // The same coordinate frame aligns every view. The outer row of arrow
  // tips is one lattice unit outside the extreme ASM vertex centers.
  function frame(kind, width) {
    const turn = kind === 'aztec' && checked('turn');
    return { turn, unit: width / (turn ? Math.SQRT2 * n + 0.15 : n + 1.2) };
  }

  // Resolve CSS colors (including the height ramp) once, in the same byte
  // order as the ImageData used by the rasterizer.
  function colorTable(styles, paper) {
    const strip = document.createElement('canvas');
    strip.width = styles.length;
    strip.height = 1;
    const brush = strip.getContext('2d');
    brush.fillStyle = paper;
    brush.fillRect(0, 0, strip.width, 1);
    styles.forEach((style, k) => {
      brush.fillStyle = style;
      brush.fillRect(k, 0, 1, 1);
    });
    return new Uint32Array(brush.getImageData(0, 0, strip.width, 1).data.buffer);
  }

  // Invert the vector drawing's diamond coordinates. Each unit square
  // corresponds to a grid edge. Its corner increment tells which endpoint
  // owns that square, and the owner's coin or other increment gives its mate.
  function dominoPixel(x, y, turn, colors, blank, outline, unit) {
    const u = turn ? (x - (n-1)/2)*Math.SQRT2 : x-y;
    const v = turn ? (y - (n-1)/2)*Math.SQRT2 + n-1 : x+y;
    const s = Math.floor(u), t = Math.floor(v);
    const col = (s+t+1)/2, row = (t-s)/2;
    let i, j, down, right;
    if (Number.isInteger(col)) {
      j = col;
      const bottom = row + 0.5;
      if (j < 0 || j >= n || bottom < 0 || bottom > n) return blank;
      const p = bottom*(n+1)+j;
      down = c[p+1] - c[p];
      i = bottom - down;
      const k = i*n+j;
      right = a[k] === 1 ? +(down === coins[k]) : c[k+i+n+1] - c[k+i];
    } else {
      i = row;
      const end = col + 0.5;
      if (i < 0 || i >= n || end < 0 || end > n) return blank;
      const p = i*(n+1)+end;
      right = c[p+n+1] - c[p];
      j = end - right;
      const k = i*n+j;
      down = a[k] === 1 ? +(right === coins[k]) : c[k+i+1] - c[k+i];
    }
    if (outline) {
      const w = right === down ? 1 : 0.5;
      const du = u - (j-i + (right-down)/2);
      const dv = v - (j+i + (right+down-1)/2);
      if (Math.min(w-Math.abs(du), 1.5-w-Math.abs(dv)) < Math.min(0.14, 0.45/unit)) {
        return outline;
      }
    }
    return colors[2*down + right];
  }

  // For subpixel cells, compute the color at each display pixel directly.
  // All interactions still address the original full-resolution arrays.
  function denseView(kind, ctx, width, unit, turn, styles) {
    const {paper, ink, positive, negative, faint, colors} = styles;
    const [blank, line, plus, minus, muted] = colorTable([paper, ink, positive, negative, faint], paper);
    const image = ctx.createImageData(width, width);
    const pixels = new Uint32Array(image.data.buffer);
    const axis = Float64Array.from({length:width}, (_,k) => (k + 0.5 - width/2)/unit + (n-1)/2);
    const frozen = checked('frozen'), highlight = checked('down');
    // When a lattice site lies at the corner of four pixels, retain at
    // least one sample of the dot rather than losing it to aliasing.
    const pixelRadius2 = 0.5/(unit*unit);
    const dot2 = Math.max(0.35**2, pixelRadius2);
    const positive2 = Math.max(0.37**2, pixelRadius2), negative2 = Math.max(0.26**2, pixelRadius2);
    let shade;
    if (kind === 'aztec') {
      const tiles = colorTable(colors, paper);
      const outline = palette.value === 'No Colors' ? colorTable(['#232d4b9c'], '#ffffff')[0] : 0;
      shade = (x, y) => dominoPixel(x, y, turn, tiles, blank, outline, unit);
    } else if (kind === 'loop') {
      if (!paths?.edges) paths = fullyPacked(c, true);
      const lut = colorTable(colors.map(color => color.toLowerCase() === paper ? ink : color), paper);
      const radius = Math.max(0.12, 0.5/unit);
      shade = (x, y) => {
        const i = Math.max(0, Math.min(n-1, Math.round(y)));
        const j = Math.max(0, Math.min(n-1, Math.round(x)));
        const vertex = paths.edges[i*n+j], u = x-j, v = y-i;
        const onPath = (Math.abs(v) <= radius && (vertex & (u > 0 ? 2 : 8))) ||
                       (Math.abs(u) <= radius && (vertex & (v > 0 ? 4 : 1))) ||
                       u*u + v*v <= radius*radius;
        return onPath ? lut[vertex >> 5] : blank;
      };
    } else if (kind === 'height' || kind === 'corner' || kind === 'colors') {
      const three = kind === 'colors';
      const lut = colorTable(three ? colors :
        Array.from({length:n+1}, (_,z) => 'hsl(' + (216 - 191*z/n) + ' 62% 45%)'), paper);
      shade = (x, y) => {
        const i = Math.round(y+0.5), j = Math.round(x+0.5);
        if (i < 0 || j < 0 || i > n || j > n) return blank;
        const sum = c[i*(n+1)+j], z = kind === 'corner' ? sum : i+j-2*sum;
        return lut[three ? z%3 : z];
      };
    } else if (kind === 'triangle' && spread === 0) {
      // The r-th point is frozen iff it attains either extreme possible
      // column. Test those two prefix sums directly, without searching a row.
      shade = (x, y) => {
        const i = Math.round(y), u = x - (n-1-i)/2, rank = Math.round(u);
        if (i < 0 || i >= n || rank < 0 || rank > i) return blank;
        if ((u-rank)**2 + (y-i)**2 > dot2) return blank;
        const p = (i+1)*(n+1)+rank;
        return frozen && (c[p+1] === rank+1 || c[p+n-1-i] === rank) ? minus : plus;
      };
    } else {
      // Below arrowhead resolution the six vertex masks become six tones.
      // The highlight still picks exactly the southward edges.
      const tones = kind === 'ice' ? colorTable(Array.from({length:16}, (_,m) =>
        ink + (38 + m*14).toString(16)), paper) : null;
      shade = (x, y) => {
        const i = Math.round(y), j = Math.round(x);
        if (i < 0 || j < 0 || i >= n || j >= n) return blank;
        const k = i*n+j;
        if (kind === 'ice') {
          const mask = arrows(c,n,i,j);
          return highlight ? (mask & 4 ? minus : muted) : tones[mask];
        }
        const r2 = (x-j)**2 + (y-i)**2;
        if (kind === 'column' || kind === 'triangle') {
          const p = k+i+n+1, rank = c[p];
          if (c[p+1] === rank) return blank;
          if (kind === 'column') return plus;
          if (r2 > dot2) return blank;
          return frozen && (j === rank || j === rank+n-1-i) ? minus : plus;
        }
        const z = a[k];
        if (!z || r2 > (z > 0 ? positive2 : negative2)) return blank;
        return z > 0 ? plus : minus;
      };
    }
    for (let i = 0, k = 0; i < width; i++) {
      const y = axis[i];
      for (let j = 0; j < width; j++) pixels[k++] = shade(axis[j], y);
    }
    ctx.putImageData(image, 0, 0);
  }

  function draw(kind, canvas, width) {
    canvas.width = canvas.height = width;
    const ctx = canvas.getContext('2d');
    const { turn, unit } = frame(kind, width);
    const ink = dark() ? '#eff3fb' : '#222d49';
    const positive = dark() ? '#81cdff' : '#004e8f';
    const negative = dark() ? '#ffa778' : '#b33a19';
    const faint = dark() ? '#ffffff30' : '#002d622b';
    const paper = dark() ? '#1a1a1a' : '#ffffff';
    const colors = kind === 'colors' && palette.value === 'No Colors'
      ? ColorSchemes.find(s => s.name === 'Escher').colors : ColorSchemes[palette.selectedIndex].colors;
    const grid = checked('grid') && unit >= 9;
    const center = (n - 1) / 2;
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, width, width);
    ctx.translate(width / 2, width / 2);
    if (turn) ctx.rotate(Math.PI / 4);
    ctx.scale(unit, unit);
    ctx.translate(-center, -center);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    function line(x, y, u, v) {
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
    }
    function dot(x, y, r) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    function labelFont(size) {
      ctx.font = '600 ' + Math.min(size, 54 / unit) + 'px Arial, sans-serif';
    }

    const corners = ['height', 'colors', 'corner'].includes(kind);
    const size = corners ? n + 1 : n;
    const offset = corners ? -0.5 : 0;
    if (grid && !['aztec', 'ice', 'colors'].includes(kind) && (kind !== 'triangle' || spread === 1)) {
      ctx.beginPath();
      const l = offset - 0.5;
      for (let i = 0; i <= size; ++i) {
        line(l + i, l, l + i, l + size);
        line(l, l + i, l + size, l + i);
      }
      ctx.lineWidth = 1 / unit;
      ctx.strokeStyle = faint;
      ctx.stroke();
    }

    if (unit < 5 && (kind !== 'triangle' || spread === 0 || spread === 1)) {
      denseView(kind, ctx, width, unit, turn, {paper, ink, positive, negative, faint, colors});
    } else if (kind === 'aztec') {
      // The two halves of each domino have centers on adjacent edge midpoints.
      // Work in diamond coordinates to use axis-aligned rectangles.
      ctx.save();
      ctx.rotate(-Math.PI / 4);
      ctx.scale(Math.SQRT1_2, Math.SQRT1_2);
      ctx.strokeStyle = '#232d4b9c';
      ctx.lineWidth = Math.min(0.08, 1.4 / unit);
      dominoes(c, a, coins, (i, j, v, h) => {
        const x = j - i, y = j + i, sx = dx[h], sy = dy[v];
        const horizontal = sx === sy;
        const w = horizontal ? 2 : 1, d = 3 - w;
        const left = x + (sx - sy) / 4 - w / 2;
        const top = y + (sx + sy) / 4 - d / 2;
        ctx.fillStyle = colors[(v === 2 ? 2 : 0) + (h === 1 ? 1 : 0)];
        // Overlap subpixel seams when borders are off.
        const pad = grid ? 0 : 0.52 / unit;
        ctx.fillRect(left - pad, top - pad, w + 2 * pad, d + 2 * pad);
        if (grid || palette.value === 'No Colors') ctx.strokeRect(left, top, w, d);
      });
      ctx.restore();
    } else if (kind === 'ice') {
      const highlight = checked('down');
      function arrow(x, y, direction, highlighted) {
        const ux = dx[direction], uy = dy[direction];
        const color = highlight ? (highlighted ? negative : faint) : ink;
        ctx.lineWidth = highlighted && highlight ? 0.12 : 0.045;
        ctx.strokeStyle = color;
        ctx.beginPath();
        line(x - ux / 2, y - uy / 2, x + ux / 2, y + uy / 2);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x + ux * 0.2, y + uy * 0.2);
        ctx.lineTo(x - ux * 0.12 + uy * 0.13, y - uy * 0.12 - ux * 0.13);
        ctx.lineTo(x - ux * 0.12 - uy * 0.13, y - uy * 0.12 + ux * 0.13);
        ctx.fill();
      }
      for (let i = 0; i < n; ++i) {
        arrow(-0.5, i, 1, false);
        arrow(i, -0.5, 0, false);
        for (let j = 0; j < n; ++j) {
          const mask = arrows(c, n, i, j);
          arrow(j + 0.5, i, mask & 2 ? 1 : 3, false);
          arrow(j, i + 0.5, mask & 4 ? 2 : 0, !!(mask & 4));
        }
      }
    } else if (kind === 'loop') {
      if (!paths || paths.edges) paths = fullyPacked(c);
      ctx.lineWidth = 0.24;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      paths.forEach((path, index) => {
        const color = colors[index % 4];
        ctx.strokeStyle = color.toLowerCase() === paper ? ink : color;
        ctx.beginPath();
        for (const [x, y] of path) ctx.lineTo(x, y);
        ctx.stroke();
      });
    } else {
      const digits = String(n).length;
      labelFont(['height', 'corner', 'triangle'].includes(kind) ? Math.min(0.55, 1.34 / digits) : 0.56);
      for (let i = 0; i < size; ++i) {
        let rank = 0;
        for (let j = 0; j < size; ++j) {
          const p = i * (n + 1) + j;
          const height = i + j - 2 * c[p];
          const x = j + offset, y = i + offset;
          if (corners) {
            const z = kind === 'corner' ? c[p] : height;
            if (kind === 'colors') ctx.fillStyle = colors[z % 3];
            else ctx.fillStyle = 'hsl(' + (216 - 191 * z / n) + ' 62% 45%)';
            ctx.globalAlpha = kind !== 'colors' && unit >= 22 ? 0.18 : 1;
            ctx.fillRect(x - 0.5, y - 0.5, 1 + 0.45 / unit, 1 + 0.45 / unit);
            ctx.globalAlpha = 1;
            if (kind !== 'colors' && unit >= 22) {
              ctx.fillStyle = ink;
              ctx.fillText(z, x, y);
            }
          } else if (kind === 'triangle' || kind === 'column') {
            const down = c[p + n + 2] - c[p + n + 1];
            if (kind === 'column') {
              ctx.fillStyle = down ? positive : faint;
              if (unit > 13) ctx.fillText(down, x, y);
              else if (down) ctx.fillRect(x - 0.5, y - 0.5, 1, 1);
            } else if (down) {
              const frozen = j === rank || j === rank + n - 1 - i;
              ctx.fillStyle = frozen && checked('frozen') ? negative : positive;
              const pos = (1 - spread) * (rank + (n - 1 - i) / 2) + spread * j;
              if (unit >= 19) ctx.fillText(j + 1, pos, y);
              else dot(pos, y, 0.35);
              ++rank;
            }
          } else {
            const z = a[i * n + j];
            ctx.fillStyle = z > 0 ? positive : z < 0 ? negative : faint;
            if (kind === 'dots' || unit < 17) {
              if (z) dot(x, y, z > 0 ? 0.37 : 0.26);
            } else ctx.fillText(z < 0 ? '−1' : z, x, y);
          }
        }
      }
    }

    if (kind === 'triangle' && spread < 1) return;
    function outline(color) {
      ctx.lineWidth = 5 / unit;
      ctx.strokeStyle = '#ffffffcc';
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6 / unit;
      ctx.stroke();
    }
    if (checked('circle')) {
      ctx.beginPath();
      ctx.arc(center, center, n / 2, 0, Math.PI * 2);
      outline('#112a63');
    }
    if (checked('cp')) {
      ctx.beginPath();
      for (const sx of [-1, 1]) {
        for (const sy of [-1, 1]) {
          ctx.moveTo(center, center + sy * n / 2);
          for (let t = 1; t <= 200; ++t) {
            const x = t / 200, y = (1 - x + Math.sqrt((1 - x) * (1 + 3 * x))) / 2;
            ctx.lineTo(center + sx * x * n / 2, center + sy * y * n / 2);
          }
        }
      }
      outline('#b13817');
    }
  }

  function inspect(k) {
    focusCell = k;
    const i = Math.floor(k / n), j = k % n;
    get('position').textContent = k < 0 ? 'Hover or use the arrow keys to inspect a cell.'
      : 'A(' + (i + 1) + ', ' + (j + 1) + ') = ' + a[k] + (a[k] === 1 ? '  ·  flippable pair' : '');
    for (const v of visible()) {
      const ctx = v.canvas.getContext('2d');
      const w = v.canvas.width;
      ctx.drawImage(v.image, 0, 0);
      if (k < 0 || (mode(v) === 'triangle' && spread !== 1)) continue;
      const { turn, unit } = frame(mode(v), w);
      ctx.save();
      ctx.translate(w / 2, w / 2);
      if (turn) ctx.rotate(Math.PI / 4);
      ctx.translate((j - (n - 1) / 2) * unit, (i - (n - 1) / 2) * unit);
      if (mode(v) === 'aztec') ctx.rotate(Math.PI / 4);
      const d = Math.max(7, unit * (mode(v) === 'aztec' ? Math.SQRT2 : 1));
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 6;
      ctx.strokeRect(-d / 2, -d / 2, d, d);
      ctx.strokeStyle = '#bd4800';
      ctx.lineWidth = 3;
      ctx.strokeRect(-d / 2, -d / 2, d, d);
      ctx.restore();
    }
  }

  function render() {
    const kinds = visible().map(mode);
    const hasTriangle = kinds.includes('triangle');
    const hasIce = kinds.includes('ice');
    get('triangle-options').hidden = !hasTriangle;
    get('ice-options').hidden = !hasIce;
    get('turn-label').hidden = !kinds.includes('aztec');
    get('reroll').hidden = !kinds.includes('aztec');
    palette.parentElement.hidden = !kinds.some(k => ['aztec', 'loop', 'colors'].includes(k));
    const tips = [];
    if (hasTriangle) tips.push('Click the triangle to spread or gather its rows.');
    if (hasIce) tips.push(checked('down') ? 'Down arrows are highlighted.' : 'Click the ice to highlight down arrows.');
    if (kinds.includes('aztec')) tips.push('Shuffle domino pairs to see another compatible tiling.');
    for (const v of visible()) {
      const width = Math.max(1, Math.round(v.canvas.clientWidth * Math.max(devicePixelRatio, 2)));
      const kind = mode(v);
      if (kind === 'ice' && !checked('down') && frame(kind, width).unit < 5) {
        tips.push('At this scale six shades distinguish the six arrow configurations.');
      }
      if (v.canvas.width !== width || v.canvas.height !== width) v.canvas.width = v.canvas.height = width;
      // Coin flips only change the domino view. Reuse the other pane
      // while the user shuffles, changes a palette or spreads the triangle.
      const key = [kind, width, dark(), checked('grid'), checked('circle'), checked('cp'),
        kind === 'ice' && checked('down'), kind === 'triangle' && spread,
        kind === 'triangle' && checked('frozen'),
        (kind === 'loop' || kind === 'colors') && palette.selectedIndex].join('/');
      if (kind === 'aztec' || v.lastMatrix !== a || key !== v.lastKey) {
        draw(kind, v.image, width);
        v.lastMatrix = a;
        v.lastKey = key;
      }
      v.canvas.setAttribute('aria-label', v.select.selectedOptions[0].text + ', order ' + n);
    }
    if (kinds.includes('loop')) tips.push(n + ' boundary paths and ' + (paths.length - n) + ' closed loops.');
    if (!tips.length) tips.push('Choose two views to compare the same matrix.');
    get('hint').textContent = tips.join(' ');
    inspect(focusCell);
  }

  function reroll() {
    coins = new Uint8Array(a.length);
    for (let k = 0; k < a.length; ++k) if (a[k] === 1) coins[k] = Math.random() < 0.5;
    render();
  }

  function ready() {
    get('cancel').hidden = true;
    get('status').textContent = 'n = ' + n + (shownUniform ? ' · uniform ASM' : ' · domino measure');
    get('step').disabled = get('play').disabled = n >= dominoLimit || shownUniform;
    get('jump').disabled = n + 10 > dominoLimit || shownUniform;
  }

  function display(corners) {
    c = corners;
    a = matrix(c);
    n = Math.sqrt(a.length);
    order.value = n;
    paths = null;
    focusCell = -1;
    let plus = 0;
    for (let k = 0; k < a.length; ++k) plus += a[k] === 1;
    get('plus').textContent = plus;
    get('minus').textContent = plus - n;
    get('count').textContent = plus;
    shownUniform = uniform;
    ready();
    reroll();
  }

  function stop() {
    clearInterval(timer);
    timer = null;
    get('play').textContent = 'Play';
    if (pending) {
      pending.terminate();
      pending = null;
      ready();
    }
  }

  function sample() {
    stop();
    if (!form.reportValidity()) return;
    const size = +order.value;
    if (!uniform && !c) {
      display(dominoSample(size));
      return;
    }
    try {
      pending = new Worker(workerUrl);
    } catch (error) {
      get('status').textContent = 'Cannot start the sampler. ' + error.message;
      return;
    }
    const worker = pending;
    get('cancel').hidden = false;
    get('step').disabled = get('jump').disabled = get('play').disabled = true;
    const status = 'Sampling n = ' + size + ' · ';
    get('status').textContent = status + 'starting…';
    worker.onmessage = ({data}) => {
      if (pending !== worker) return;
      if (data.status) {
        get('status').textContent = status + data.status;
        return;
      }
      stop();
      if (data.result) display(data.result);
      else get('status').textContent = 'Sampling failed. ' + data.error;
    };
    worker.onerror = e => {
      if (pending !== worker) return;
      stop();
      get('status').textContent = 'Sampling failed. ' + e.message;
    };
    worker.postMessage({n:size,uniform});
  }

  function chooseLaw(next) {
    uniform = next;
    order.max = uniform ? 800 : dominoLimit;
    get('uniform').setAttribute('aria-pressed', uniform);
    get('domino').setAttribute('aria-pressed', !uniform);
    get('growth').hidden = uniform;
    get('law').textContent = uniform
      ? 'Uniform matrices up to order 800. Large samples can take several minutes.'
      : 'Uniform tilings up to order 4,000. Grow one order at a time or sample directly.';
    sample();
  }

  function step(count) {
    let next = c;
    for (let i = 0; i < count; ++i) next = grow(next, i === 0 ? coins : null);
    display(next);
    if (n === +order.max) stop();
  }

  function animateTriangle() {
    cancelAnimationFrame(transition);
    const target = Number(checked('spread'));
    const start = performance.now(), initial = spread;
    function move(now) {
      const t = reduceMotion.matches ? 1 : Math.min(1, (now - start) / 440);
      spread = initial + (target - initial) * t * t * (3 - 2 * t);
      render();
      if (t < 1) transition = requestAnimationFrame(move);
    }
    move(start);
  }

  function toggleView(v) {
    const expand = v.button.getAttribute('aria-pressed') === 'false';
    for (const pane of views) pane.node.hidden = expand && v !== pane;
    v.button.setAttribute('aria-pressed', expand);
    v.button.title = expand ? 'Show both views' : 'Expand view';
    v.button.setAttribute('aria-label', v.button.title + ' (' + v.select.selectedOptions[0].text + ')');
    v.button.textContent = expand ? '↙' : '⛶';
    render();
  }

  function locate(v, event) {
    const rect = v.canvas.getBoundingClientRect();
    const { turn, unit } = frame(mode(v), rect.width);
    const x = (event.clientX - rect.left - rect.width / 2) / unit;
    const y = (event.clientY - rect.top - rect.height / 2) / unit;
    const xx = (turn ? (x + y) * Math.SQRT1_2 : x) + (n - 1) / 2;
    const yy = (turn ? (y - x) * Math.SQRT1_2 : y) + (n - 1) / 2;
    const j = Math.round(xx), i = Math.round(yy);
    if (mode(v) === 'aztec') {
      // The two dominoes of a +1 fill a rhombus of Manhattan radius one.
      for (const r of [Math.floor(yy), Math.ceil(yy)]) {
        for (const s of [Math.floor(xx), Math.ceil(xx)]) {
          if (r >= 0 && r < n && s >= 0 && s < n && a[r * n + s] === 1 &&
              Math.abs(xx - s) + Math.abs(yy - r) < 1) return r * n + s;
        }
      }
    }
    return i >= 0 && j >= 0 && i < n && j < n ? i * n + j : -1;
  }

  function activate(v, k) {
    if (mode(v) === 'ice') get('down').click();
    else if (mode(v) === 'triangle') get('spread').click();
    else if (a[k] === 1) {
      coins[k] ^= 1;
      focusCell = k;
      render();
    }
  }

  for (const v of views) {
    v.select.onchange = render;
    v.button.onclick = () => toggleView(v);
    v.canvas.onpointermove = e => {
      if (e.pointerType === 'touch') return;
      const k = locate(v, e);
      if (k !== focusCell) inspect(k);
    };
    v.canvas.onpointerleave = () => inspect(-1);
    v.canvas.onclick = e => activate(v, locate(v, e));
    v.canvas.onkeydown = e => {
      if (e.key === 'Enter') activate(v, focusCell);
      else if (e.key.startsWith('Arrow')) {
        const k = Math.max(0, focusCell);
        const i = Math.floor(k / n), j = k % n;
        const dir = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key);
        const clamp = x => Math.max(0, Math.min(x, n - 1));
        inspect(focusCell < 0 ? 0 : clamp(i + dy[dir]) * n + clamp(j + dx[dir]));
      } else return;
      e.preventDefault();
    };
  }

  form.onsubmit = e => { e.preventDefault(); sample(); };
  get('cancel').onclick = stop;
  order.oninput = stop;
  get('again').onclick = sample;
  get('uniform').onclick = () => chooseLaw(true);
  get('domino').onclick = () => chooseLaw(false);
  get('start').onclick = () => { stop(); display(extreme(1, true)); };
  get('step').onclick = () => step(1);
  get('jump').onclick = () => step(10);
  get('play').onclick = () => {
    if (timer) return stop();
    get('play').textContent = 'Pause';
    timer = setInterval(() => step(1), 330);
  };
  get('reroll').onclick = reroll;
  get('color').onclick = () => {
    palette.selectedIndex = (palette.selectedIndex + 1 + Math.floor(Math.random() * (palette.length - 1))) % palette.length;
    render();
  };
  palette.onchange = render;
  for (const box of app.querySelectorAll('input[type=checkbox]')) box.onchange = render;
  get('spread').onchange = animateTriangle;
  const dialog = app.querySelector('dialog');
  get('help').onclick = () => dialog.showModal();
  dialog.querySelector('button').onclick = () => dialog.close();
  document.addEventListener('keydown', e => {
    if (dialog.open || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input,select,textarea') || e.target.isContentEditable) return;
    const key = e.key.toLowerCase();
    if (key === 's') sample();
    else if (key === 'd') reroll();
    else if (key === 'a' && !uniform) get('step').click();
    else if (key === 'g' && !uniform) get('play').click();
    else if (key === 'c') get('color').click();
    else if (key === '?') dialog.showModal();
    else if (key === 'escape' && pending) stop();
    else if (key === 'escape' && visible().length === 1) toggleView(visible()[0]);
    else return;
    e.preventDefault();
  });

  function save(blob, suffix, size) {
    const link = document.createElement('a');
    link.download = 'asm-' + size + '.' + suffix;
    link.href = URL.createObjectURL(blob);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  }
  get('csv').onclick = () => {
    const rows = Array.from({length: n}, (_, i) => a.subarray(i * n, (i + 1) * n).join(','));
    save(new Blob([rows.join('\n')], {type: 'text/csv'}), 'csv', n);
  };
  get('png').onclick = () => {
    const side = 2048, size = n;
    const output = document.createElement('canvas'), pane = document.createElement('canvas');
    output.width = side * visible().length;
    output.height = side;
    visible().forEach((v, i) => {
      draw(mode(v), pane, side);
      output.getContext('2d').drawImage(pane, i * side, 0);
    });
    output.toBlob(blob => save(blob, 'png', size));
  };
  chooseLaw(false);
  new ResizeObserver(render).observe(app.querySelector('figure'));
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  document.fonts.ready.then(render);
})();
