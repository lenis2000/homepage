// Run with node --test tools/test-20vertex.mjs
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import THREE from '../js/three.min.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const name = '2025-08-29-3d-20vertex';
const Module = {};
const ready = new Promise(resolve => { Module.onRuntimeInitialized = resolve; });
vm.runInNewContext(read('js/' + name + '.js'), {
    Module, console, performance, URL, TextDecoder, TextEncoder, setTimeout, clearTimeout,
    crypto: {getRandomValues: bytes => bytes.fill(5)}
});
await ready;
const page = read('_simulations/vertex_models/' + name + '.md');
const {sim, view, buildSliceData, buildProjections} = new Function('Module', 'THREE',
    page.slice(page.indexOf('class WASMInterface'), page.indexOf('// Main application')) +
    'return {sim:new WASMInterface(), view:Visualizer3D.prototype, buildSliceData, buildProjections};'
)(Module, THREE);
await sim.initialize();

test('seeded exports, projections and all slices survive resizing', async () => {
    // Hash the ordered arrow and cube buffers from the previous WASM build.
    for (const [n, digest] of [
        [21, 'e5bdec2a103d616057ce9fba7d83f5aaa41be6f62195527d25b1aba4eae26593'],
        [2, '13ed54a66bd86c20084008fe98e06bd0f15c808dcb4fd45ffbc724e213558fdb'],
        [43, '601e58a90bb6f1915e4823c52e3f742951cb94703003529f700759ad96ca9b51']
    ]) {
        await sim.initModel(n, Float64Array.from({length: 12}, (_, k) => (k+1)/7));
        await sim.sample();
        const {arrows, filledCubes} = sim;
        assert.equal(createHash('sha256').update(arrows).update(filledCubes).digest('hex'), digest);
        const {xy, xz, yz, activity} = buildProjections(arrows, n);
        const expected = new Uint8Array(n ** 3);
        for (const a of arrows) {
            const x = a >>> 22, y = (a >>> 12) & 1023, z = (a >>> 2) & 1023;
            const channel = 'rgb'[a & 3];
            --xy[channel][x*n+y];
            --xz[channel][x*n+z];
            --yz[channel][y*n+z];
            --activity[channel][x+y+z];
            expected[(x*n+y)*n+z] |= 4 >> (a & 3);
        }
        for (const grid of [xy, xz, yz, activity]) {
            for (const channel of 'rgb') assert.ok(grid[channel].every(x => x === 0));
        }
        for (const c of filledCubes) {
            const x = c >>> 20, y = (c >>> 10) & 1023, z = c & 1023;
            expected[(x*n+y)*n+z] |= 8;
        }
        const start = Module._getCells();
        const cells = Module.HEAPU8.subarray(start, start + n ** 3);
        for (const axis of 'xyz') {
            for (let k = 0; k < n; ++k) {
                const plane = buildSliceData(cells, n, axis, k);
                for (let u = 0; u < n; ++u) for (let v = 0; v < n; ++v) {
                    const x = axis === 'x' ? k : u;
                    const y = axis === 'y' ? k : axis === 'x' ? u : v;
                    const z = axis === 'z' ? k : v;
                    assert.equal(plane[u*n+v], expected[(x*n+y)*n+z]);
                }
            }
        }
    }
});

test('packed geometry uses the original buffers, including offsets and coordinates above 255', () => {
    const arrows = Uint32Array.from([0, ...[0,1,2].map(d => (299 << 22) | (258 << 12) | (271 << 2) | d)]).subarray(1);
    const cubes = new Uint32Array([(281 << 20) | (272 << 10) | 262]);
    const renderer = Object.assign(Object.create(view), {
        requestRender() {}, controls: {target: new THREE.Vector3(), update() {}}, arrowGroup: new THREE.Group()
    });
    renderer.draw(arrows, cubes, 300);
    const [lines, boxes] = renderer.arrowGroup.children;
    for (const [mesh, key, words] of [[lines, 'packedArrow', arrows], [boxes, 'packedCube', cubes]]) {
        const pairs = mesh.geometry.attributes[key].array;
        assert.equal(mesh.geometry.instanceCount, words.length);
        assert.equal(pairs.buffer, words.buffer);
        assert.equal(pairs.byteOffset, words.byteOffset);
        for (let i = 0; i < words.length; ++i) assert.equal(pairs[2*i] + 65536 * pairs[2*i+1], words[i]);
    }
    renderer.canInstance = false;
    const {position, color} = renderer.arrowLines(arrows, 300).geometry.attributes;
    assert.deepEqual([...position.array], [299,271,258,300,271,258, 299,271,258,299,271,259, 299,271,258,299,272,258]);
    assert.deepEqual([...color.array], [1,0,0,1,0,0, 0,1,0,0,1,0, 0,0,1,0,0,1]);
});
