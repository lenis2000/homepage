/**
 * Energy Slide 3D Tiling (Lazy WebGL loading)
 * Flat (sloped) tilings as universal local limits
 */

function initEnergySim() {
    (async function() {
        'use strict';

        const canvas = document.getElementById('energy-tiling-canvas');
        if (!canvas) return;

        // ===== THREE.JS (LAZY LOADED) =====
        let scene = null;
        let camera = null;
        let renderer = null;
        let controls = null;
        let meshGroup = null;
        const frustumSize = 35;

        function initThreeJS() {
            if (renderer) return;

            scene = new THREE.Scene();
            scene.background = new THREE.Color(0xffffff);

            const w = canvas.clientWidth || canvas.width;
            const h = canvas.clientHeight || canvas.height;
            const aspect = w / h;
            camera = new THREE.OrthographicCamera(
                -frustumSize * aspect / 2, frustumSize * aspect / 2,
                frustumSize / 2, -frustumSize / 2, -50000, 50000
            );
            camera.position.set(50, 50, 40);
            camera.lookAt(0, 0, 0);

            renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            renderer.setSize(w, h);

            controls = new THREE.OrbitControls(camera, renderer.domElement);
            controls.enableRotate = true;
            controls.enablePan = true;
            controls.enableZoom = true;
            const fixedPolarAngle = Math.PI / 3;
            controls.minPolarAngle = fixedPolarAngle;
            controls.maxPolarAngle = fixedPolarAngle;
            controls.addEventListener('change', () => {
                if (renderer) renderer.render(scene, camera);
            });

            // Lighting
            scene.add(new THREE.AmbientLight(0xffffff, 0.4));
            const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.3);
            hemi.position.set(0, 20, 0);
            scene.add(hemi);
            const directional = new THREE.DirectionalLight(0xffffff, 0.6);
            directional.position.set(10, 10, 15);
            scene.add(directional);
            const fill = new THREE.DirectionalLight(0xffffff, 0.25);
            fill.position.set(-10, -5, -10);
            scene.add(fill);

            meshGroup = new THREE.Group();
            scene.add(meshGroup);

            renderer.render(scene, camera);
        }

        function disposeThreeJS() {
            if (!renderer) return;

            if (meshGroup) {
                while (meshGroup.children.length > 0) {
                    const child = meshGroup.children[0];
                    if (child.geometry) child.geometry.dispose();
                    if (child.material) child.material.dispose();
                    meshGroup.remove(child);
                }
            }

            if (controls) controls.dispose();
            renderer.dispose();
            renderer = null;
            scene = null;
            camera = null;
            controls = null;
            meshGroup = null;
        }

        // Wait for LozengeModule
        if (typeof LozengeModule === 'undefined') {
            console.error('LozengeModule not loaded');
            return;
        }
        const wasm = await LozengeModule();

        const initFromTriangles = wasm.cwrap('initFromTriangles', 'number', ['number', 'number']);
        const runCFTP = wasm.cwrap('runCFTP', 'number', []);
        const exportDimersWasm = wasm.cwrap('exportDimers', 'number', []);
        const freeString = wasm.cwrap('freeString', null, ['number']);
        const repairRegionWasm = wasm.cwrap('repairRegion', 'number', []);
        const initCFTPWasm = wasm.cwrap('initCFTP', 'number', []);
        const getGridBoundsWasm = wasm.cwrap('getGridBounds', 'number', []);
        const getCFTPMinGridDataWasm = wasm.cwrap('getCFTPMinGridData', 'number', []);
        const getCFTPMaxGridDataWasm = wasm.cwrap('getCFTPMaxGridData', 'number', []);

        let gpuEngine = null;
        let gpuAvailable = false;

        async function initGPU() {
            if (gpuEngine) return gpuAvailable;
            if (typeof WebGPULozengeEngine === 'undefined') return false;
            try {
                gpuEngine = new WebGPULozengeEngine();
                await gpuEngine.init();
                gpuAvailable = true;
                return true;
            } catch (e) {
                gpuAvailable = false;
                return false;
            }
        }

        function getGridBounds() {
            const ptr = getGridBoundsWasm();
            const jsonStr = wasm.UTF8ToString(ptr);
            freeString(ptr);
            return JSON.parse(jsonStr);
        }

        function getCFTPMinRawGridData(bounds) {
            const dataPtr = getCFTPMinGridDataWasm();
            if (!dataPtr) return null;
            const data = new Int32Array(bounds.size);
            for (let i = 0; i < bounds.size; i++) {
                data[i] = wasm.getValue(dataPtr + i * 4, 'i32');
            }
            wasm._free(dataPtr);
            return data;
        }

        function getCFTPMaxRawGridData(bounds) {
            const dataPtr = getCFTPMaxGridDataWasm();
            if (!dataPtr) return null;
            const data = new Int32Array(bounds.size);
            for (let i = 0; i < bounds.size; i++) {
                data[i] = wasm.getValue(dataPtr + i * 4, 'i32');
            }
            wasm._free(dataPtr);
            return data;
        }

        function getBlackTrianglesFromFlat(flatArr) {
            const result = [];
            for (let i = 0; i < flatArr.length; i += 3) {
                if (flatArr[i + 2] === 1) {
                    result.push({ n: flatArr[i], j: flatArr[i + 1] });
                }
            }
            return result;
        }

        const N = 50;
        const IPAM = ColorSchemes.find(s => s.name === 'IPAM').colors;  // green, blue, black, light gray
        const colors = [IPAM[1], IPAM[2], IPAM[0]];
        let initialSampleDone = false;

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

        function computeHeightFunction(dimers) {
            const getVertexKeys = (dimer) => {
                const { bn, bj, t } = dimer;
                if (t === 0) {
                    return [[bn, bj], [bn+1, bj], [bn+1, bj-1], [bn, bj-1]];
                } else if (t === 1) {
                    return [[bn, bj], [bn+1, bj-1], [bn+1, bj-2], [bn, bj-1]];
                } else {
                    return [[bn-1, bj], [bn, bj], [bn+1, bj-1], [bn, bj-1]];
                }
            };

            const getHeightPattern = (t) => {
                if (t === 0) return [0, 0, 0, 0];
                if (t === 1) return [1, 0, 0, 1];
                return [1, 1, 0, 0];
            };

            const vertexToDimers = new Map();
            for (const dimer of dimers) {
                const verts = getVertexKeys(dimer);
                for (const [n, j] of verts) {
                    const key = `${n},${j}`;
                    if (!vertexToDimers.has(key)) vertexToDimers.set(key, []);
                    vertexToDimers.get(key).push(dimer);
                }
            }

            const heights = new Map();
            if (dimers.length > 0) {
                const firstDimer = dimers[0];
                const firstVerts = getVertexKeys(firstDimer);
                const startKey = `${firstVerts[0][0]},${firstVerts[0][1]}`;
                heights.set(startKey, 0);

                const queue = [startKey];
                const visited = new Set();

                while (queue.length > 0) {
                    const currentKey = queue.shift();
                    if (visited.has(currentKey)) continue;
                    visited.add(currentKey);

                    const currentH = heights.get(currentKey);
                    const [cn, cj] = currentKey.split(',').map(Number);

                    for (const dimer of vertexToDimers.get(currentKey) || []) {
                        const verts = getVertexKeys(dimer);
                        const pattern = getHeightPattern(dimer.t);

                        let myIdx = -1;
                        for (let i = 0; i < 4; i++) {
                            if (verts[i][0] === cn && verts[i][1] === cj) {
                                myIdx = i;
                                break;
                            }
                        }

                        if (myIdx >= 0) {
                            for (let i = 0; i < 4; i++) {
                                const [vn, vj] = verts[i];
                                const vkey = `${vn},${vj}`;
                                if (!heights.has(vkey)) {
                                    const newH = currentH + (pattern[i] - pattern[myIdx]);
                                    heights.set(vkey, newH);
                                    queue.push(vkey);
                                }
                            }
                        }
                    }
                }
            }

            return heights;
        }

        function drawFromDimers(dimers, triangleArr, resetCamera = true) {
            if (!meshGroup) return;

            while (meshGroup.children.length > 0) {
                const child = meshGroup.children[0];
                if (child.geometry) child.geometry.dispose();
                if (child.material) child.material.dispose();
                meshGroup.remove(child);
            }

            if (!dimers || dimers.length === 0) {
                if (renderer) renderer.render(scene, camera);
                return;
            }

            const getVertexKeys = (dimer) => {
                const { bn, bj, t } = dimer;
                if (t === 0) return [[bn, bj], [bn+1, bj], [bn+1, bj-1], [bn, bj-1]];
                else if (t === 1) return [[bn, bj], [bn+1, bj-1], [bn+1, bj-2], [bn, bj-1]];
                else return [[bn-1, bj], [bn, bj], [bn+1, bj-1], [bn, bj-1]];
            };

            const heights = computeHeightFunction(dimers);
            const to3D = (n, j, h) => ({ x: h, y: j - h, z: -n - h });
            const lozengeColors = colors;

            const geometry = new THREE.BufferGeometry();
            const vertices = [];
            const normals = [];
            const vertexColors = [];
            const indices = [];

            const addQuad = (v1, v2, v3, v4, color) => {
                const baseIndex = vertices.length / 3;
                vertices.push(v1.x, v1.y, v1.z);
                vertices.push(v2.x, v2.y, v2.z);
                vertices.push(v3.x, v3.y, v3.z);
                vertices.push(v4.x, v4.y, v4.z);

                const edge1 = { x: v2.x - v1.x, y: v2.y - v1.y, z: v2.z - v1.z };
                const edge2 = { x: v4.x - v1.x, y: v4.y - v1.y, z: v4.z - v1.z };
                const nx = edge1.y * edge2.z - edge1.z * edge2.y;
                const ny = edge1.z * edge2.x - edge1.x * edge2.z;
                const nz = edge1.x * edge2.y - edge1.y * edge2.x;
                const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;

                for (let i = 0; i < 4; i++) {
                    normals.push(nx / len, ny / len, nz / len);
                }

                const c = new THREE.Color(color);
                for (let i = 0; i < 4; i++) {
                    vertexColors.push(c.r, c.g, c.b);
                }

                indices.push(baseIndex, baseIndex + 1, baseIndex + 2);
                indices.push(baseIndex, baseIndex + 2, baseIndex + 3);
            };

            for (const dimer of dimers) {
                const verts = getVertexKeys(dimer);
                const v3d = verts.map(([n, j]) => {
                    const h = heights.get(`${n},${j}`) || 0;
                    return to3D(n, j, h);
                });
                addQuad(v3d[0], v3d[1], v3d[2], v3d[3], lozengeColors[dimer.t]);
            }

            geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
            geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
            geometry.setAttribute('color', new THREE.Float32BufferAttribute(vertexColors, 3));
            geometry.setIndex(indices);
            geometry.computeBoundingSphere();

            const material = new THREE.MeshStandardMaterial({
                vertexColors: true,
                side: THREE.DoubleSide,
                flatShading: true,
                roughness: 0.5,
                metalness: 0.15
            });
            const mesh = new THREE.Mesh(geometry, material);
            meshGroup.add(mesh);

            const edgesGeometry = new THREE.EdgesGeometry(geometry, 10);
            const edgesMaterial = new THREE.LineBasicMaterial({
                color: 0x000000,
                linewidth: 1,
                opacity: 0.5,
                transparent: true
            });
            const edges = new THREE.LineSegments(edgesGeometry, edgesMaterial);
            meshGroup.add(edges);

            if (geometry.boundingSphere) {
                const center = geometry.boundingSphere.center;
                const radius = geometry.boundingSphere.radius;

                if (resetCamera) {
                    controls.target.copy(center);
                    camera.position.set(center.x + radius, center.y + radius * 0.8, center.z + radius);
                    camera.lookAt(center);
                } else {
                    const offset = new THREE.Vector3().subVectors(camera.position, controls.target);
                    controls.target.copy(center);
                    camera.position.copy(center).add(offset);
                }
                controls.update();
            }

            renderer.render(scene, camera);
        }

        let sampling = false;
        let pendingSample = null;
        // The engine replays the steps of a slide in one task when the talk comes back to it,
        // while samples and the surface file arrive later: a result is drawn only if it is
        // still the requested view of the current visit.
        let visit = 0;
        let flatWanted = true;
        let bigRequest = 0;
        let bigShown = false;
        let bigZoomedOut = false;

        function setFlatWanted(wanted) {
            flatWanted = wanted;
            const sampleBtn = document.getElementById('energy-sample');
            if (sampleBtn) sampleBtn.disabled = !wanted;
            if (!wanted) pendingSample = null;
        }

        async function sampleQueued(A, B, resetCamera = true) {
            if (!flatWanted) return;
            if (sampling) {
                pendingSample = { A, B, resetCamera };
                return;
            }
            sampling = true;
            try {
                await sample(A, B, resetCamera);
            } finally {
                sampling = false;
                if (pendingSample && flatWanted) {
                    const next = pendingSample;
                    pendingSample = null;
                    sampleQueued(next.A, next.B, next.resetCamera);
                }
            }
        }

        async function sample(A, B, resetCamera = true) {
            const sampleVisit = visit;
            const triangles = generateTriangles(A, B);

            const dataPtr = wasm._malloc(triangles.length * 4);
            for (let i = 0; i < triangles.length; i++) {
                wasm.setValue(dataPtr + i * 4, triangles[i], 'i32');
            }
            const initPtr = initFromTriangles(dataPtr, triangles.length);
            const initResult = wasm.UTF8ToString(initPtr);
            freeString(initPtr);
            wasm._free(dataPtr);

            const initParsed = JSON.parse(initResult);

            if (initParsed.status === 'invalid') {
                const repairPtr = repairRegionWasm();
                const repairResult = wasm.UTF8ToString(repairPtr);
                freeString(repairPtr);

                const repairParsed = JSON.parse(repairResult);
                if (repairParsed.status === 'invalid') {
                    return;
                }
            }

            let dimers = [];
            const useGPU = await initGPU();

            if (useGPU && gpuEngine) {
                try {
                    initCFTPWasm();
                    const bounds = getGridBounds();

                    const minGridData = getCFTPMinRawGridData(bounds);
                    const maxGridData = getCFTPMaxRawGridData(bounds);

                    if (minGridData && maxGridData) {
                        gpuEngine.initFromWasmData(minGridData, bounds.minN, bounds.maxN, bounds.minJ, bounds.maxJ);
                        const gpuCftpOk = await gpuEngine.initCFTP(minGridData, maxGridData);

                        if (gpuCftpOk) {
                            let T = 1;
                            const maxT = 134217728;
                            let coalesced = false;

                            while (!coalesced && T <= maxT) {
                                gpuEngine.resetCFTPChains(minGridData, maxGridData);
                                const result = await gpuEngine.stepCFTP(T, Math.min(T, 10000));
                                coalesced = result.coalesced;
                                if (!coalesced) coalesced = await gpuEngine.checkCoalescence();
                                if (!coalesced) T *= 2;
                            }

                            if (coalesced) {
                                const resultGrid = await gpuEngine.getCFTPResult();
                                const blackTriangles = getBlackTrianglesFromFlat(triangles);
                                dimers = gpuEngine.gridToDimers(resultGrid, blackTriangles);
                                gpuEngine.destroyCFTP();
                            } else {
                                gpuEngine.destroyCFTP();
                                throw new Error('GPU CFTP did not coalesce');
                            }
                        } else {
                            throw new Error('GPU CFTP init failed');
                        }
                    } else {
                        throw new Error('Could not get grid data');
                    }
                } catch (e) {
                    dimers = [];
                }
            }

            if (dimers.length === 0) {
                const cftpPtr = runCFTP();
                freeString(cftpPtr);

                const dimersPtr = exportDimersWasm();
                const dimersJson = wasm.UTF8ToString(dimersPtr);
                freeString(dimersPtr);

                const parsed = JSON.parse(dimersJson);
                dimers = parsed.dimers || [];
            }

            if (sampleVisit !== visit || !flatWanted || !renderer) return;
            drawFromDimers(dimers, triangles, resetCamera);
        }

        const btn = document.getElementById('energy-sample');
        const inputA = document.getElementById('gradient-a');
        const inputB = document.getElementById('gradient-b');

        if (btn && inputA && inputB) {
            btn.addEventListener('click', () => {
                if (!renderer || !flatWanted) return;
                sampleQueued(parseFloat(inputA.value), parseFloat(inputB.value));
            });
        }

        // ===== OBJ LOADING FOR FINAL STEP =====
        let objMeshCached = null;
        let objGeometriesCached = null;
        let cameraAnimId = null;

        function loadOBJLoader() {
            return new Promise((resolve, reject) => {
                if (typeof THREE.OBJLoader !== 'undefined') { resolve(); return; }
                const script = document.createElement('script');
                script.src = 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/OBJLoader.js';
                script.onload = resolve;
                script.onerror = reject;
                document.head.appendChild(script);
            });
        }

        function easeInOutCubic(t) {
            return t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2;
        }

        function animateCamera(targetPos, targetLookAt, targetZoom, duration) {
            if (cameraAnimId) cancelAnimationFrame(cameraAnimId);
            if (!camera || !controls) return;

            const startPos = camera.position.clone();
            const startTarget = controls.target.clone();
            const startZoom = camera.zoom;
            const endPos = new THREE.Vector3(targetPos.x, targetPos.y, targetPos.z);
            const endTarget = new THREE.Vector3(targetLookAt.x, targetLookAt.y, targetLookAt.z);
            const t0 = performance.now();

            function step() {
                if (!camera || !controls) { cameraAnimId = null; return; }
                const elapsed = performance.now() - t0;
                const progress = Math.min(elapsed / duration, 1);
                const t = easeInOutCubic(progress);

                camera.position.lerpVectors(startPos, endPos, t);
                controls.target.lerpVectors(startTarget, endTarget, t);
                camera.zoom = startZoom + (targetZoom - startZoom) * t;
                camera.updateProjectionMatrix();
                controls.update();
                if (renderer) renderer.render(scene, camera);

                if (progress < 1) {
                    cameraAnimId = requestAnimationFrame(step);
                } else {
                    cameraAnimId = null;
                }
            }
            step();
        }

        async function showBigOBJ() {
            if (!meshGroup || !renderer) return;
            stopAutoRotate();
            setFlatWanted(false);
            bigShown = false;
            const request = ++bigRequest;

            // Clear current mesh
            while (meshGroup.children.length > 0) {
                const child = meshGroup.children[0];
                if (child.geometry) child.geometry.dispose();
                if (child.material) child.material.dispose();
                meshGroup.remove(child);
            }

            try {
                await loadOBJLoader();
                if (!meshGroup || request !== bigRequest) return;

                if (!objMeshCached) {
                    const loader = new THREE.OBJLoader();
                    objMeshCached = await new Promise((resolve, reject) => {
                        loader.load('/talk/visual/images/big_shape.obj', resolve, undefined, reject);
                    });
                    if (!meshGroup || request !== bigRequest) return;
                }

                // Faces coloured by the direction of their normal, as on the limit shape slide
                if (!objGeometriesCached) {
                    const faceColors = colors.map(c => new THREE.Color(c));
                    objGeometriesCached = [];
                    objMeshCached.traverse(child => {
                        if (!child.isMesh) return;
                        let geo = child.geometry.clone();
                        geo.computeVertexNormals();
                        if (geo.index) geo = geo.toNonIndexed();
                        const normalAttr = geo.getAttribute('normal');
                        const colorAttr = new Float32Array(normalAttr.count * 3);
                        for (let i = 0; i < normalAttr.count; i += 3) {
                            const nx = Math.abs(normalAttr.getX(i));
                            const ny = Math.abs(normalAttr.getY(i));
                            const nz = Math.abs(normalAttr.getZ(i));
                            const color = (nx >= ny && nx >= nz) ? faceColors[0] : (ny >= nx && ny >= nz) ? faceColors[1] : faceColors[2];
                            for (let j = 0; j < 3; j++) {
                                colorAttr[(i + j) * 3] = color.r;
                                colorAttr[(i + j) * 3 + 1] = color.g;
                                colorAttr[(i + j) * 3 + 2] = color.b;
                            }
                        }
                        geo.setAttribute('color', new THREE.BufferAttribute(colorAttr, 3));
                        objGeometriesCached.push(geo);
                    });
                }
                const clone = new THREE.Group();
                for (const geo of objGeometriesCached) {
                    clone.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
                        vertexColors: true, side: THREE.DoubleSide, flatShading: true, roughness: 0.5, metalness: 0.15
                    })));
                }
                meshGroup.add(clone);

                // Compute bounding box
                const box = new THREE.Box3().setFromObject(clone);
                const center = new THREE.Vector3();
                box.getCenter(center);
                const size = new THREE.Vector3();
                box.getSize(size);
                const maxDim = Math.max(size.x, size.y, size.z);

                // Unlock polar angle for 3D viewing
                controls.minPolarAngle = 0;
                controls.maxPolarAngle = Math.PI;

                // Hardcoded camera positions from user testing
                controls.target.set(-210.1, -592.0, 542.7);
                if (bigZoomedOut) {
                    camera.position.set(-262.2, -629.0, 592.9);
                    camera.zoom = 0.009;
                } else {
                    camera.position.set(-245.7, -546.0, 599.4);
                    camera.zoom = 0.270;
                }
                camera.updateProjectionMatrix();
                controls.update();
                renderer.render(scene, camera);
                bigShown = true;

            } catch (e) {
                console.error('[energy] Failed to load big_shape.obj:', e);
            }
        }

        function zoomOutOBJ() {
            bigZoomedOut = true;
            if (!camera || !controls || !bigShown) return;
            animateCamera(
                { x: -262.2, y: -629.0, z: 592.9 },
                { x: -210.1, y: -592.0, z: 542.7 },
                0.009,
                3000
            );
        }

        function restoreFlatTiling(presetIdx) {
            if (cameraAnimId) { cancelAnimationFrame(cameraAnimId); cameraAnimId = null; }
            if (!controls) return;
            // Restore polar angle lock
            const fixedPolar = Math.PI / 3;
            controls.minPolarAngle = fixedPolar;
            controls.maxPolarAngle = fixedPolar;
        }

        let autoRotateId = null;
        function startAutoRotate() {
            if (autoRotateId) return;
            const rotateSpeed = 0.0075;
            function rotate() {
                if (!controls || !renderer) return;
                const x = camera.position.x - controls.target.x;
                const z = camera.position.z - controls.target.z;
                const cos = Math.cos(rotateSpeed);
                const sin = Math.sin(rotateSpeed);
                camera.position.x = controls.target.x + x * cos - z * sin;
                camera.position.z = controls.target.z + x * sin + z * cos;
                camera.lookAt(controls.target);
                renderer.render(scene, camera);
                autoRotateId = requestAnimationFrame(rotate);
            }
            rotate();
        }

        function stopAutoRotate() {
            if (autoRotateId) {
                cancelAnimationFrame(autoRotateId);
                autoRotateId = null;
            }
        }

        function waitForSlideEngine() {
            if (typeof window.slideEngine !== 'undefined') {
                const presets = [
                    { A: -2, B: 0.3 },
                    { A: -0.05, B: 0.4 },
                    { A: -0.2, B: 0.3 },
                    { A: -0.2, B: 0 },
                    { A: 0, B: 0 }
                ];
                let currentPreset = 0;

                function applyPreset(idx, resetCamera = true) {
                    if (idx < 0 || idx >= presets.length) return;
                    currentPreset = idx;
                    const { A, B } = presets[idx];
                    document.getElementById('gradient-a').value = A;
                    document.getElementById('gradient-b').value = B;
                    sampleQueued(A, B, resetCamera);
                }

                const objShowStep = presets.length;     // step 5: show OBJ zoomed in
                const objZoomStep = presets.length + 1; // step 6: zoom out

                window.slideEngine.registerSimulation('surfaces-patches', {
                    start() { startAutoRotate(); },
                    pause() { stopAutoRotate(); },
                    steps: objZoomStep,
                    onStep(step) {
                        if (step === objShowStep) {
                            stopAutoRotate();
                            bigZoomedOut = false;
                            showBigOBJ();
                        } else if (step === objZoomStep) {
                            zoomOutOBJ();
                        } else if (step >= 1 && step < presets.length) {
                            applyPreset(step, false);
                        }
                    },
                    onStepBack(step) {
                        if (step === objShowStep) {
                            // Coming back from zoom-out: restore zoomed-in view
                            if (cameraAnimId) { cancelAnimationFrame(cameraAnimId); cameraAnimId = null; }
                            bigZoomedOut = false;
                            if (!camera || !controls) return;
                            camera.position.set(-245.7, -546.0, 599.4);
                            controls.target.set(-210.1, -592.0, 542.7);
                            camera.zoom = 0.270;
                            camera.updateProjectionMatrix();
                            controls.update();
                            if (renderer) renderer.render(scene, camera);
                        } else if (step === objShowStep - 1) {
                            // Coming back from OBJ to flat tiling
                            bigRequest++;
                            bigShown = false;
                            setFlatWanted(true);
                            restoreFlatTiling(step);
                            if (camera) {
                                camera.zoom = 1;
                                camera.updateProjectionMatrix();
                            }
                            applyPreset(step, true);
                            startAutoRotate();
                        } else if (step >= 0 && step < presets.length) {
                            applyPreset(step, false);
                        }
                    },
                    onSlideEnter() {
                        const initWhenReady = () => {
                            if (typeof THREE !== 'undefined' && typeof THREE.OrbitControls !== 'undefined') {
                                initThreeJS();
                                setFlatWanted(true);
                                bigShown = false;
                                bigZoomedOut = false;
                                if (!initialSampleDone) {
                                    applyPreset(0);
                                    initialSampleDone = true;
                                } else if (renderer) {
                                    renderer.render(scene, camera);
                                }
                                startAutoRotate();
                            } else {
                                setTimeout(initWhenReady, 50);
                            }
                        };
                        initWhenReady();
                    },
                    onSlideLeave() {
                        if (cameraAnimId) { cancelAnimationFrame(cameraAnimId); cameraAnimId = null; }
                        stopAutoRotate();
                        visit++;
                        bigRequest++;
                        bigShown = false;
                        pendingSample = null;
                        disposeThreeJS();
                        initialSampleDone = false;
                    }
                }, 0);
            } else {
                setTimeout(waitForSlideEngine, 50);
            }
        }
        waitForSlideEngine();
    })();
}

// Initialize when WASM is loaded
if (typeof LozengeModule !== 'undefined') {
    initEnergySim();
} else {
    window.addEventListener('wasm-loaded', initEnergySim, { once: true });
}
