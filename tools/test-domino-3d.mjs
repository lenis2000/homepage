// Run with node --test tools/test-domino-3d.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import THREE from '../js/three.min.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const { Aztec, Region } = new Function('THREE', 'window',
  read('js/domino-surface.js') + '\nreturn window.DominoSurface;')(THREE, {});
const page = read('s/domino.md');
// The original string-keyed integration is still used for 2D labels.
const reference = new Function(page.slice(page.indexOf('function calculateHeightFunction('),
  page.indexOf('function readSamplingWeights(')) + 'return calculateHeightFunction;')();

function tile(x, y, vertical = false) {
  const type = (vertical ? 2 : 0) + ((x + y) & 1);
  return { x1: x, y1: y, x2: x + !vertical, y2: y + vertical, type };
}

function aztecTile({ x1, y1, type }) {
  return { x: 2 * x1, y: 2 * y1, w: type < 2 ? 4 : 2, h: type < 2 ? 2 : 4,
    color: ['blue', 'green', 'yellow', 'red'][type] };
}

function diamond(n) {
  const tiles = [];
  for (let y = -n; y < n; y++) {
    const k = Math.min(y + n + 1, n - y);
    for (let x = -k; x < k; x += 2) tiles.push(aztecTile(tile(x, y)));
  }
  return tiles;
}

function checkAztec(tiles, imported = false) {
  const heights = reference(tiles);
  const surface = new Aztec(tiles.length);
  surface.prepare(tiles, imported ? { importHeights: reference } : {});
  surface.updateGeometry(30); // unit scale
  const { attributes, index } = surface.faces;
  const p = attributes.position.array;
  for (const [i, d] of tiles.entries()) {
    // Original vertex and triangle order, including the two vertical folds.
    const points = d.w > d.h
      ? [[0, 2], [4, 2], [4, 0], [0, 0], [2, 2], [2, 0]]
      : [[0, 0], [0, 4], [2, 4], [2, 0], [0, 2], [2, 2]];
    const unit = Math.max(d.w, d.h) / 4;
    const expected = points.map(([dx, dy]) => {
      const x = d.x + dx, y = d.y + dy;
      const h = heights.get(Math.round(x / unit) + ',' + Math.round(y / unit)) || 0;
      return [x / 2 - 0.5, h, y / 2 + 1.5];
    });
    const actual = Array.from(index.array.slice(i * 12, i * 12 + 12),
      j => Array.from(p.slice(3 * j, 3 * j + 3)));
    assert.deepEqual(actual, [0, 1, 3, 3, 2, 1, 0, 1, 4, 3, 2, 5].map(j => expected[j]));
  }
  return surface;
}

test('Aztec folds match the original heights, diagonals and winding', () => {
  checkAztec(diamond(14));
  checkAztec([tile(-1, 1), tile(-1, 2), tile(1, 1, true), tile(2, 1, true)].map(aztecTile));
  checkAztec([{ x: 1, y: 1, w: 8, h: 4, color: 'blue' }], true);
});

test('gradients, monochrome and black palette entries reuse the geometry', () => {
  const surface = checkAztec(diamond(6));
  const { color, position } = surface.faces.attributes;
  const version = position.version;
  const colors = ['#ff9900', '#000000', '#333333', '#eeeeee'];
  surface.setColors(colors, true);
  for (const [i, h] of surface.averages.entries()) {
    const t = (h - surface.minHeight) / (surface.maxHeight - surface.minHeight);
    const base = new THREE.Color(colors[surface.types[i]]);
    const hex = base.clone().multiplyScalar(0.4).lerp(base, t).getHex();
    assert.deepEqual(Array.from(color.array.slice(18 * i, 18 * i + 3)),
      [hex >> 16, (hex >> 8) & 255, hex & 255]);
  }
  const gradient = color.array.slice();
  surface.setColors(Array(4).fill('#999999'));
  assert.ok(color.array.every(v => v === 153));
  surface.setColors(colors, true);
  assert.deepEqual(color.array, gradient);
  assert.equal(position.version, version);
});

test('instanced normals and outlines match the original four tile geometries', () => {
  const tiles = [tile(0, 0), tile(0, 1), tile(2, 0, true), tile(3, 0, true)];
  const region = new Region(4);
  region.prepare(tiles);
  region.updateGeometry();
  const heights = reference(tiles.map(aztecTile));
  const buffers = [];
  for (const { type, faces, edges, translations } of region.batches) {
    const { x1: x, y1: y } = tiles[type];
    const points = type < 2
      ? [[2, 1], [1, 1], [0, 1], [0, 0], [1, 0], [2, 0]]
      : [[1, 2], [1, 1], [1, 0], [0, 0], [0, 1], [0, 2]];
    const vertices = points.flatMap(([a, b]) => [x + a - 2,
      (heights.get(2 * (x + a) + ',' + 2 * (y + b)) || 0) / 2, y + b - 1]);
    const expected = new THREE.BufferGeometry();
    expected.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    expected.setIndex(type < 2
      ? [2, 0, 5, 2, 5, 3, 2, 1, 0, 3, 4, 5]
      : [5, 0, 2, 5, 2, 3, 5, 4, 3, 0, 1, 2]);
    expected.computeVertexNormals();
    assert.deepEqual(faces.attributes.normal.array, expected.attributes.normal.array);
    assert.deepEqual(faces.index.array, expected.index.array);
    for (const [geom, original] of [[faces, expected], [edges, new THREE.EdgesGeometry(expected, 15)]]) {
      assert.equal(geom.instanceCount, 1);
      assert.equal(geom.attributes.tileOffset, translations);
      const placed = geom.attributes.position.array.map((v, j) => v + translations.array[j % 3]);
      assert.deepEqual(placed, original.attributes.position.array);
    }
    buffers.push(translations);
  }
  region.prepare([tile(0, 0), tile(0, 1), tile(2, 0), tile(2, 1)]);
  region.updateGeometry();
  assert.deepEqual(region.batches.map(b => b.faces.instanceCount), [2, 2, 0, 0]);
  region.batches.forEach((b, i) => assert.equal(b.translations, buffers[i]));
});

test('ordered integration preserves winding around holes and handles far-apart regions', () => {
  const ring = [tile(0, 0), tile(2, 0, true), tile(1, 2), tile(0, 1, true)];
  const region = new Region(ring.length);
  region.prepare(ring, { ordered: true });
  assert.deepEqual([...region.bases], [0, 0, 3, 1]);
  checkAztec(ring.map(aztecTile), true);
  const sparse = new Region(2);
  sparse.prepare([tile(-500000, 0), tile(500000, 0)]);
  assert.deepEqual([...sparse.bases], [0, 0]);
  assert.equal(sparse.grid, undefined);
});

test('order 500 draws all 250,500 tiles and survives a CSV round trip', () => {
  const tiles = diamond(500);
  const surface = new Aztec(tiles.length);
  surface.prepare(tiles);
  surface.updateGeometry(500);
  const { index, attributes } = surface.faces;
  assert.ok(index.array instanceof Uint32Array);
  assert.equal(index.count, 1002000 * 3);
  assert.equal(attributes.position.count, 250500 * 6);
  assert.equal(Math.max(...index.array.slice(-12)), attributes.position.count - 1);
  const before = attributes.position.array.slice();
  surface.prepare(tiles, { importHeights: reference });
  surface.updateGeometry(500);
  assert.equal(surface.faces.attributes.position, attributes.position);
  assert.deepEqual(attributes.position.array, before);
});
