// Draw six-vertex configurations and their exit permutations before the slide engine makes copies.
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
    function tile(g, c, x, y, type, west, south, shade = false) {
        const h = c / 2, w = c * .133;
        path(g, `M${x} ${y}h${c}v${c}h-${c}Z`, '#95a9bf', .093, shade ? '#d3e6f8' : 'none');
        if (type === '+' || type === '-') path(g, `M${x} ${y+h}h${c}`, west, w);
        if (type === '+' || type === '|') path(g, `M${x+h} ${y+c}v-${c}`, south, w);
        if (type === 'j') path(g, `M${x} ${y+h}a${h} ${h} 0 0 0 ${h} -${h}`, west, w);
        if (type === 'r') path(g, `M${x+h} ${y+c}a${h} ${h} 0 0 1 ${h} -${h}`, south, w);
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

    // Lexicographic order in S_4, one dot per reduced diagram.
    function counts(g) {
        const entries = g.dataset.counts.split(' ');
        entries.forEach((entry, i) => {
            const [word, count] = entry.split('=');
            const x = 50 + (i - (entries.length - 1) / 2) * 3.8;
            const color = word === '1432' ? green : blue;
            for (let k = 0; k < Number(count); k++) {
                add(g, 'circle', { cx: x, cy: 35.65 - 2.85*k, r: 1.14, style: 'stroke:none;fill:' + color });
            }
            // Alternate two label rows; adjacent four-digit words would touch on one row.
            number(g, x, 38.65 + (i % 2) * 1.75, word, 1.49, word === '1432' ? green : ink);
        });
    }

    // Row i is the exit, column w(i) the input. Layered words reverse each block in place.
    function matrix(g) {
        const d = g.dataset, width = +d.width;
        const blocks = d.blocks ? d.blocks.split(' ').map(Number) : [];
        const word = d.matrix ? d.matrix.split(' ').map(Number) : [];
        for (const size of blocks) {
            const end = word.length + size;
            for (let j = 0; j < size; j++) word.push(end-j);
        }
        const cell = width / word.length;
        let start = 0;
        blocks.forEach((size, i) => {
            const side = size * cell;
            path(g, `M${start} ${start}h${side}v${side}h-${side}Z`, 'none', 0, i%2 ? '#e9f1e7' : '#e3eef8');
            start += side;
        });
        const sample = 'sample' in d;
        const divisions = sample ? 1 : word.length;
        for (let i = 0; i <= divisions; i++) {
            const x = width*i/divisions;
            path(g, `M${x} 0v${width}M0 ${x}h${width}`, '#b6c7d8', .085);
        }
        word.forEach((value, i) => {
            const cx = (value-.5)*cell, cy = (i+.5)*cell;
            // Match the hue of the incoming strand in the 100-pipe drawing.
            const fill = sample ? `hsl(${30+360*(value-1)/word.length} 79% 52%)` : blue;
            add(g, 'circle', { cx, cy, r: sample ? .36 : .307*cell,
                style: 'fill:' + fill + ';stroke:' + (sample ? ink : 'none'), 'stroke-width': .045 });
            if (d.labels) {
                number(g, -1.6, cy, i+1, +d.labels, ink);
                number(g, cy, width+1.5, i+1, +d.labels, ink);
            }
        });
    }

    for (const g of document.querySelectorAll('.lk-fig [data-tiles]')) {
        const c = +g.dataset.tiles;
        [...'rj-|+.'].forEach((t,i) => tile(g, c, 0, i*(c+.78), t, blue, green, t === '.'));
    }
    document.querySelectorAll('.lk-fig [data-counts]').forEach(counts);
    document.querySelectorAll('.lk-fig [data-matrix], .lk-fig [data-blocks]').forEach(matrix);
    document.querySelectorAll('.lk-fig [data-square]').forEach(square);
})();
