// Corner growth from the Stacking Cubes opening. Each inside corner has the
// same chance to receive the next cube. This is not a uniform draw of a pile.
(() => {
    const slide = document.getElementById('atoms-arrangements');
    if (!slide) return;
    const canvas = slide.querySelector('canvas');
    const button = slide.querySelector('button');
    const question = slide.querySelector('#crystal-question');
    const side = 100;
    const growthMs = 26000;

    function cubeCount(ms) {
        // The first three seconds play at 1x. Ramp linearly to 2x by five
        // seconds, then keep that speed. Integrate the rate for a smooth join.
        const ramp = Math.max(0, Math.min(2000, ms - 3000));
        const elapsed = ms + ramp * ramp / 4000 + Math.max(0, ms - 5000);
        const t = elapsed / growthMs;
        const diameter = 1 + 19 * t * (0.55 + 0.45 * t);
        return Math.round(diameter ** 3);
    }

    function createCrystal(seed) {
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0x1a1a2e);
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 5000);
        const controls = new THREE.OrbitControls(camera, canvas);
        // Keep the coordinates, target and camera track of visual/nature-builds.
        const start = new THREE.Vector3(10.2, -110.4, -10.8);
        const end = new THREE.Vector3(39.6, -140.4, 39.6);
        controls.target.set(-13.4, -89.2, 12.4);
        const key = new THREE.DirectionalLight(0xffffff, 1.2);
        key.position.set(15, 20, 5);
        const fill = new THREE.DirectionalLight(0xffffff, 0.3);
        fill.position.set(-10, 5, -5);
        scene.add(key, fill, new THREE.AmbientLight(0xffffff, 0.35),
            new THREE.HemisphereLight(0x6666aa, 0x222244, 0.25));

        // One square per column in each of the three directions. Adding a
        // cube moves just its three exposed faces out by one lattice unit.
        const square = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0);
        const metal = new THREE.MeshStandardMaterial({
            side: THREE.DoubleSide, roughness: 0.3, metalness: 0.5
        });
        const walls = new THREE.Group();
        // The growing pile is the complement of the solid in the original.
        // Its first cube touches the vertex (0, -100, 0).
        walls.position.y = -side;
        walls.scale.x = -1;
        scene.add(walls);
        const faces = [0, 1, 2].map(axis => {
            const mesh = new THREE.InstancedMesh(square, metal, side * side);
            mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            const u = (axis + 1) % 3, v = (axis + 2) % 3;
            const m = new THREE.Matrix4().makeBasis(
                new THREE.Vector3().setComponent(u, 1),
                new THREE.Vector3().setComponent(v, 1),
                new THREE.Vector3().setComponent(axis, 1));
            for (let j = 0; j < side; j++) {
                for (let i = 0; i < side; i++) {
                    m.elements[12 + u] = i;
                    m.elements[12 + v] = j;
                    mesh.setMatrixAt(i + side * j, m);
                }
            }
            walls.add(mesh);
            return mesh;
        });

        const height = new Uint8Array(side * side);
        const corners = [];
        let count, random;
        function reset() {
            random = seed;
            count = 0;
            height.fill(0);
            corners.length = 0;
            corners.push(0);
            faces.forEach(({ instanceMatrix }, axis) => {
                for (let i = 12 + axis; i < instanceMatrix.array.length; i += 16) {
                    instanceMatrix.array[i] = 0;
                }
            });
        }
        function consider(i) {
            const z = height[i];
            if (z < side && (i % side === 0 || height[i - 1] > z)
                && (i < side || height[i - side] > z)) corners.push(i);
        }
        function growTo(n) {
            if (count === n) return;
            if (n < count) reset();
            while (count < n) {
                // Replaying the seed reproduces the same crystal in the mirrors.
                random ^= random << 13;
                random ^= random >>> 17;
                random ^= random << 5;
                const k = Math.floor((random >>> 0) / 4294967296 * corners.length);
                const i = corners[k];
                corners[k] = corners[corners.length - 1];
                corners.pop();
                const x = i % side, y = Math.floor(i / side), z = height[i]++;
                faces[0].instanceMatrix.array[16 * (y + side * z) + 12]++;
                faces[1].instanceMatrix.array[16 * (z + side * x) + 13]++;
                faces[2].instanceMatrix.array[16 * i + 14]++;
                count++;
                // Only successors at the old height can have just become legal.
                consider(i);
                if (x + 1 < side && height[i + 1] === z) consider(i + 1);
                if (y + 1 < side && height[i + side] === z) consider(i + side);
            }
            faces.forEach(mesh => { mesh.instanceMatrix.needsUpdate = true; });
            render();
        }

        function render() { renderer.render(scene, camera); }
        function resize() {
            const w = canvas.clientWidth, h = canvas.clientHeight;
            if (!w || !h) return;
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            render();
        }
        function move(t) {
            camera.position.lerpVectors(start, end, t);
            // OrbitControls skips change events for very small last steps.
            if (!controls.update() && (t === 0 || t === 1)) render();
        }
        function dispose() {
            window.removeEventListener('resize', resize);
            controls.dispose();
            faces.forEach(mesh => mesh.dispose());
            metal.dispose();
            square.dispose();
            renderer.dispose();
        }
        reset();
        move(0);
        resize();
        window.addEventListener('resize', resize);
        controls.addEventListener('change', render);
        return { growTo, move, dispose, get count() { return count; } };
    }

    function register() {
        const engine = window.slideEngine;
        const print = engine.mode === 'print';
        const animate = !print && !(engine.mode === 'mirror' && engine.mirrorOffset > 0);
        const seed = (!print && parseInt(engine.pairId(), 36) >>> 0) || 20261215;
        let view, frame, step, elapsed = 0, frozen = cubeCount(growthMs);

        function stop() {
            cancelAnimationFrame(frame);
            frame = null;
        }
        function run(duration, draw) {
            const start = performance.now();
            function tick(now) {
                const t = Math.max(0, Math.min(1, (now - start) / duration));
                draw(t);
                frame = t < 1 ? requestAnimationFrame(tick) : null;
            }
            frame = requestAnimationFrame(tick);
        }

        function build(next) {
            const before = step;
            stop();
            step = next;
            question.style.visibility = step === 4 ? 'visible' : 'hidden';
            button.hidden = print || step > 1;
            button.textContent = step === 0 ? '▶' : 'Ⅱ';
            button.setAttribute('aria-label', step === 0 ? 'Start crystal growth' : 'Pause crystal growth');
            if (step === 0) {
                view.move(0);
                view.growTo(0);
            } else if (step === 1) {
                if (!animate) view.growTo(500);
                else {
                    const from = before === 2 && elapsed < growthMs ? elapsed : 0;
                    run(growthMs - from, t => {
                        elapsed = from + (growthMs - from) * t;
                        view.growTo(cubeCount(elapsed));
                        if (t === 1) button.hidden = true;
                    });
                }
            } else if (step === 2) {
                // On back-navigation the engine restores all builds in one
                // task, before the first growth frame can run.
                if (engine.mode === 'main' && view.count > 0) {
                    frozen = view.count;
                    engine.channel?.postMessage({ type: 'lake-crystal-paused', frozen });
                }
                view.growTo(frozen);
                view.move(0);
            } else if (step === 3 && before === 2 && animate) {
                run(3000, t => view.move(t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2));
            } else {
                view.move(1);
            }
        }

        if (engine.mode === 'main') {
            engine.channel?.addEventListener('message', ({ data }) => {
                if (data.type === 'lake-crystal-request' && view && step >= 2) {
                    engine.channel.postMessage({ type: 'lake-crystal-paused', frozen });
                }
            });
        } else if (engine.mode === 'mirror' && engine.mirrorOffset === 0) {
            engine.channel?.addEventListener('message', ({ data }) => {
                if (data.type === 'lake-crystal-paused') {
                    frozen = data.frozen;
                    if (view && step >= 2) view.growTo(frozen);
                }
            });
            engine.channel?.postMessage({ type: 'lake-crystal-request' });
        }
        button.addEventListener('click', event => {
            event.stopPropagation();
            if (engine.mode === 'main' && step < 2) engine.nextStep();
        });
        engine.registerSimulation(slide.id, {
            steps: 4,
            onSlideEnter() {
                view = createCrystal(seed);
                build(0);
            },
            onStep: build,
            onStepBack: build,
            onSlideLeave() {
                stop();
                view?.dispose();
                view = null;
            }
        });
    }
    if (window.slideEngine) register();
    else document.addEventListener('DOMContentLoaded', register, { once: true });
})();
