// Run with node --test tools/test-c2-dimers.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

for (const mode of ['Glauber', 'CFTP']) {
    test(mode + ' frames agree with the JSON export after flips and resizing', async () => {
        const name = '2025-11-28-c2-' + mode;
        const Module = {};
        const ready = new Promise(resolve => { Module.onRuntimeInitialized = resolve; });
        vm.runInNewContext(read('js/' + name + '.js'), {
            Module, console, performance, URL, TextDecoder, TextEncoder, setTimeout, clearTimeout
        });
        await ready;
        const page = read('_simulations/lozenge_tilings/' + name + '.md');
        const [sim, renderer] = new Function('Module', read('js/c2-dimers.js') + '\n' +
            page.slice(page.indexOf('const slope ='), page.indexOf("const canvas = document.getElementById('lozenge-canvas')")) +
            'return [new C2GlauberWASM(), LozengeRenderer.prototype];')(Module);

        function snapshot(ptr) {
            const data = JSON.parse(Module.UTF8ToString(ptr));
            Module._freeString(ptr);
            return data.dimers;
        }

        function check(dimers, reference) {
            assert.deepEqual(dimers.map(({index, ...d}) => d), reference);
            // Record the endpoints of the bold strokes, independently of
            // the cached neighbor lists, including CFTP's temporary upper view.
            const lines = [];
            const ctx = {
                beginPath() {}, fill() {}, arc() {},
                moveTo(x, y) { this.start = [x, y]; },
                lineTo(x, y) { this.end = [x, y]; },
                stroke() { if (this.lineWidth === 4) lines.push([...this.start, ...this.end]); }
            };
            renderer.drawDimerView(ctx, {...sim, dimers}, [], 10, 20, 2);
            const center = (list, n, j) => {
                const v = list.find(p => p.n === n && p.j === j);
                return [10 + 2 * v.cx, 20 - 2 * v.cy];
            };
            assert.deepEqual(lines, reference.map(d => [
                ...center(sim.blackTriangles, d.bn, d.bj),
                ...center(sim.whiteTriangles, d.wn, d.wj)
            ]));
        }

        for (const params of [[7, 6, 3, 8, 6], [1, 1, 1, 1, 1]]) {
            sim.init(...params);
            check(sim.dimers, snapshot(Module._exportDimers()));
            const graph = sim.neighbors;
            sim.step(10000);
            assert.equal(sim.neighbors, graph);
            check(sim.dimers, snapshot(Module._exportDimers()));
        }
        if (mode === 'CFTP') {
            assert.deepEqual(sim.getCFTPMaxDimers().dimers, []);
            sim.initCFTP();
            sim.stepCFTP();
            check(sim.getCFTPMaxDimers().dimers, snapshot(Module._exportCFTPMaxDimers()));
            check(sim.dimers, snapshot(Module._exportDimers()));
            sim.finalizeCFTP();
            check(sim.dimers, snapshot(Module._exportDimers()));
        }
    });
}
