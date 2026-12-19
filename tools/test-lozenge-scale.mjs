// Run with node --test tools/test-lozenge-scale.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import THREE from '../js/three.min.js';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const name = '2025-11-28-ultimate-lozenge';
const Module = {};
const ready = new Promise(resolve => { Module.onRuntimeInitialized = resolve; });
vm.runInNewContext(read(`js/${name}.js`), {
    Module, console, performance, URL, TextDecoder, TextEncoder, setTimeout, clearTimeout
});
await ready;

// Use the page's actual sampler and lattice helpers without starting the DOM.
const page = read(`_simulations/lozenge_tilings/${name}.md`);
const helpers = page.slice(page.indexOf('function initLozengeApp() {'), page.indexOf('function halveMesh('));
const { sim, doubleMesh, generateHexagon, computeHeightFunction } = new Function('Module', `${helpers}
    const sim = new UltimateLozengeSampler();
    return { sim, doubleMesh, generateHexagon, computeHeightFunction };
}
return initLozengeApp();`)(Module);

function translate(triangles, dn, dj) {
    const result = new Map();
    for (const tri of triangles.values()) {
        const n = tri.n + dn, j = tri.j + dj, type = tri.type;
        result.set(`${n},${j},${type}`, { n, j, type });
    }
    return result;
}

function checkMatching(triangles) {
    const remaining = new Set(triangles.keys());
    for (const { bn, bj, wn, wj, t } of sim.dimers) {
        assert.ok(remaining.delete(`${bn},${bj},1`));
        assert.ok(remaining.delete(`${wn},${wj},2`));
        assert.deepEqual([bn - wn, bj - wj], [[0, 0], [0, 1], [1, 0]][t]);
    }
    assert.equal(remaining.size, 0);
}

test('doubling preserves scan order and the rounded lattice anchor', () => {
    const original = translate(generateHexagon(2, 5, 3), -13, 4);
    assert.equal(sim.initFromTriangles(original).status, 'valid');
    const doubled = doubleMesh(original);
    // Hexagon center before translation is (3.5, 0.5).
    const expected = translate(generateHexagon(4, 10, 6), -17, 3);
    assert.deepEqual([...doubled], [...expected]);
    assert.equal(sim.initFromTriangles(doubled).status, 'valid');
    checkMatching(doubled);
});

test('holes, boundary lengths and compact dimer updates survive scale up', () => {
    function ring(side) {
        const outer = generateHexagon(side, side, side);
        const half = side / 2;
        const inner = translate(generateHexagon(half, half, half), half, 0);
        for (const key of inner.keys()) outer.delete(key);
        return outer;
    }
    const original = ring(6);
    sim.initFromTriangles(original);
    const doubled = doubleMesh(original);
    assert.deepEqual([...doubled], [...translate(ring(12), -6, 0)]);
    assert.equal(sim.initFromTriangles(doubled).status, 'valid');
    assert.equal(sim.getHoleCount(), 1);
    assert.deepEqual(sim.segments.map(loop => loop.map(s => s.len)),
        [Array(6).fill(12), Array(6).fill(6)]);
    checkMatching(doubled);
    assert.equal(typeof Module._getDimerTypes, 'function');
    assert.equal(typeof Module._exportGeometry, 'function');
    sim.step(4);
    checkMatching(doubled);
    const { boundaries, segments, dimers } = sim;
    sim.refreshRegion();
    assert.deepEqual({ boundaries, segments, dimers },
        { boundaries: sim.boundaries, segments: sim.segments, dimers: sim.dimers });
});

test('separate components survive doubling and repair uses the partial matching', () => {
    const triangles = new Map([...generateHexagon(1, 1, 1),
        ...translate(generateHexagon(1, 1, 1), 7, -3)]);
    sim.initFromTriangles(triangles);
    const doubled = doubleMesh(triangles);
    assert.equal(doubled.size, 4 * triangles.size);
    assert.equal(sim.initFromTriangles(doubled).status, 'valid');
    checkMatching(doubled);
    doubled.delete(doubled.keys().next().value);
    assert.equal(sim.initFromTriangles(doubled).status, 'invalid');
    assert.equal(sim.repair().status, 'valid');
    assert.equal(sim.dimers.length, 4 * triangles.size / 2);
});

