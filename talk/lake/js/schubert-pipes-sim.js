// Build the pipe drawings in slide coordinates before the engine clones any fragments.
// A staircase entry ij is a crossing at row i, column j, counting from the top left.
(function () {
    'use strict';

    const blue = '#3777bb', green = '#3f7f2b', red = '#bf2634', ink = '#282d33';
    const colors = ['', red, blue, green, ink, '#85418f', '#b55b14'];
    const ns = 'http://www.w3.org/2000/svg';

    function add(parent, tag, attrs, label) {
        const el = document.createElementNS(ns, tag);
        for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
        if (label != null) el.textContent = label;
        parent.appendChild(el);
        return el;
    }

    function path(g, d, stroke, width, fill = 'none') {
        return add(g, 'path', { d, stroke, 'stroke-width': width, fill });
    }

    function number(g, x, y, label, size, color) {
        add(g, 'text', { x, y, 'font-size': size, style: 'fill:' + color }, label);
    }

    function ring(g, x, y, r) {
        add(g, 'circle', { cx: x, cy: y, r, 'stroke-width': .22, style: 'stroke:' + red + ';fill:none' });
    }

    // All tiles use the same four edge midpoints. A single arc is a quarter-turn.
    function tile(g, c, x, y, type, west, south, shade = false, grid = true) {
        const h = c / 2, w = c * .133;
        if (grid) path(g, `M${x} ${y}h${c}v${c}h-${c}Z`, '#95a9bf', .093, shade ? '#d3e6f8' : 'none');
        if (type === '+' || type === '-') path(g, `M${x} ${y+h}h${c}`, west, w);
        if (type === '+' || type === '|') path(g, `M${x+h} ${y+c}v-${c}`, south, w);
        if (type === 'b' || type === 'j') path(g, `M${x} ${y+h}a${h} ${h} 0 0 0 ${h} -${h}`, west, w);
        if (type === 'b' || type === 'r') path(g, `M${x+h} ${y+c}a${h} ${h} 0 0 1 ${h} -${h}`, south, w);
    }

    function staircase(g) {
        const d = g.dataset, n = Number(d.size || 4), c = +d.cell, fs = +d.labels;
        const crosses = new Set(d.stair.split(' '));
        const rings = new Set((d.ring || '').split(' '));
        const color = i => 'raw' in d ? ink : i < +d.threshold ? '#d8dee6' : colors[i];
        const arm = .38 * c, offset = arm + fs * .8;
        // A vertical cut has one strand per input row. Sweep from bottom to top
        // within each column, then carry the horizontal strands into the next.
        const rows = Array.from({ length: n }, (_, i) => i + 1);
        const word = [];
        for (let i = 0; i < n; i++) {
            path(g, `M0 ${(i+.5)*c}h-${arm}`, color(i+1), .133*c);
            if (fs) number(g, -offset, (i+.5)*c, i+1, fs, color(i+1));
        }
        for (let j = 0; j < n; j++) {
            let up = 0;
            for (let i = n-j-1; i >= 0; i--) {
                const cell = String(10*(i+1) + j+1);
                const free = i+j < n-1;
                const repeat = crosses.has(cell) && rows[i] > up;
                const cross = crosses.has(cell) && !('reduce' in d && repeat);
                if (repeat && 'reduce' in d && !d.threshold) rings.add(cell);
                tile(g, c, j*c, i*c, free ? (cross ? '+' : 'b') : 'j',
                    color(rows[i]), color(up), 'weight' in d && cross, free);
                if (!cross) [up, rows[i]] = [rows[i], up];
                if (rings.has(cell)) ring(g, (j+.5)*c, (i+.5)*c, .39*c);
            }
            path(g, `M${(j+.5)*c} 0v-${arm}`, color(up), .133*c);
            if (fs) number(g, (j+.5)*c, -offset, up, fs, color(up));
            word.push(up);
        }
        g.dataset.word = word.join('');
    }

    function square(g) {
        const d = g.dataset, board = d.square.split('/'), n = board.length;
        const c = +d.cell, fs = +d.labels;
        const up = Array.from({ length: n }, (_, j) => j+1);
        const word = [], heights = [Array(n+1).fill(0)];
        const rings = new Set((d.ring || '').split(' '));
        for (let i = n-1; i >= 0; i--) {
            let right = 0;
            const row = [0];
            for (let j = 0; j < n; j++) {
                const type = board[i][j];
                tile(g, c, j*c, i*c, type, colors[right], colors[up[j]], 'weight' in d && type === '.');
                if (rings.has(String(10*(i+1)+j+1))) ring(g, (j+.5)*c, (i+.5)*c, .385*c);
                // The height at a vertex counts vertical strands to its left.
                row.push(row[j] + Number(up[j] !== 0));
                if (type === 'r' || type === 'j') [up[j], right] = [right, up[j]];
            }
            heights[i+1] = row;
            word[i] = right;
            if (fs) {
                number(g, (i+.5)*c, n*c+fs*.88, i+1, fs, colors[i+1]);
                number(g, n*c+fs*.88, (i+.5)*c, right, fs, colors[right]);
            }
        }
        if ('heights' in d) {
            heights.forEach((row, i) => row.forEach((h, j) => {
                const x = j*c, y = i*c;
                const focus = (i === 1 && j === 2) || (i === 2 && j === 1);
                add(g, 'circle', { cx: x, cy: y, r: 1.13, style: 'stroke:none;fill:' + (focus ? blue : 'white') });
                number(g, x, y, h, 1.72, focus ? 'white' : blue);
            }));
        }
        if (d.frame) {
            const [i,j,k] = d.frame.split(' ').map(Number);
            path(g, `M${j*c} ${i*c}h${k*c}v${k*c}h-${k*c}Z`, red, .21);
        }
        g.dataset.word = word.join('');
    }

    for (const g of document.querySelectorAll('.lk-fig [data-choices]')) {
        const c = +g.dataset.choices;
        tile(g, c, -c/2, -c/2, '+', green, ink);
        tile(g, c, -c/2, 13.3-c/2, 'b', green, ink);
    }
    for (const g of document.querySelectorAll('.lk-fig [data-tiles]')) {
        const c = +g.dataset.tiles;
        [...'rj-|+.'].forEach((t,i) => tile(g, c, 0, i*(c+.78), t, blue, green, t === '.'));
    }
    document.querySelectorAll('.lk-fig [data-stair]').forEach(staircase);
    document.querySelectorAll('.lk-fig [data-square]').forEach(square);
})();
