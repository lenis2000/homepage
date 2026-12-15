// APPROVED: Do not modify without explicit user request
// Compare two mesh sizes on the same polygon. Returning to a build keeps its draw.
lakeSurfaces.then(surface => {
    const canvas = document.getElementById('limit-shape-3d-canvas');
    if (!canvas) return;
    const status = document.getElementById('limit-shape-3d-status');
    const panels = document.getElementById('limit-shape-panels');
    const { small } = surface;
    const axis = new THREE.Vector3(0, 0, 1);
    const center = [0, 0, 0];
    const initial = [30.1, -52.9, -41.5];
    const final = [-33.6, -59.5, 27.4];
    let view, unwatch, minimum, sample, large, ready, step;

    function display() {
        const fine = step >= 3 && large;
        status.textContent = step >= 3 && !ready ? 'Sampling the finer mesh…' : '';
        view.show(fine || (step === 0 ? minimum : sample), !fine);
    }

    function build(next) {
        const before = step;
        step = next;
        if (step && !sample) sample = surface.geometry(small.draw(), small.strideJ);
        panels.style.opacity = step === 5 ? '1' : '0';
        display();
        if (step < 2) view.move(initial, center, 57);
        else if (step < 4) {
            if (step === 2 || before !== 2) view.move(initial, center, 68);
            view.rotate(axis, 0.55);
        } else if (step !== 5 || before !== 4) {
            view.move(final, center, 35, before === 3 ? 1800 : 0);
        }
    }

    window.slideEngine.registerSimulation('surfaces-limit-shape', {
        steps: 5,
        onSlideEnter() {
            view = surface.createView(canvas);
            minimum = surface.geometry(small.minGrid, small.strideJ);
            build(0);
            unwatch = surface.watch((result, complete) => {
                large = result;
                ready = complete;
                if (step >= 3) display();
            });
        },
        onStep: build,
        onStepBack: build,
        reset() { build(0); },
        pause() { view?.stop(); },
        start() { if (step === 2 || step === 3) view?.rotate(axis, 0.55); },
        onSlideLeave() {
            unwatch();
            view.dispose();
            view = minimum = sample = large = null;
            ready = false;
            status.textContent = '';
        }
    }, 0);
});
