// Shared by /domino/ (Aztec coordinates in half cells) and /domino-draw/
// (pairs of unit cells). No Three.js objects are needed until 3D is enabled.
window.DominoSurface = (() => {
  // Each tile has six vertices. In this order the signed height offsets from
  // the lower left corner are identical for horizontal and vertical tiles.
  const longSide = [2, 1, 0, 0, 1, 2];
  const shortSide = [1, 1, 1, 0, 0, 0];
  const offsets = [1, 2, 1, 0, -1, 0];
  const signs = [1, -1, -1, 1];
  // Keep the two viewers' original diagonals and winding, including the
  // vertical folds at the midpoints of the long sides.
  const aztecFaces = [
    [2, 0, 3, 3, 5, 0, 2, 0, 1, 3, 5, 4],
    [3, 5, 2, 2, 0, 5, 3, 5, 4, 2, 0, 1]
  ];
  const drawFaces = [
    [2, 0, 5, 2, 5, 3, 2, 1, 0, 3, 4, 5],
    [5, 0, 2, 5, 2, 3, 5, 4, 3, 0, 1, 2]
  ];

  // Store the signed height change across each lattice edge once. Zero
  // denotes a missing edge. The one-cell border makes all four reads safe.
  class HeightGrid {
    constructor(size) {
      this.right = new Int8Array(size);
      this.up = new Int8Array(size);
      this.heights = new Int32Array(size);
      this.queue = new Int32Array(size);
    }

    integrate(xs, ys, types, minX, minY, stride, bases) {
      const { right, up, heights, queue } = this;
      right.fill(0);
      up.fill(0);
      const origin = stride + 1 - minX - minY * stride;
      let root = Infinity;
      for (let i = 0; i < types.length; i++) {
        const v = origin + xs[i] + ys[i] * stride;
        bases[i] = v;
        root = Math.min(root, v);
        const s = signs[types[i]];
        if (types[i] < 2) {
          right[v] = -s;
          right[v + 1] = s;
          right[v + stride] = s;
          right[v + stride + 1] = -s;
          up[v] = up[v + 2] = s;
          up[v + 1] = 3 * s;
        } else {
          right[v] = right[v + 2 * stride] = s;
          right[v + stride] = 3 * s;
          up[v] = up[v + stride + 1] = -s;
          up[v + stride] = up[v + 1] = s;
        }
      }

      // Integrate from the leftmost vertex on the bottom row. Each vertex
      // enters the queue just once, including on long thin regions.
      const unseen = 0x7fffffff;
      heights.fill(unseen);
      heights[root] = 0;
      queue[0] = root;
      let tail = 1;
      for (let head = 0; head < tail; head++) {
        const v = queue[head], h = heights[v];
        if (right[v] && heights[v + 1] === unseen) {
          heights[v + 1] = h + right[v];
          queue[tail++] = v + 1;
        }
        if (right[v - 1] && heights[v - 1] === unseen) {
          heights[v - 1] = h - right[v - 1];
          queue[tail++] = v - 1;
        }
        if (up[v] && heights[v + stride] === unseen) {
          heights[v + stride] = h + up[v];
          queue[tail++] = v + stride;
        }
        if (up[v - stride] && heights[v - stride] === unseen) {
          heights[v - stride] = h - up[v - stride];
          queue[tail++] = v - stride;
        }
      }
      for (let i = 0; i < bases.length; i++) {
        const h = heights[bases[i]];
        bases[i] = h === unseen ? 0 : h;
      }
    }
  }

  // With nonzero winding, the order in which BFS reaches each vertex matters.
  // Reproduce the original edge order around a hole or in a CSV import. Each
  // tile contributes seven undirected edges. Linked lists in typed arrays
  // avoid millions of string keys and short-lived objects for large regions.
  const horizontalEdges = [2, 1, 1, 0, 3, 4, 4, 5, 2, 3, 1, 4, 0, 5];
  const verticalEdges = [5, 4, 4, 3, 0, 1, 1, 2, 5, 0, 4, 1, 3, 2];
  const aztecVerticalEdges = [5, 0, 4, 1, 3, 2, 5, 4, 4, 3, 0, 1, 1, 2];

  function integrateOrdered(data, size, stride, sparse) {
    const { count, x, y, types, bases, aztec } = data;
    const { minX, minY } = data.bounds;
    // Far-apart components need storage proportional to the actual tile count.
    const ids = sparse ? new Map() : null;
    const capacity = sparse ? count * 6 : size;
    function vertex(px, py) {
      if (!ids) return (py - minY) * stride + px - minX;
      const key = px + ',' + py;
      if (!ids.has(key)) ids.set(key, ids.size);
      return ids.get(key);
    }

    const first = new Int32Array(capacity).fill(-1);
    const next = new Int32Array(14 * count);
    const target = new Int32Array(14 * count);
    const step = new Int8Array(14 * count);
    let edge = 0;
    function prepend(a, b, dh) {
      next[edge] = first[a];
      target[edge] = b;
      step[edge] = dh;
      first[a] = edge++;
    }

    const corners = new Int32Array(6 * count);
    let rootX = Infinity;
    for (let i = count - 1; i >= 0; i--) {
      if (y[i] === minY) rootX = Math.min(rootX, x[i]);
      const vertical = types[i] >= 2;
      const dx = vertical ? shortSide : longSide;
      const dy = vertical ? longSide : shortSide;
      for (let j = 0; j < 6; j++) corners[6 * i + j] = vertex(x[i] + dx[j], y[i] + dy[j]);
      const edges = vertical ? (aztec ? aztecVerticalEdges : verticalEdges) : horizontalEdges;
      for (let j = edges.length - 2; j >= 0; j -= 2) {
        const a = edges[j], b = edges[j + 1];
        const dh = signs[types[i]] * (offsets[b] - offsets[a]);
        prepend(corners[6 * i + a], corners[6 * i + b], dh);
        prepend(corners[6 * i + b], corners[6 * i + a], -dh);
      }
    }

    const root = vertex(rootX, minY);
    const unseen = 0x7fffffff;
    const heights = new Int32Array(capacity).fill(unseen);
    const queue = new Int32Array(capacity);
    heights[root] = 0;
    queue[0] = root;
    let tail = 1;
    for (let head = 0; head < tail; head++) {
      const v = queue[head];
      for (let e = first[v]; e !== -1; e = next[e]) {
        const w = target[e];
        if (heights[w] !== unseen) continue;
        heights[w] = heights[v] + step[e];
        queue[tail++] = w;
      }
    }
    for (let i = 0; i < corners.length; i++) {
      const h = heights[corners[i]];
      corners[i] = h === unseen ? 0 : h;
    }
    for (let i = 0; i < count; i++) bases[i] = corners[6 * i + 3];
    return corners;
  }

  class TileData {
    constructor(count, aztec) {
      this.count = count;
      this.aztec = aztec;
      this.x = new Float64Array(count);
      this.y = new Float64Array(count);
      this.types = new Uint8Array(count);
      this.bases = new Int32Array(count);
    }

    prepare(tiles, { ordered = false, importHeights } = {}) {
      const { x, y, types, aztec } = this;
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      let customUnits = false;
      for (let i = 0; i < tiles.length; i++) {
        const d = tiles[i];
        if (aztec) {
          x[i] = d.x / 2;
          y[i] = d.y / 2;
          types[i] = d.w > d.h ? (d.color === 'green' ? 1 : 0) : (d.color === 'yellow' ? 2 : 3);
          if (importHeights && (!Number.isInteger(x[i]) || !Number.isInteger(y[i]) ||
              !((d.w === 4 && d.h === 2) || (d.w === 2 && d.h === 4)))) customUnits = true;
        } else {
          x[i] = Math.min(d.x1, d.x2);
          y[i] = Math.min(d.y1, d.y2);
          types[i] = d.type;
        }
        minX = Math.min(minX, x[i]);
        maxX = Math.max(maxX, x[i] + (types[i] < 2 ? 2 : 1));
        minY = Math.min(minY, y[i]);
        maxY = Math.max(maxY, y[i] + (types[i] < 2 ? 1 : 2));
      }
      this.bounds = { minX, minY, maxX, maxY };
      const stride = maxX - minX + 3;
      const size = stride * (maxY - minY + 3);
      const sparse = size > 16 * tiles.length + 1024;
      this.heightMap = null;
      this.cornerHeights = null;
      if (customUnits) {
        this.heightMap = importHeights(tiles);
      } else if (ordered || importHeights || sparse) {
        this.cornerHeights = integrateOrdered(this, size, stride, sparse);
      } else {
        if (!this.grid || this.grid.queue.length < size) this.grid = new HeightGrid(size);
        this.grid.integrate(x, y, types, minX, minY, stride, this.bases);
      }
      this.tiles = tiles;
    }
  }

  // A single indexed mesh accommodates arbitrary imported vertex heights as
  // well as the per-domino height gradient of the Aztec diamond viewer.
  class Aztec extends TileData {
    constructor(count) {
      super(count, true);
      const Index = count * 6 > 65535 ? Uint32Array : Uint16Array;
      this.averages = new Float32Array(count);
      this.faces = new THREE.BufferGeometry();
      this.faces.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 18), 3));
      this.faces.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(count * 18), 3, true));
      this.faces.setIndex(new THREE.BufferAttribute(new Index(count * 12), 1));
    }

    updateGeometry(order) {
      const { faces, types, heightMap, cornerHeights } = this;
      const positions = faces.attributes.position.array;
      const indices = faces.index.array;
      const scale = 30 / order;
      this.minHeight = Infinity;
      this.maxHeight = -Infinity;
      for (let i = 0; i < types.length; i++) {
        const type = types[i], vertical = type >> 1;
        const dx = vertical ? shortSide : longSide;
        const dy = vertical ? longSide : shortSide;
        const x = this.x[i], y = this.y[i];
        const base = this.bases[i];
        const unit = heightMap ? Math.max(this.tiles[i].w, this.tiles[i].h) / 4 : 1;
        let total = 0;
        for (let j = 0; j < 6; j++) {
          const px = x + dx[j], py = y + dy[j];
          let h = base + signs[type] * offsets[j];
          if (cornerHeights) h = cornerHeights[6 * i + j];
          if (heightMap) h = heightMap.get(Math.round(2 * px / unit) + ',' + Math.round(2 * py / unit)) || 0;
          const p = 18 * i + 3 * j;
          positions[p] = (px - 0.5) * scale;
          positions[p + 1] = h * scale;
          positions[p + 2] = (py + 1.5) * scale;
          total += h;
        }
        const face = aztecFaces[vertical];
        for (let j = 0; j < 12; j++) indices[12 * i + j] = i * 6 + face[j];
        this.averages[i] = total / 6;
        this.minHeight = Math.min(this.minHeight, this.averages[i]);
        this.maxHeight = Math.max(this.maxHeight, this.averages[i]);
      }
      faces.attributes.position.needsUpdate = true;
      faces.index.needsUpdate = true;
      faces.computeBoundingBox();
      if (!faces.boundingSphere) faces.boundingSphere = new THREE.Sphere();
      faces.boundingBox.getBoundingSphere(faces.boundingSphere);
      this.heightMap = null;
      this.cornerHeights = null;
      this.paletteKey = null;
    }

    setColors(colors, gradient = false) {
      const key = colors.join(',') + gradient;
      if (this.paletteKey === key) return;
      const palette = colors.map(c => new THREE.Color(c || '#888888'));
      const rgb = this.faces.attributes.color;
      const range = this.maxHeight - this.minHeight;
      const color = new THREE.Color();
      for (let i = 0; i < this.count; i++) {
        const base = palette[this.types[i]];
        color.copy(base);
        if (gradient && range > 0) {
          const t = (this.averages[i] - this.minHeight) / range;
          color.multiplyScalar(0.4).lerp(base, t);
        }
        const hex = color.getHex();
        for (let j = 18 * i; j < 18 * (i + 1); j += 3) {
          rgb.array[j] = hex >> 16;
          rgb.array[j + 1] = (hex >> 8) & 255;
          rgb.array[j + 2] = hex & 255;
        }
      }
      rgb.needsUpdate = true;
      this.paletteKey = key;
    }
  }

  // In the region editor all copies of one type differ only by translation.
  // Share one vec3 per tile between the fold triangles and their outlines.
  // This avoids streaming positions, normals, colors and indices on every flip.
  function createBatch(type, capacity) {
    const points = new Float32Array(18);
    const vertical = type >> 1;
    for (let j = 0; j < 6; j++) {
      points[3 * j] = vertical ? shortSide[j] : longSide[j];
      points[3 * j + 1] = signs[type] * offsets[j] * 0.5;
      points[3 * j + 2] = vertical ? longSide[j] : shortSide[j];
    }
    const faces = new THREE.InstancedBufferGeometry();
    faces.setAttribute('position', new THREE.BufferAttribute(points, 3));
    faces.setIndex(drawFaces[vertical]);
    faces.computeVertexNormals();

    const edges = new THREE.InstancedBufferGeometry();
    edges.setAttribute('position', new THREE.EdgesGeometry(faces, 15).attributes.position);
    const translations = new THREE.InstancedBufferAttribute(new Float32Array(3 * capacity), 3);
    translations.setUsage(THREE.DynamicDrawUsage);
    for (const geometry of [faces, edges]) {
      geometry.setAttribute('tileOffset', translations);
      geometry.instanceCount = 0;
    }
    return { type, faces, edges, translations, count: 0 };
  }

  class Region extends TileData {
    constructor(count) {
      super(count, false);
      this.batches = signs.map((_, type) => createBatch(type, count));
      this.box = new THREE.Box3();
      this.sphere = new THREE.Sphere();
    }

    // Both the line and surface shaders use the same object-space offset.
    static translateVertices(shader) {
      shader.vertexShader = 'attribute vec3 tileOffset;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', 'vec3 transformed = position + tileOffset;'
      );
    }

    updateGeometry() {
      const { minX, minY, maxX, maxY } = this.bounds;
      const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
      const { batches, types, x, y, bases } = this;
      for (const batch of batches) batch.count = 0;
      let low = Infinity, high = -Infinity;
      for (let i = 0; i < types.length; i++) {
        const batch = batches[types[i]];
        const base = bases[i];
        const bottom = base - (signs[types[i]] > 0 ? 1 : 2);
        low = Math.min(low, bottom);
        high = Math.max(high, bottom + 3);
        const k = 3 * batch.count++;
        const a = batch.translations.array;
        a[k] = x[i] - cx;
        a[k + 1] = base * 0.5;
        a[k + 2] = y[i] - cy;
      }
      this.cornerHeights = null;

      // Shader translations are invisible to Three's automatic bounds.
      this.box.min.set(minX - cx, low * 0.5, minY - cy);
      this.box.max.set(maxX - cx, high * 0.5, maxY - cy);
      this.box.getBoundingSphere(this.sphere);
      for (const { count, faces, edges, translations } of batches) {
        for (const geometry of [faces, edges]) {
          geometry.instanceCount = count;
          geometry.boundingBox = this.box;
          geometry.boundingSphere = this.sphere;
        }
        if (count) {
          translations.updateRange.count = 3 * count;
          translations.needsUpdate = true;
        }
      }
    }
  }

  return { Aztec, Region };
})();