const surface = new Function('THREE', read('js/lozenge-surface.js') +
    '\nreturn buildLozengeSurface;')(THREE);

function segments(lines) {
    const p = lines.attributes.position;
    const vertex = i => new THREE.Vector3().fromBufferAttribute(p, lines.index ? lines.index.getX(i) : i).toArray().join();
    const result = [];
    for (let i = 0; i < (lines.index || p).count; i += 2) {
        result.push([vertex(i), vertex(i + 1)].sort().join('|'));
    }
    return result.sort();
}

test('3D heights, exposed sides and folds agree with the export traversal and Three.js', () => {
    const colors = ['#ff0000', '#00ff00', '#0000ff'];
    const hex = translate(generateHexagon(7, 7, 7), -7, 0);
    const holes = new Map(hex);
    assert.ok(holes.delete('-2,0,1'));
    assert.ok(holes.delete('2,0,2'));
    for (const region of [hex, holes]) {
        assert.equal(sim.initFromTriangles(region).status, 'valid');
        sim.step(10);
        const tiles = sim.dimers;
        for (const order of [tiles, tiles.slice().reverse()]) {
            const expected = computeHeightFunction(order);
            const {geometry, edgesGeometry, cameraHeights} = surface(order, colors);
            assert.deepEqual([...cameraHeights()], [...expected]);
            assert.equal(geometry.index.count, 6 * tiles.length);
            assert.deepEqual(segments(edgesGeometry), segments(new THREE.EdgesGeometry(geometry, 10)));
            const bound = surface(order, colors, {bound: true, brightness: 0.7}).geometry;
            const p = bound.attributes.position;
            for (let i = 0; i < p.count; ++i) {
                const h = p.getX(i), n = -p.getY(i) - h, j = p.getZ(i) + h;
                assert.equal(h, expected.get(`${n},${j}`));
                const t = order[i >> 2].t;
                assert.equal(geometry.attributes.color.array[3*i + t], 1);
                assert.equal(bound.attributes.color.array[3*i + t], Math.fround(0.7));
            }
            if (region === hex) assert.deepEqual(p.array, geometry.attributes.position.array);
            else assert.notDeepEqual(p.array, geometry.attributes.position.array);
        }
    }
});

test('sparse components keep the standard and CFTP visibility rules, and large meshes use wide indices', () => {
    const colors = [0, 1, 2];
    const apart = [{bn: -1000000, bj: 8, t: 1}, {bn: 1000000, bj: -90000, t: 0}];
    assert.equal(surface(apart, colors).geometry.index.count, 6);
    assert.equal(surface(apart, colors, {bound: true}).geometry.index.count, 12);
    const strip = Array.from({length: 17000}, (_, bn) => ({bn, bj: 0, t: 0}));
    const {geometry, edgesGeometry} = surface(strip, colors);
    assert.equal(geometry.index.array.at(-1), 67999);
    assert.equal(edgesGeometry.index.count, 2 * (2 * strip.length + 2));
    assert.ok(edgesGeometry.index.array.includes(67999));
});

// Independent augmenting paths, one black triangle at a time.
function referenceSize(region) {
    const owner = new Map();
    function augment(b, seen) {
        for (const [n, j] of [[b.n, b.j], [b.n, b.j - 1], [b.n - 1, b.j]]) {
            const w = `${n},${j},2`;
            if (!region.has(w) || seen.has(w)) continue;
            seen.add(w);
            if (!owner.has(w) || augment(owner.get(w), seen)) {
                owner.set(w, b);
                return true;
            }
        }
        return false;
    }
    for (const b of region.values()) if (b.type === 1) augment(b, new Set());
    return owner.size;
}

test('maximum matching size for every nonempty subset of a 3 by 2 patch', () => {
    for (let mask = 1; mask < 1 << 12; ++mask) {
        const region = new Map();
        for (let i = 0; i < 12; ++i) {
            if (!(mask & (1 << i))) continue;
            const n = (i >> 2) - 1, j = (i >> 1) & 1, type = 1 + (i & 1);
            region.set(`${n},${j},${type}`, { n, j, type });
        }
        const result = sim.initFromTriangles(region);
        assert.equal(result.flow, referenceSize(region), 'mask ' + mask);
        assert.equal(sim.isValid, result.flow * 2 === region.size);
        if (sim.isValid) checkMatching(region);
    }
});
