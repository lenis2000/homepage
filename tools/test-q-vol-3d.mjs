// Run with node --test tools/test-q-vol-3d.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import THREE from '../js/three.min.js';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const name = '2025-06-08-q-vol-3d';
const page = read(`_simulations/lozenge_tilings/${name}.md`);
const Module = {};
const ready = new Promise(resolve => { Module.onRuntimeInitialized = resolve; });
new Function('Module', 'document', read(`js/${name}.js`))(Module, {
    currentScript: { src: 'http://localhost/lozenge.js' }
});
await ready;

// Exercise the page's actual classes with the local Three.js, without a GPU.
const { WASMInterface, Tiling3DVisualizer } = new Function('Module', 'THREE',
    page.slice(page.indexOf('class WASMInterface'), page.indexOf('// Main Application')) +
    'return { WASMInterface, Tiling3DVisualizer };')(Module, THREE);
const sim = new WASMInterface();
await sim.initialize();
const view = Object.assign(Object.create(Tiling3DVisualizer.prototype), {
    colors: { gray1: '#e57200', gray2: '#232d4b', gray3: '#f9dcbf', border: '#666666' },
    boxGroup: new THREE.Group(), cameraInitialized: true, requestRender() {}
});

function checkPaths() {
    sim.refreshPaths();
    const ptr = Module._exportPaths();
    const snapshot = JSON.parse(Module.UTF8ToString(ptr));
    Module._freeString(ptr);
    assert.equal(snapshot.s, sim.S_param);
    assert.deepEqual(sim.paths.map(row => Array.from(row)), snapshot.paths);
    assert.equal(Module._getPackedPaths(snapshot.n + 1, snapshot.t), 0);
    assert.equal(Module._getPackedPaths(snapshot.n, snapshot.t + 1), 0);
}

function segments(positions) {
    const keys = [];
    for (let i = 0; i < positions.length; i += 6) {
        keys.push([positions.slice(i, i + 3).join(), positions.slice(i + 3, i + 6).join()].sort().join('|'));
    }
    return keys.sort();
}

function checkSurface() {
    const { N, T, S } = sim.getParameters();
    view.pathsTo3D(sim.paths, N, T, S);
    const mesh = view.mesh.geometry, lines = view.edges.geometry;
    const faces = (N - 1) * T + S * (T - S);
    assert.equal(mesh.drawRange.count, 6 * faces);
    assert.ok(mesh.index.count >= mesh.drawRange.count);
    assert.ok(lines.attributes.position.count >= lines.drawRange.count);

    // The old renderer used EdgesGeometry on the whole mesh. Compare the
    // undirected boundary and crease segments for just the active triangles.
    const active = new THREE.BufferGeometry();
    active.setAttribute('position', mesh.attributes.position);
    active.setIndex(new THREE.BufferAttribute(mesh.index.array.slice(0, 6 * faces), 1));
    const reference = new THREE.EdgesGeometry(active);
    assert.deepEqual(segments(lines.attributes.position.array.slice(0, 3 * lines.drawRange.count)),
        segments(reference.attributes.position.array));
}

test('forward and backward samples keep the JSON paths and visible folds', async () => {
    for (const [N, T, mode, q] of [[1, 5, 5, 1], [5, 8, 5, 1], [6, 9, 5, .97], [8, 7, 5, 1.1], [4, 10, 7, -9]]) {
        await sim.initializeTilingWasm({ N, T, S: 0, mode, q });
        checkPaths();
        checkSurface();
        const mesh = view.mesh;
        const initial = sim.paths;
        for (let i = 0; i < 2 * T; i++) {
            if (i < T) await sim.stepForward();
            else await sim.stepBackward();
            checkPaths();
            checkSurface();
            assert.equal(view.mesh, mesh);
            assert.equal(initial[0][T], 0);
        }
    }
});

test('maximum dimensions use 32-bit indices and a complete middle slice', async () => {
    await sim.initializeTilingWasm({ N: 200, T: 500, S: 250, mode: 5, q: 1 });
    view.pathsTo3D(sim.paths, 200, 500, 250);
    const mesh = view.mesh.geometry;
    assert.ok(mesh.index.array instanceof Uint32Array);
    assert.equal(mesh.drawRange.count, 162000 * 6);
    assert.equal(mesh.index.array.at(-1), 162000 * 4 - 1);
});
