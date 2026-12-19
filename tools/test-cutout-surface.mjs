// Run with node --test tools/test-cutout-surface.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import THREE from '../js/three.min.js';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const frames = [];
const { cutoutGeometry, CutoutVisualizer3D } = new Function('THREE', 'requestAnimationFrame',
    read('js/cutout-surface.js') + '\nreturn {cutoutGeometry, CutoutVisualizer3D};'
)(THREE, callback => frames.push(callback));
const colors = { top: '#e57200', right: '#232d4b', left: '#f9dcbf', border: '#333333' };

// Reference surface from individual exposed unit squares. Rear walls occur
// only at the outer boundary or alongside the missing cells of the cutout.
function reference(heights, mask, n) {
    const vertices = [], indices = [], faces = [];
    function quad(a, b, c, d, normal) {
        const k = vertices.length / 3;
        vertices.push(...a, ...b, ...c, ...d);
        indices.push(k, k+1, k+2, k, k+2, k+3);
        faces.push([...a, ...normal].join());
    }
    for (let y = 0; y < n; ++y) {
        for (let x = 0; x < n; ++x) {
            const i = y*n + x, h = heights[i], X = x+1, Y = y+1;
            if (!mask[i] || !h) continue;
            quad([x,y,h], [X,y,h], [X,Y,h], [x,Y,h], [0,0,1]);
            for (let z = 0; z < h; ++z) {
                const Z = z+1;
                if (X === n || !mask[i+1] || heights[i+1] <= z)
                    quad([X,y,z], [X,Y,z], [X,Y,Z], [X,y,Z], [1,0,0]);
                if (Y === n || !mask[i+n] || heights[i+n] <= z)
                    quad([x,Y,z], [x,Y,Z], [X,Y,Z], [X,Y,z], [0,1,0]);
                if (!x || !mask[i-1])
                    quad([x,y,z], [x,y,Z], [x,Y,Z], [x,Y,z], [-1,0,0]);
                if (!y || !mask[i-n])
                    quad([x,y,z], [X,y,z], [X,y,Z], [x,y,Z], [0,-1,0]);
            }
        }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    return { faces: faces.sort(), edges: new THREE.EdgesGeometry(geometry, 1) };
}

function segments(geometry) {
    const points = geometry.attributes.position.array;
    const result = [];
    for (let i = 0; i < points.length; i += 6) {
        result.push([points.slice(i, i+3).join(), points.slice(i+3, i+6).join()].sort().join('|'));
    }
    return result.sort();
}

function checkSurface(heights, mask, n) {
    const expected = reference(heights, mask, n);
    const actual = cutoutGeometry(heights, mask, n, colors);
    if (!expected.faces.length) return assert.equal(actual, null);

    // Expand each merged strip into unit squares, checking winding and color.
    const faces = [];
    const { position, normal, color } = actual.geometry.attributes;
    const index = actual.geometry.index.array;
    const vertex = i => new THREE.Vector3().fromBufferAttribute(position, index[i]);
    for (let i = 0; i < index.length; i += 6) {
        assert.equal(index[i], index[i+3]);
        assert.equal(index[i+2], index[i+4]);
        const a = vertex(i), u = vertex(i+1).sub(a), v = vertex(i+5).sub(a);
        assert.ok(vertex(i+2).equals(a.clone().add(u).add(v)));
        const width = u.length(), height = v.length();
        u.normalize();
        v.normalize();
        const direction = new THREE.Vector3().crossVectors(u, v);
        const hex = direction.z ? colors.top : direction.x ? colors.right : colors.left;
        const rgb = new THREE.Color(hex).toArray().map(Math.fround);
        for (let j = 0; j < 6; ++j) {
            const k = index[i+j];
            assert.ok(direction.equals(new THREE.Vector3().fromBufferAttribute(normal, k)));
            assert.deepEqual(new THREE.Vector3().fromBufferAttribute(color, k).toArray(), rgb);
        }
        for (let x = 0; x < width; ++x) {
            for (let y = 0; y < height; ++y) {
                const p = a.clone().addScaledVector(u, x).addScaledVector(v, y);
                faces.push([...p.toArray(), ...direction.toArray()].join());
            }
        }
    }
    assert.deepEqual(faces.sort(), expected.faces);
    assert.deepEqual(segments(actual.edgesGeometry), segments(expected.edges));
}

for (const model of ['glauber', 'q-racah']) {
    test(model + ' typed heights, mask and folds follow the JSON export through updates and resizes', async () => {
        const name = '2025-11-26-cutout-region-' + model;
        const page = read('_simulations/lozenge_tilings/' + name + '.md');
        const Module = {};
        const ready = new Promise(resolve => { Module.onRuntimeInitialized = resolve; });
        new Function('Module', 'document', read('js/' + name + '.js'))(Module, {
            currentScript: { src: 'http://localhost/' + name + '.js' }
        });
        await ready;
        const Simulator = new Function('Module',
            page.slice(page.indexOf('class GlauberWASM'), page.indexOf('class IsometricRenderer')) +
            'return GlauberWASM;')(Module);
        const sim = new Simulator();
        await sim.initialize();

        function check() {
            const ptr = Module._exportHeights();
            const snapshot = JSON.parse(Module.UTF8ToString(ptr));
            Module._freeString(ptr);
            assert.equal(sim.n, snapshot.n);
            assert.equal(sim.maxHeight, snapshot.maxHeight);
            assert.ok(sim.heights instanceof Int32Array && sim.mask instanceof Uint8Array);
            assert.equal(sim.heights.buffer, Module.HEAP32.buffer);
            assert.equal(sim.mask.buffer, Module.HEAPU8.buffer);
            assert.equal(sim.heights.byteOffset, Module._heightData());
            assert.equal(sim.mask.byteOffset, Module._maskData());
            assert.deepEqual(Array.from(sim.heights), snapshot.heights);
            assert.deepEqual(Array.from(sim.mask), snapshot.mask);
            checkSurface(sim.heights, sim.mask, sim.n);
        }

        const params = model === 'glauber' ? [0.1] : [0.97, 1.1];
        for (const n of [12, 23, 10]) {
            await sim.init(n, 25, 75, 30, 70, 0, 0.8, ...params, 0);
            assert.equal(sim.n, n);
            assert.ok(sim.heights.every(h => h === 0));
            check();
            for (const percent of [75, 25, 0]) {
                await sim.updateCutoutHeight(percent);
                const center = Math.floor(n/2) * (n+1);
                assert.equal(sim.mask[center], Number(percent > 0));
                assert.equal(sim.heights[center], Math.floor(sim.maxHeight * percent / 100));
                check();
                await sim.step(5000);
                check();
            }
        }
    });
}

test('uniform blocks merge into strips and all four walls survive a masked opening', () => {
    const heights = new Int32Array(36).fill(5), mask = new Uint8Array(36).fill(1);
    // Six top runs and six strips per wall.
    assert.equal(cutoutGeometry(heights, mask, 6, colors).geometry.index.count, 30 * 6);
    checkSurface(heights, mask, 6);
    checkSurface([5,5,5,4,4,3,3,2,1], [1,1,1,1,0,1,1,1,1], 3);
});

test('large staircases use 32-bit indices', () => {
    const n = 110;
    const heights = Int32Array.from({ length: n*n }, (_, i) => Math.max(0, n - i%n - Math.floor(i/n)));
    const mask = new Uint8Array(n*n).fill(1);
    const { geometry } = cutoutGeometry(heights, mask, n, colors);
    assert.ok(geometry.index.array instanceof Uint32Array);
    assert.equal(geometry.index.array.at(-1), geometry.attributes.position.count - 1);
});

test('clearing and resizing the view schedules one redraw and no idle frames', () => {
    const renders = [];
    const view = Object.assign(Object.create(CutoutVisualizer3D.prototype), {
        colors, cameraInitialized: true, camera: new THREE.PerspectiveCamera(),
        meshGroup: new THREE.Group(), container: { style: {}, clientWidth: 600, clientHeight: 400 },
        controls: { update() {} },
        renderer: {
            setSize(w, h) { assert.deepEqual([w, h], [600, 400]); },
            render() { renders.push(view.meshGroup.children.length); }
        }
    });
    view.buildFromHeights([1], [1], 1, 1);
    frames.shift()();
    view.buildFromHeights([0], [1], 1, 1);
    view.handleResize();
    assert.equal(view.camera.aspect, 1.5);
    assert.equal(frames.length, 1);
    frames.shift()();
    assert.deepEqual(renders, [2, 0]);
    assert.equal(frames.length, 0);
});
