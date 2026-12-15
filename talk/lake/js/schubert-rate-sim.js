// Panova–Petrov, Theorem 5.1. The curve is an asymptotic result.
// The square beside it shows an exact finite optimizer from _scripts/schubert-blocks.py.
(function () {
    'use strict';

    const slide = document.getElementById('schubert-rate');
    if (!slide) return;
    const frames = [
        [2, 4, 8, 20, 46],
        [1, 2, 5, 8, 13, 20, 31],
        [1, 2, 4, 6, 7, 9, 10, 12, 14, 15]
    ];
    const word = slide.querySelector('[data-rate-word]');
    const marker = slide.querySelector('[data-rate-marker]');
    const captions = slide.querySelectorAll('[data-rate-caption]');
    const x = b => 10.4 + 21.5*b, y = c => 43.4 - 29*c;

    function rate(beta) {
        const t = 1 + beta;
        if (beta >= 1) return Math.log2(t)/2;
        // Bisect the unique root in (0, 1/sqrt(t)] for 0 <= beta < 1 (5.2).
        const logLambda = 2 * Math.log1p(Math.sqrt(t));
        let lo = 0, hi = 1 / Math.sqrt(t);
        for (let j = 0; j < 52; j++) {
            const a = (lo+hi)/2;
            const f = (1+a*a)*logLambda - a*Math.log(t) + 2*a*Math.log(a)
                - (1+a)**2 * Math.log1p(a) + (1-a)**2 * Math.log1p(-a);
            if (f > 0) lo = a;
            else hi = a;
        }
        const a = (lo+hi)/2;
        return (a*logLambda - (1+a)*Math.log1p(a) - (1-a)*Math.log1p(-a))/(2*Math.LN2);
    }

    const curve = Array.from({length: 201}, (_, i) => {
        const b = i / 100;
        return (i ? 'L' : 'M') + x(b).toFixed(3) + ' ' + y(rate(b)).toFixed(4);
    });
    slide.querySelector('[data-rate-curve]').setAttribute('d', curve.join(''));

    function draw(k) {
        captions.forEach(el => { el.style.display = +el.dataset.rateCaption === k ? '' : 'none'; });
        const c = rate(k);
        marker.innerHTML = `<circle cx="${x(k)}" cy="${y(c)}" r=".64" style="stroke:white;fill:#bf2634" stroke-width=".13"/>
            <text x="${x(k) + (k === 0 ? 4.2 : -4.4)}" y="${y(c)-(k === 0 ? 3.85 : 2.25)}" class="lk-d" font-size="1.95">${c.toFixed(4)}</text>`;

        let used = 0, points = '', tiles = '';
        const cell = .25;
        for (const length of frames[k]) {
            const left = cell*used, top = cell*(80-used-length), side = cell*length;
            tiles += `M${left} ${top}h${side}v${side}h-${side}Z`;
            for (let j = 0; j < length; j++) {
                points += `M${left+cell*j} ${top+cell*j}h.25v.25h-.25Z`;
            }
            used += length;
        }
        word.innerHTML = `<path d="M0 0h20v20H0Z" fill="#f8fafc" stroke="#b3c4d4" stroke-width=".1"/>
            <path d="${tiles}" fill="#dbe9f7" stroke="#9ab4ce" stroke-width=".057"/>
            <path d="${points}" fill="#215b98" stroke="#215b98" stroke-width=".068"/>`;
    }
    draw(0);

    function register() {
        window.slideEngine.registerSimulation(slide.id, {
            steps: 2,
            onSlideEnter() { draw(0); },
            onStep: draw,
            onStepBack: draw,
            reset() { draw(0); }
        });
    }
    if (window.slideEngine) register();
    else document.addEventListener('DOMContentLoaded', register, { once: true });
})();
