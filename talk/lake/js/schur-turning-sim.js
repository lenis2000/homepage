// A fixed-size SVG snapshot per step. The sampler and the signature rows share one matching.
(function () {
    'use strict';

    const slide = document.getElementById('schur-turning');
    if (!slide) return;
    const a = 9, b = 12, c = 9, N = a + b, k = 4;
    const live = slide.querySelector('[data-schur-hex]');
    const picture = live.querySelector('svg');
    const tiles = live.querySelector('[data-schur-tiles]');
    const overlay = live.querySelector('[data-schur-overlay]');
    const rows = slide.querySelector('[data-schur-rows]');
    const button = live.querySelector('button');
    const layers = slide.querySelectorAll('[data-schur-step]');
    // Match Part II's dimer types in the live tiling, key and sawtooth diagram.
    const [green, blue, black] = ColorSchemes.find(s => s.name === 'IPAM').colors;
    const fills = [blue, black, green];
    slide.querySelectorAll('[data-schur-type]').forEach(path => {
        path.setAttribute('fill', fills[path.dataset.schurType]);
    });
    const side = 1.9, dx = side * Math.sqrt(3) / 2;
    const x = n => 7 + n * dx;
    const y = (n, j) => 37.95 - side * (j + n / 2);

    // In a vertical strip the right-facing triangles use its left edge,
    // the left-facing triangles its right edge. Indices agree with Part II.
    function hexagon() {
        const data = [];
        for (let n = 0; n < N; n++) {
            for (const type of [1, 2]) {
                const column = n + type - 1;
                const bottom = -Math.min(column, a);
                const top = c - Math.max(0, column - b);
                for (let j = bottom + 1; j <= top; j++) data.push(n, j, type);
            }
        }
        return data;
    }

    function makeSampler(wasm) {
        const init = wasm.cwrap('initFromTriangles', 'number', ['number', 'number']);
        const run = wasm.cwrap('runCFTP', 'number', []);
        const exportDimers = wasm.cwrap('exportDimers', 'number', []);
        const free = wasm.cwrap('freeString', null, ['number']);
        function read(ptr) {
            try { return JSON.parse(wasm.UTF8ToString(ptr)); }
            finally { free(ptr); }
        }
        const data = hexagon();
        const ptr = wasm._malloc(4 * data.length);
        try {
            data.forEach((v, i) => wasm.setValue(ptr + 4 * i, v, 'i32'));
            if (read(init(ptr, data.length)).status !== 'valid') throw Error('Invalid hexagon');
        } finally {
            wasm._free(ptr);
        }
        return function sample() {
            if (read(run()).status !== 'cftp_complete') throw Error('Sampling did not finish');
            return read(exportDimers()).dimers;
        };
    }

    function tilePath({ bn: n, bj: j, t }) {
        const vertices = t === 0 ? [[n,j], [n+1,j], [n+1,j-1], [n,j-1]]
            : t === 1 ? [[n,j], [n+1,j-1], [n+1,j-2], [n,j-1]]
                : [[n-1,j], [n,j], [n+1,j-1], [n,j-1]];
        return 'M' + vertices.map(([u, v]) => x(u).toFixed(3) + ' ' + y(u, v).toFixed(3)).join('L') + 'Z';
    }

    function add(parent, tag, attributes, label) {
        const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
        if (label !== undefined) el.textContent = label;
        parent.appendChild(el);
    }

    // The ellipse inscribed in this hexagon, in the orthogonal coordinates
    // (column, vertical height). Its left contact is at ac/(a+b).
    function drawEllipse() {
        const center = c / 2 + (b - a) / 4, contact = a * c / N;
        const vertical = Math.sqrt(contact * (b + c - contact));
        const transform = 'matrix(' + [dx*N/2, -side*(center-contact), 0, side*vertical,
            x(N/2), y(0, center)].join(' ') + ')';
        const outline = { rx: 1, ry: 1, transform, fill: 'none' };
        add(overlay, 'ellipse', { ...outline, stroke: 'white', 'stroke-width': 0.038 });
        add(overlay, 'ellipse', { ...outline, stroke: '#3777bb', 'stroke-width': 0.021 });
        add(overlay, 'circle', { cx: x(0), cy: y(0, contact), r: 0.63,
            style: 'fill:#bf2634;stroke:white;stroke-width:0.15' });
    }

    function drawPattern(dimers) {
        const columns = Array.from({ length: k }, () => []);
        for (const d of dimers) {
            if (d.t === 2 && d.bn <= k) columns[d.bn - 1].push(d);
        }
        const rowX = (r, i) => 72 + 9.4 * (i - r / 2);
        const rowY = r => 32.95 + 5.55 * (k - 1 - r);
        columns.forEach((column, r) => {
            const n = r + 1;
            add(overlay, 'text', { x: x(n), y: y(n, c) - 1.38, 'font-size': 1.55, class: 'lk-d' }, n);
            column.sort((p, q) => q.bj - p.bj);
            column.forEach((tile, i) => {
                add(overlay, 'path', { d: tilePath(tile), fill: '#bf2634', stroke: 'white', 'stroke-width': 0.11 });
                // The height of the lozenge in its column: slots counted from the bottom, from 0.
                // Column n starts at bj = 1 - n, so the height is bj + n - 1.
                const value = tile.bj + n - 1;
                const cx = rowX(r, i), cy = rowY(r);
                if (n < k) {
                    for (const next of [i, i + 1]) {
                        const s = next === i ? -1 : 1;
                        add(rows, 'line', { x1: cx + s, y1: cy - 1.2,
                            x2: rowX(n, next) - s, y2: rowY(n) + 1.2, 'stroke-width': 0.16 });
                    }
                }
                add(rows, 'text', { x: cx, y: cy, 'font-size': 2.35, class: 'lk-d' }, value);
            });
        });
    }

    // One CFTP draw from this sampler. Use the same example on the projector,
    // in the presenter preview and in print, even before the WASM has loaded.
    // Each string gives the orientations of one strip's black triangles,
    // in order from bottom to top, as in hexagon().
    const opening = [
        '111100000', '1100211110', '10211110020',
        '121100020020', '0210211021120', '21121102000220',
        '211210202100221', '2002020200210212', '22102020200020022',
        '220212120210020022', '221020221020021022', '202021202121002122',
        '212002211212110222', '02211210202102122', '0200202121121122',
        '021020020021122', '00202002111022', '0020211000212',
        '002110200002', '00002021111', '0000211111'
    ].flatMap((strip, bn) => Array.from(strip, (t, i) => ({
        bn, bj: i + 1 - Math.min(bn, a), t: Number(t)
    })));

    function register() {
        let dimers = opening;
        let step = 0;

        function draw(stepNumber) {
            step = stepNumber;
            live.hidden = step === 2;
            layers.forEach(layer => { layer.hidden = Number(layer.dataset.schurStep) !== step; });
            overlay.replaceChildren();
            rows.replaceChildren();
            if (live.hidden) return;
            picture.setAttribute('aria-label', step === 0
                ? 'A uniform tiling of the hexagon, its limiting frozen ellipse and the left contact point.'
                : 'The first four columns contain one, two, three and four red horizontal lozenges.');
            if (step === 0) drawEllipse();
            else drawPattern(dimers);
        }

        function paint() {
            tiles.replaceChildren();
            fills.forEach((fill, t) => {
                const d = dimers.filter(tile => tile.t === t).map(tilePath).join('');
                add(tiles, 'path', { fill, d });
            });
            draw(step);
        }

        paint();
        window.slideEngine.registerSimulation(slide.id, {
            steps: 2,
            onSlideEnter() { draw(0); },
            reset() { draw(0); },
            onStep: draw,
            onStepBack: draw
        });

        // Only the talk window needs a sampler. Every click runs CFTP anew.
        if (window.slideEngine.mode !== 'main') return;
        button.disabled = true;
        function enableSampling() {
            LozengeModule().then(wasm => {
                const sample = makeSampler(wasm);
                button.addEventListener('click', event => {
                    event.stopPropagation();
                    dimers = sample();
                    paint();
                });
                button.disabled = false;
            }).catch(error => console.error('[schur-turning]', error));
        }
        if (typeof LozengeModule !== 'undefined') enableSampling();
        else window.addEventListener('wasm-loaded', enableSampling, { once: true });
    }
    if (window.slideEngine) register();
    else document.addEventListener('DOMContentLoaded', register, { once: true });
})();
