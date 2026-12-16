// Uniform domino tiling of the Aztec diamond by domino shuffling, grown live from order 1.
// The shuffling rules follow js/q-shuffling-engine.js: cell (x, y) is the unit square
// [x, x+1] x [y, y+1], the diamond of order k is |x+1/2| + |y+1/2| <= k, and a domino
// is stored by its lower-left cell and the direction it moves in.
(function () {
    'use strict';

    const slide = document.getElementById('schubert-aztec');
    if (!slide) return;
    const canvas = slide.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const ORDER = 64;
    const STEP_MS = 35;
    const N = 0, S = 1, E = 2, W = 3;
    const COLORS = ColorSchemes.find(scheme => scheme.name === 'IPAM').colors;

    let frames = [];
    let timer = null;

    function snapshot(k, xs, ys, ts) {
        return { k, x: Int16Array.from(xs), y: Int16Array.from(ys), t: Uint8Array.from(ts) };
    }

    // Every order from 1 to n, so the growth can be replayed without sampling again.
    function sample(n) {
        let xs = [], ys = [], ts = [];
        if (Math.random() < 0.5) {
            xs.push(-1, 0); ys.push(-1, -1); ts.push(W, E);
        } else {
            xs.push(-1, -1); ys.push(-1, 0); ts.push(S, N);
        }
        const out = [snapshot(1, xs, ys, ts)];
        for (let k = 1; k < n; k++) {
            // Owner of each cell of the order-k diamond; cells run over [-k, k).
            const m = 2*k;
            const owner = new Int32Array(m*m).fill(-1);
            const at = (x, y) => (x < -k || x >= k || y < -k || y >= k) ? -1 : owner[(x+k)*m + y+k];
            for (let i = 0; i < ts.length; i++) {
                owner[(xs[i]+k)*m + ys[i]+k] = i;
                if (ts[i] <= S) owner[(xs[i]+1+k)*m + ys[i]+k] = i;
                else owner[(xs[i]+k)*m + ys[i]+1+k] = i;
            }
            // A 2x2 block holding an N below an S, or an E left of a W, is destroyed.
            const bad = new Uint8Array(ts.length);
            for (let bx = -k; bx < k-1; bx++) {
                for (let by = -k; by < k-1; by++) {
                    const d00 = at(bx, by), d10 = at(bx+1, by), d01 = at(bx, by+1), d11 = at(bx+1, by+1);
                    if (d00 < 0 || d10 < 0 || d01 < 0 || d11 < 0) continue;
                    if (d00 === d10 && d01 === d11 && d00 !== d01 && ts[d00] === N && ts[d01] === S) {
                        bad[d00] = bad[d01] = 1;
                    }
                    if (d00 === d01 && d10 === d11 && d00 !== d10 && ts[d00] === E && ts[d10] === W) {
                        bad[d00] = bad[d10] = 1;
                    }
                }
            }
            const nx = [], ny = [], nt = [];
            for (let i = 0; i < ts.length; i++) {
                if (bad[i]) continue;
                const t = ts[i];
                nx.push(xs[i] + (t === E ? 1 : t === W ? -1 : 0));
                ny.push(ys[i] + (t === N ? 1 : t === S ? -1 : 0));
                nt.push(t);
            }
            // The empty cells of the order-(k+1) diamond split into 2x2 blocks. The first
            // empty cell in (x, y) order is the lower left corner of its block.
            const K = k+1, M = 2*K;
            const full = new Uint8Array(M*M);
            const inside = (x, y) => Math.abs(x + 0.5) + Math.abs(y + 0.5) <= K;
            const free = (x, y) => inside(x, y) && !full[(x+K)*M + y+K];
            const fill = (x, y) => { full[(x+K)*M + y+K] = 1; };
            for (let i = 0; i < nt.length; i++) {
                fill(nx[i], ny[i]);
                if (nt[i] <= S) fill(nx[i]+1, ny[i]); else fill(nx[i], ny[i]+1);
            }
            for (let bx = -K; bx < K-1; bx++) {
                for (let by = -K; by < K-1; by++) {
                    if (!free(bx, by) || !free(bx+1, by) || !free(bx, by+1) || !free(bx+1, by+1)) continue;
                    if (Math.random() < 0.5) {
                        nx.push(bx, bx+1); ny.push(by, by); nt.push(W, E);
                    } else {
                        nx.push(bx, bx); ny.push(by, by+1); nt.push(S, N);
                    }
                    fill(bx, by); fill(bx+1, by); fill(bx, by+1); fill(bx+1, by+1);
                }
            }
            xs = nx; ys = ny; ts = nt;
            out.push(snapshot(K, xs, ys, ts));
        }
        return out;
    }

    function draw(frame) {
        const size = canvas.width, s = size / (2*ORDER);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, size, size);
        // Diamond coordinates, y up, the order-ORDER diamond filling the canvas.
        ctx.setTransform(s, 0, 0, -s, size/2, size/2);
        ctx.lineJoin = 'round';
        ctx.lineWidth = 0.077;
        ctx.strokeStyle = '#203044';
        for (let c = 0; c < 4; c++) {
            ctx.beginPath();
            for (let i = 0; i < frame.t.length; i++) {
                if (frame.t[i] !== c) continue;
                if (c <= S) ctx.rect(frame.x[i], frame.y[i], 2, 1);
                else ctx.rect(frame.x[i], frame.y[i], 1, 2);
            }
            ctx.fillStyle = COLORS[c];
            ctx.fill();
            ctx.stroke();
        }
    }

    function stop() {
        if (timer) { clearTimeout(timer); timer = null; }
    }

    function register() {
        const engine = window.slideEngine;
        const { mode, channel } = engine;
        let final = null;

        // The talk window owns the sample; mirrors draw its final frame.
        function send() {
            if (mode === 'main' && final) channel?.postMessage({ type: 'lake-aztec-sample', frame: final });
        }

        function play(animate) {
            stop();
            frames = sample(ORDER);
            final = frames[frames.length - 1];
            send();
            if (!animate) {
                draw(final);
                return;
            }
            // Coming back to the revealed build shows the finished tiling under the circle.
            const revealed = () => slide.querySelector('.fragment.visible');
            let shown = 0;
            const tick = () => {
                if (revealed()) {
                    draw(final);
                    timer = null;
                    return;
                }
                draw(frames[shown++]);
                timer = shown < frames.length ? setTimeout(tick, STEP_MS) : null;
            };
            timer = setTimeout(tick, 0);
        }

        if (mode === 'presenter') return;

        if (mode === 'mirror') {
            channel?.addEventListener('message', ({ data }) => {
                if (data.type === 'lake-aztec-sample') {
                    final = data.frame;
                    draw(final);
                }
            });
            channel?.postMessage({ type: 'lake-aztec-request' });
            return;
        }
        play(false);
        if (mode === 'main') {
            channel?.addEventListener('message', ({ data }) => {
                if (data.type === 'lake-aztec-request') send();
            });
        }

        slide.querySelector('button').addEventListener('click', event => {
            event.stopPropagation();
            play(mode === 'main');
        });

        engine.registerSimulation(slide.id, {
            onSlideEnter() { if (mode === 'main') play(true); },
            onSlideLeave() {
                stop();
                if (final) draw(final);
            }
        });
    }
    if (window.slideEngine) register();
    else document.addEventListener('DOMContentLoaded', register, { once: true });
})();
