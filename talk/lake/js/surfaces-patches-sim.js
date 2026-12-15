// APPROVED: Do not modify without explicit user request
// Sample a plane with each of five boundary slopes, then inspect the same
// random surface that appeared on the previous slide.
Promise.all([lakeLozenges, lakeSurfaces]).then(([sampler, surface]) => {
    const canvas = document.getElementById('energy-tiling-canvas');
    if (!canvas) return;
    const layers = document.querySelectorAll('#surfaces-patches [data-patch-step]');
    const heading = document.getElementById('patch-examples');
    const N = 50;
    // Slope parameters and view height. The first patch is much steeper.
    const presets = [[-2, 0.3, 130], [-0.05, 0.4, 58], [-0.2, 0.3, 63], [-0.2, 0, 86], [0, 0, 70]];
    const button = document.getElementById('energy-sample');
    const inputA = document.getElementById('gradient-a');
    const inputB = document.getElementById('gradient-b');
    const axis = new THREE.Vector3(0, 1, 0);
    const center = [0, 0, 0];
    const patches = new Map();
    let view, unwatch, large, step;

    function generateSteppedPath(A, B) {
        const path = [];
        function addPoint(x, y, h, prevH) {
            if (path.length > 0 && h !== prevH) {
                const lastPt = path[path.length - 1];
                if (h > prevH) {
                    for (let hh = prevH + 1; hh <= h; hh++) {
                        path.push({ x: lastPt.x, y: lastPt.y, z: hh });
                    }
                } else {
                    for (let hh = prevH - 1; hh >= h; hh--) {
                        path.push({ x: lastPt.x, y: lastPt.y, z: hh });
                    }
                }
            }
            path.push({ x, y, z: h });
            return h;
        }

        let prevH = Math.round(A * 0 + B * 0);
        path.push({ x: 0, y: 0, z: prevH });

        for (let x = 1; x <= N; x++) {
            prevH = addPoint(x, 0, Math.round(A * x + B * 0), prevH);
        }
        for (let y = 1; y <= N; y++) {
            prevH = addPoint(N, y, Math.round(A * N + B * y), prevH);
        }
        for (let x = N - 1; x >= 0; x--) {
            prevH = addPoint(x, N, Math.round(A * x + B * N), prevH);
        }
        for (let y = N - 1; y >= 1; y--) {
            prevH = addPoint(0, y, Math.round(A * 0 + B * y), prevH);
        }
        const h0 = Math.round(A * 0 + B * 0);
        if (h0 !== prevH) {
            addPoint(0, 0, h0, prevH);
        }
        return path;
    }

    function projectToLattice(path) {
        return path.map(p => {
            const t = (p.x + p.y + p.z) / 3;
            return { x: p.x - t, y: p.y - t, z: p.z - t };
        });
    }

    function to2DLattice(p3d) {
        return { u: p3d.x - p3d.z, v: p3d.y - p3d.z };
    }

    function pointInPolygon(px, py, polygon) {
        let inside = false;
        for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
            const xi = polygon[i].u, yi = polygon[i].v;
            const xj = polygon[j].u, yj = polygon[j].v;
            if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) {
                inside = !inside;
            }
        }
        return inside;
    }

    function generateTriangles(A, B) {
        const steppedPath = generateSteppedPath(A, B);
        const projected3D = projectToLattice(steppedPath);
        const polygon2D = projected3D.map(to2DLattice);

        const uVals = polygon2D.map(p => p.u);
        const vVals = polygon2D.map(p => p.v);
        const minU = Math.floor(Math.min(...uVals)) - 2;
        const maxU = Math.ceil(Math.max(...uVals)) + 2;
        const minV = Math.floor(Math.min(...vVals)) - 2;
        const maxV = Math.ceil(Math.max(...vVals)) + 2;

        const triangles = [];

        for (let n = minU; n <= maxU; n++) {
            for (let j = minV; j <= maxV; j++) {
                const blackU = n + 2/3, blackV = j + 1/3;
                if (pointInPolygon(blackU, blackV, polygon2D)) {
                    triangles.push(n, j, 1);
                }
                const whiteU = n + 1/3, whiteV = j + 2/3;
                if (pointInPolygon(whiteU, whiteV, polygon2D)) {
                    triangles.push(n, j, 2);
                }
            }
        }

        return triangles;
    }

    function patch(a, b, fresh = false) {
        const key = [a, b].join(',');
        const cached = patches.get(key);
        if (cached && !fresh) {
            view.show(cached, true);
            return;
        }
        const region = sampler.region(generateTriangles(a, b), true);
        // These narrow patches typically couple in 1,024–2,048 sweeps.
        // Starting from the bounding box area would cost up to 32,768.
        const geometry = surface.geometry(region.draw(1024), region.strideJ, 1, true);
        patches.set(key, geometry);
        view.show(geometry, true);
    }

    function showSurface(duration = 0) {
        view.show(large);
        if (step === 5) view.move([-38, 43, 58], [-2.6, -3.1, 1], 3.8);
        // The correlations note covers the top of the canvas.
        else if (step === 7) view.move([-52, -34, 50], [0, 3, 0], 56, duration);
        else view.move([-52, -37, 50], center, 53, duration);
    }

    function build(next) {
        const previous = step;
        step = next;
        layers.forEach(layer => { layer.hidden = step < Number(layer.dataset.patchStep); });
        heading.style.visibility = step < presets.length ? '' : 'hidden';
        button.disabled = step >= presets.length;
        if (step >= presets.length) {
            view.stop();
            if (large) showSurface(previous === 5 ? 3000 : previous >= 6 ? 800 : 0);
            return;
        }

        const [a, b, height] = presets[step];
        inputA.value = a;
        inputB.value = b;
        view.move(step === 0 ? [-40, 70, 28] : [-50, 40, 50], center, height);
        patch(a, b);
        view.rotate(axis, 0.75, 0.26);
    }

    button.addEventListener('click', event => {
        event.stopPropagation();
        if (!view || button.disabled) return;
        patch(Number(inputA.value), Number(inputB.value), true);
    });

    window.slideEngine.registerSimulation('surfaces-patches', {
        steps: 7,
        onSlideEnter() {
            view = surface.createView(canvas);
            build(0);
            unwatch = surface.watch(result => {
                large = result;
                if (step >= presets.length) showSurface();
            });
        },
        onStep: build,
        onStepBack: build,
        start() { if (step < presets.length) view?.rotate(axis, 0.75, 0.26); },
        pause() { view?.stop(); },
        onSlideLeave() {
            unwatch();
            view.dispose();
            view = large = null;
            patches.clear();
        }
    }, 0);
});
