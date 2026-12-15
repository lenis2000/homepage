// APPROVED: Do not modify without explicit user request
// The limit-shape and entropy slides look at the very same live draw.
const lakeSurfaces = lakeLozenges.then(async sampler => {
    const small = await sampler.load('shape_for_arctic_small');
    const [green, blue, black] = ColorSchemes.find(s => s.name === 'IPAM').colors;
    const palette = [blue, black, green].map(color => new THREE.Color(color));

    // Lift the tiling by propagating vertex heights across each face. The
    // padded CFTP grid indexes vertices too. Use linear arrays so even the
    // 176,128-face mesh needs no string-keyed graph or per-vertex objects.
    function geometry(grid, stride, scale = 1, yUp = false) {
        const corners = [[0, stride, stride-1, -1], [0, stride-1, stride-2, -1], [-stride, 0, stride-1, -1]];
        const levels = [[0,0,0,0], [1,0,0,1], [1,1,0,0]];
        const count = grid.reduce((n, t) => n + (t >= 0), 0);
        const head = new Int32Array(grid.length).fill(-1);
        const next = new Int32Array(4 * count);
        const vertex = new Int32Array(4 * count);
        const level = new Int8Array(4 * count);
        const colors = new Float32Array(12 * count);
        const indices = new Uint32Array(6 * count);
        let face = 0;
        grid.forEach((t, i) => {
            if (t < 0) return;
            const base = face * 4;
            for (let k = 0; k < 4; k++) {
                const v = i + corners[t][k];
                vertex[base+k] = v;
                level[base+k] = levels[t][k];
                next[base+k] = head[v];
                head[v] = base+k;
                palette[t].toArray(colors, 3*(base+k));
            }
            indices.set([base, base+1, base+2, base, base+2, base+3], 6*face++);
        });

        const height = new Int32Array(grid.length);
        const queue = new Int32Array(grid.length);
        const seen = new Uint8Array(grid.length);
        let end = 0;
        for (let root = 0; root < head.length; root++) {
            if (head[root] < 0 || seen[root]) continue;
            let start = end;
            seen[root] = 1;
            queue[end++] = root;
            while (start < end) {
                const v = queue[start++];
                for (let p = head[v]; p >= 0; p = next[p]) {
                    const base = p - p % 4;
                    for (let k = base; k < base+4; k++) {
                        const u = vertex[k];
                        if (seen[u]) continue;
                        height[u] = height[v] + level[k] - level[p];
                        seen[u] = 1;
                        queue[end++] = u;
                    }
                }
            }
        }
        const positions = new Float32Array(colors.length);
        vertex.forEach((v, i) => {
            const h = height[v];
            positions[3*i] = h / scale;
            positions[3*i + (yUp ? 2 : 1)] = (-Math.floor(v / stride) - h) / scale;
            positions[3*i + (yUp ? 1 : 2)] = (v % stride - h) / scale;
        });
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geo.setIndex(new THREE.BufferAttribute(indices, 1));
        geo.computeVertexNormals();
        geo.center();
        return geo;
    }

    // Eight times as many tiles per side as in the small example. Start
    // during the first hexagon slide and reuse one draw in both views.
    const factor = 8;
    const key = 'lake-surface-' + factor;
    const listeners = new Set();
    let large, preview, started = false, previewStarted = false;

    function warm() {
        const mode = window.slideEngine.mode;
        if (started || mode === 'presenter') return;
        started = true;
        const fine = small.refine(factor);
        // A print window opened from the talk can reuse its actual draw.
        // Store just one digit per grid site in this tab, including padding.
        if (mode === 'print') {
            try {
                const saved = sessionStorage.getItem(key);
                if (saved?.length === fine.minGrid.length && /^[0-3]+$/.test(saved)) {
                    large = geometry(Int32Array.from(saved, v => v - 1), fine.strideJ, factor);
                    return;
                }
            } catch { /* Standalone print can always sample synchronously. */ }
        }
        function finish(grid) {
            large = geometry(grid, fine.strideJ, factor);
            preview = null;
            if (mode === 'main' || mode === 'print') {
                try { sessionStorage.setItem(key, grid.map(v => v + 1).join('')); }
                catch { /* Caching for print is optional. */ }
            }
            for (const show of listeners) show(large, true);
            listeners.clear();
        }
        if (sampler.canRunWorker) {
            fine.drawInWorker().then(finish, () => finish(fine.draw()));
        } else finish(fine.draw());
    }

    function watch(show) {
        warm();
        if (large) show(large, true);
        else {
            listeners.add(show);
            // A direct jump can reach these slides before the full draw
            // finishes. Sample an interim mesh without delaying that worker.
            if (preview) show(preview, false);
            else if (!previewStarted && sampler.canRunWorker) {
                previewStarted = true;
                const mid = small.refine(factor / 2);
                mid.drawInWorker().then(grid => {
                    if (large) return;
                    preview = geometry(grid, mid.strideJ, factor / 2);
                    for (const update of listeners) update(preview, false);
                }, () => { /* The full draw is already in progress. */ });
            }
        }
        return () => listeners.delete(show);
    }

    // Only active slides own a renderer. Orthographic view heights are in
    // units of the coarse surface, independent of sampling resolution.
    function createView(canvas) {
        const engine = window.slideEngine;
        const animate = engine.mode !== 'print' && !(engine.mode === 'mirror' && engine.mirrorOffset > 0);
        const renderer = new THREE.WebGLRenderer({
            canvas, antialias: true, preserveDrawingBuffer: engine.mode === 'print'
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        const scene = new THREE.Scene();
        scene.background = new THREE.Color(0xffffff);
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1000, 1000);
        camera.position.set(50, 50, 40);
        const controls = new THREE.OrbitControls(camera, canvas);
        const group = new THREE.Group();
        const light = new THREE.DirectionalLight(0xffffff, 0.45);
        light.position.set(10, 20, 15);
        scene.add(group, new THREE.AmbientLight(0xffffff, 0.8), light);

        function render() { renderer.render(scene, camera); }
        function resize() {
            const w = canvas.clientWidth, h = canvas.clientHeight;
            if (!w || !h) return;
            renderer.setSize(w, h, false);
            camera.left = -w/h;
            camera.right = w/h;
            camera.updateProjectionMatrix();
            render();
        }
        resize();
        window.addEventListener('resize', resize);
        controls.addEventListener('change', render);

        function clear() {
            for (const child of group.children) {
                child.geometry.dispose();
                child.material.dispose();
            }
            group.clear();
        }
        function show(geo, edges = false) {
            if (group.children[0]?.geometry === geo) return;
            clear();
            const material = new THREE.MeshPhongMaterial({
                vertexColors: true, side: THREE.DoubleSide, flatShading: true, shininess: 35
            });
            group.add(new THREE.Mesh(geo, material));
            if (edges) {
                group.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 10),
                    new THREE.LineBasicMaterial({ color: 0x182534, opacity: 0.65, transparent: true })));
            }
            render();
        }

        let frame;
        function stop() { cancelAnimationFrame(frame); }
        function move(position, target, height, duration = 0) {
            stop();
            const from = camera.position.clone(), origin = controls.target.clone();
            const to = new THREE.Vector3(...position), center = new THREE.Vector3(...target);
            const zoom = camera.zoom;
            const start = performance.now();
            function tick(now) {
                const t = animate && duration ? Math.min(1, (now-start) / duration) : 1;
                const f = t*t*(3-2*t);
                camera.position.lerpVectors(from, to, f);
                controls.target.lerpVectors(origin, center, f);
                camera.zoom = zoom * (2 / (height * zoom)) ** f;
                camera.updateProjectionMatrix();
                controls.update();
                render();
                if (t < 1) frame = requestAnimationFrame(tick);
            }
            tick(start);
        }
        function rotate(axis, speed, swing = 0) {
            stop();
            if (!animate) return;
            let previous = performance.now(), phase = 0;
            function tick(now) {
                const dt = Math.min(50, now - previous);
                previous = now;
                const change = speed * dt / 1000;
                const angle = swing ? swing * (Math.sin(phase+change) - Math.sin(phase)) : change;
                phase += change;
                camera.position.sub(controls.target).applyAxisAngle(axis, angle).add(controls.target);
                controls.update();
                frame = requestAnimationFrame(tick);
            }
            frame = requestAnimationFrame(tick);
        }
        function dispose() {
            stop();
            window.removeEventListener('resize', resize);
            controls.dispose();
            clear();
            renderer.dispose();
        }
        return { show, move, rotate, stop, dispose };
    }

    return { small, geometry, warm, watch, createView };
});
