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
                // The stack height, as on the Part II slide: the slot bj + n - 1 counted from the
                // bottom, minus the n - 1 - i horizontal lozenges below it in this column.
                const value = tile.bj + i;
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
        let dimers = openingSample();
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

        if (window.slideEngine.mode === 'main') {
            button.addEventListener('click', event => {
                event.stopPropagation();
                dimers = sample();
                paint();
            });
        }
    });
})();
