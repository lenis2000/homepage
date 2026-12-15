// Fair-coin staircases and the deterministic limit. Every build draws synchronously.
(function () {
    'use strict';

    const slide = document.getElementById('schubert-arc');
    if (!slide) return;
    const canvas = slide.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const layers = slide.querySelectorAll('[data-arc-step]');
    const n = 2000;
    const word = new Uint16Array(n);
    const coins = new Uint32Array(Math.ceil(n*(n-1)/64));
    let step = 0;

    function sample() {
        // getRandomValues takes at most 65536 bytes per request.
        for (let i = 0; i < coins.length; i += 16384) {
            crypto.getRandomValues(coins.subarray(i, i + 16384));
        }
        for (let i = 0; i < n; i++) word[i] = i+1;
        // Bottom to top, column by column. A cross swaps an increasing pair.
        // A repeated crossing would undo an inversion, so leave the pair alone.
        let bit = 0;
        for (let col = 0; col < n-1; col++) {
            for (let i = n-2; i >= col; i--, bit++) {
                if ((coins[bit >>> 5] >>> (bit & 31)) & 1) {
                    const a = word[i], b = word[i+1];
                    if (a < b) {
                        word[i] = b;
                        word[i+1] = a;
                    }
                }
            }
        }
    }

    function draw(k) {
        step = k;
        layers.forEach(layer => { layer.hidden = k < +layer.dataset.arcStep; });
        const u = canvas.width;
        ctx.setTransform(u, 0, 0, -u, 0, u);
        ctx.fillStyle = '#f7f9fc';
        ctx.fillRect(0, 0, 1, 1);
        ctx.strokeStyle = '#91a9c2';
        ctx.lineWidth = .005;
        ctx.strokeRect(0, 0, 1, 1);
        ctx.fillStyle = '#2665a8';
        ctx.beginPath();
        for (let i = 0; i < n; i++) {
            const x = (i+.5)/n, y = (word[i]-.5)/n;
            ctx.moveTo(x+.0028, y);
            ctx.arc(x, y, .0028, 0, Math.PI*2);
        }
        ctx.fill();
        if (k >= 1) {
            ctx.strokeStyle = '#3f7f2b';
            ctx.lineWidth = .0037;
            ctx.setLineDash([.015, .011]);
            ctx.beginPath();
            ctx.moveTo(.5, 1);
            ctx.lineTo(0, 0);
            ctx.lineTo(1, .5);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.strokeStyle = '#bf2634';
            ctx.lineWidth = .0058;
            ctx.beginPath();
            ctx.arc(.5, .5, .5, 0, Math.PI/2);
            ctx.stroke();
        }
    }

    slide.querySelector('button').addEventListener('click', event => {
        event.stopPropagation();
        sample();
        draw(step);
    });

    function register() {
        window.slideEngine.registerSimulation(slide.id, {
            steps: 2,
            onSlideEnter() { sample(); draw(0); },
            onStep: draw,
            onStepBack: draw,
            reset() { draw(0); }
        });
    }
    if (window.slideEngine) register();
    else document.addEventListener('DOMContentLoaded', register, { once: true });
})();
