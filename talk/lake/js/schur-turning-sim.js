// The highlighted lozenges and the interlacing array come from one matching.
(function () {
    'use strict';

    const slide = document.getElementById('schur-turning');
    if (!slide) return;
    const a = 9, b = 12, c = 9, N = a + b, k = 4;
    const live = slide.querySelector('[data-schur-hex]');
    const tiles = live.querySelector('[data-schur-tiles]');
    const overlay = live.querySelector('[data-schur-overlay]');
    const strip = live.querySelector('[data-schur-strip]');
    const heights = live.querySelector('[data-schur-heights]');
    const rows = slide.querySelector('[data-schur-rows]');
    const button = live.querySelector('button');
    const layers = slide.querySelectorAll('[data-schur-step]');
    // Match Part I's dimer types.
    const [green, blue, black] = ColorSchemes.find(s => s.name === 'IPAM').colors;
    const fills = [blue, black, green];
    const side = 1.9, dx = side * Math.sqrt(3) / 2;
    const x = n => 7 + n * dx;
    const y = (n, j) => 37.95 - side * (j + n / 2);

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
    }

    function drawPattern(dimers) {
        const columns = Array.from({ length: k }, () => []);
        for (const d of dimers) {
            if (d.t === 2 && d.bn <= k) columns[d.bn - 1].push(d);
        }
        const rowX = (r, i) => 72 + 9.4 * (i - r / 2);
        const rowY = r => 28 + 5.55 * (k - 1 - r);
        columns.forEach((column, r) => {
            const n = r + 1;
            add(heights, 'text', { x: x(n), y: y(n, c) - 1.22, 'font-size': 1.33, class: 'lk-d' }, n);
            column.sort((p, q) => q.bj - p.bj);
            column.forEach((tile, i) => {
                const red = { d: tilePath(tile), fill: '#bf2634', stroke: 'white', 'stroke-width': 0.09 };
                add(overlay, 'path', red);
                add(heights, 'path', red);
                // The stack height, as on the Part I slide: the slot bj + n - 1 counted from the
                // bottom, minus the n - 1 - i horizontal lozenges below it in this column.
                const value = tile.bj + i;
                add(heights, 'text', { x: x(n), y: y(n, tile.bj - 0.5), 'font-size': 1.28, class: 'lk-on' }, value);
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

    lakeLozenges.then(sampler => {
        const engine = window.slideEngine;
        const { mode, channel } = engine;
        // Retain the numbered example for reloads and print views opened
        // from this tab. “Sample again” replaces the matching and its rows.
        const key = 'lake-schur-turning-' + [a, b, c].join('x');
        function sample() {
            const tiles = sampler.hexagon(a, b, c);
            try { sessionStorage.setItem(key, JSON.stringify(tiles)); }
            catch { /* Storage is optional. */ }
            return tiles;
        }
        function openingSample() {
            try {
                const saved = JSON.parse(sessionStorage.getItem(key));
                if (Array.isArray(saved) && saved.length === a*b + a*c + b*c) return saved;
            } catch { /* Draw afresh if the example is unavailable. */ }
            return sample();
        }

        function showStep(step) {
            layers.forEach(layer => { layer.hidden = Number(layer.dataset.schurStep) !== step; });
        }

        function paint(dimers) {
            tiles.replaceChildren();
            strip.replaceChildren();
            heights.replaceChildren();
            fills.forEach((fill, t) => {
                const group = dimers.filter(tile => tile.t === t);
                add(tiles, 'path', { fill, d: group.map(tilePath).join('') });
                // Sloping faces start at bn. The horizontal ones are centered
                // at bn and drawn together with their labels in drawPattern.
                if (t !== 2) add(strip, 'path', {
                    fill, d: group.filter(tile => tile.bn < k).map(tilePath).join('')
                });
            });
            overlay.replaceChildren();
            rows.replaceChildren();
            drawEllipse();
            drawPattern(dimers);
        }

        // The audience window owns the draw. A mirror can finish loading
        // before or after it, so publish on startup and on request.
        if (mode === 'main') {
            let dimers = openingSample();
            function sendSample() {
                channel?.postMessage({ type: 'lake-turning-sample', dimers });
            }
            channel?.addEventListener('message', ({ data }) => {
                if (data.type === 'lake-turning-request') sendSample();
            });
            paint(dimers);
            sendSample();
            button.addEventListener('click', event => {
                event.stopPropagation();
                dimers = sample();
                paint(dimers);
                sendSample();
            });
        } else if (mode === 'mirror' && channel) {
            channel.addEventListener('message', ({ data }) => {
                if (data.type === 'lake-turning-sample') paint(data.dimers);
            });
            channel.postMessage({ type: 'lake-turning-request' });
        } else if (mode !== 'presenter') {
            paint(openingSample());
        }

        engine.registerSimulation(slide.id, {
            steps: 1,
            onSlideEnter() { showStep(0); },
            reset() { showStep(0); },
            onStep: showStep,
            onStepBack: showStep
        });
    });
})();
