// APPROVED: Do not modify without explicit user request
/**
 * From Paths to 3D: Asymmetric hexagon a×12×9 with uniform CFTP sampling
 * Two simulations: 3D hexagon (Three.js) + Snowflake (2D Canvas)
 */

// ===== Hexagon 3D Simulation =====
function init2to3dHexagonSim() {
    (async function() {
        'use strict';

        const canvas = document.getElementById('bridge-3d-canvas');
        const descEl = document.getElementById('bridge-description');
        if (!canvas) return;

        const sampler = await lakeLozenges;
        const snowflake = await init2to3dSnowflakeSim(sampler);

        // Parameters: a x B x C hexagon (a varies 1-9)
        const B = 12, C = 9;
        let currentA = 1;
        let currentDimers = [];

        // Colors (IPAM scheme)
        const IPAM = ColorSchemes.find(s => s.name === 'IPAM').colors;  // green, blue, black, light gray
        const colors = [IPAM[1], IPAM[2], IPAM[0]];

        // ===== THREE.JS RENDERING (LAZY LOADED) =====
        let scene = null;
        let renderer = null;
        let camera = null;
        let controls = null;
        let meshGroup = null;
        let needsCenterCamera = true;
        const frustumSize = 30;
        let aspect = 1;

        function initThreeJS() {
            if (renderer) return;

            scene = new THREE.Scene();
            scene.background = new THREE.Color(0xffffff);

            renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: window.slideEngine.mode === 'print' });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

            aspect = canvas.clientWidth / canvas.clientHeight || 1;
            camera = new THREE.OrthographicCamera(
                -frustumSize * aspect / 2, frustumSize * aspect / 2,
                frustumSize / 2, -frustumSize / 2,
                0.1, 1000
            );

            camera.up.set(0, 0, 1);

            controls = new THREE.OrbitControls(camera, renderer.domElement);
            controls.enableDamping = true;
            controls.dampingFactor = 0.1;
            controls.rotateSpeed = 0.8;
            controls.panSpeed = 0.8;
            controls.zoomSpeed = 1.2;
            controls.enablePan = true;
            controls.enableZoom = true;

            // Lighting (matches ultimate lozenge standard preset)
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

            controls.addEventListener('change', () => {
                if (!isRunning && renderer) renderer.render(scene, camera);
            });

            resize();
        }

        function disposeThreeJS() {
            if (!renderer) return;

            stopAutoRotate();
            if (animationId) { cancelAnimationFrame(animationId); animationId = null; }
            isRunning = false;

            if (meshGroup) {
                while (meshGroup.children.length > 0) {
                    const child = meshGroup.children[0];
                    if (child.geometry) child.geometry.dispose();
                    if (child.material) {
                        if (Array.isArray(child.material)) child.material.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
                        else child.material.dispose();
                    }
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
            needsCenterCamera = true;
        }

        function resize() {
            if (!renderer || !camera) return;
            const w = canvas.clientWidth, h = canvas.clientHeight;
            if (w === 0 || h === 0) return;
            renderer.setSize(w, h, false);
            aspect = w / h;
            camera.left = -frustumSize * aspect / 2;
            camera.right = frustumSize * aspect / 2;
            camera.top = frustumSize / 2;
            camera.bottom = -frustumSize / 2;
            camera.updateProjectionMatrix();
        }
        window.addEventListener('resize', resize);

        function getVertexKeys(dimer) {
            const { bn, bj, t } = dimer;
            if (t === 0) return [[bn, bj], [bn+1, bj], [bn+1, bj-1], [bn, bj-1]];
            if (t === 1) return [[bn, bj], [bn+1, bj-1], [bn+1, bj-2], [bn, bj-1]];
            return [[bn-1, bj], [bn, bj], [bn+1, bj-1], [bn, bj-1]];
        }

        function getHeightPattern(t) {
            if (t === 0) return [0, 0, 0, 0];
            if (t === 1) return [1, 0, 0, 1];
            return [1, 1, 0, 0];
        }

        function to3D(n, j, h) {
            return { x: h, y: -n - h, z: j - h };
        }

        function centerCamera(heights) {
            if (!camera || !controls) return;
            let minX = Infinity, maxX = -Infinity;
            let minY = Infinity, maxY = -Infinity;
            let minZ = Infinity, maxZ = -Infinity;
            for (const [key, h] of heights) {
                const [n, j] = key.split(',').map(Number);
                const p = to3D(n, j, h);
                minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
                minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
                minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
            }
            const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, cz = (minZ + maxZ) / 2;
            const size = Math.max(maxX - minX, maxY - minY, maxZ - minZ) || 10;
            controls.target.set(cx, cy, cz);
            camera.position.set(cx - size * 3.0, cy + size * 1.5, cz + size * 1.5);
            camera.lookAt(cx, cy, cz);
            controls.update();
        }

        function clearFog() {
            if (scene) { scene.background = new THREE.Color(0xffffff); scene.fog = null; }
        }

        function buildGeometry() {
            if (!meshGroup) return;
            clearFog();

            while (meshGroup.children.length > 0) {
                const child = meshGroup.children[0];
                if (child.geometry) child.geometry.dispose();
                if (child.material) {
                    if (Array.isArray(child.material)) child.material.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
                    else child.material.dispose();
                }
                meshGroup.remove(child);
            }

            if (currentDimers.length === 0) return;

            const vertexToDimers = new Map();
            for (const dimer of currentDimers) {
                for (const [n, j] of getVertexKeys(dimer)) {
                    const key = `${n},${j}`;
                    if (!vertexToDimers.has(key)) vertexToDimers.set(key, []);
                    vertexToDimers.get(key).push(dimer);
                }
            }

            const heights = new Map();
            const firstVerts = getVertexKeys(currentDimers[0]);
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
                    const myIdx = verts.findIndex(([vn, vj]) => vn === cn && vj === cj);
                    if (myIdx >= 0) {
                        for (let i = 0; i < 4; i++) {
                            const vkey = `${verts[i][0]},${verts[i][1]}`;
                            if (!heights.has(vkey)) {
                                heights.set(vkey, currentH + (pattern[i] - pattern[myIdx]));
                                queue.push(vkey);
                            }
                        }
                    }
                }
            }

            const geometry = new THREE.BufferGeometry();
            const vertices = [], normals = [], vertexColors = [], indices = [];

            function addQuad(v1, v2, v3, v4, color) {
                const baseIndex = vertices.length / 3;
                vertices.push(v1.x, v1.y, v1.z, v2.x, v2.y, v2.z, v3.x, v3.y, v3.z, v4.x, v4.y, v4.z);
                const edge1 = { x: v2.x - v1.x, y: v2.y - v1.y, z: v2.z - v1.z };
                const edge2 = { x: v4.x - v1.x, y: v4.y - v1.y, z: v4.z - v1.z };
                const nx = edge1.y * edge2.z - edge1.z * edge2.y;
                const ny = edge1.z * edge2.x - edge1.x * edge2.z;
                const nz = edge1.x * edge2.y - edge1.y * edge2.x;
                const len = Math.sqrt(nx*nx + ny*ny + nz*nz) || 1;
                for (let i = 0; i < 4; i++) normals.push(nx/len, ny/len, nz/len);
                const clr = new THREE.Color(color);
                for (let i = 0; i < 4; i++) vertexColors.push(clr.r, clr.g, clr.b);
                indices.push(baseIndex, baseIndex+1, baseIndex+2, baseIndex, baseIndex+2, baseIndex+3);
            }

            for (const dimer of currentDimers) {
                const verts = getVertexKeys(dimer);
                const v3d = verts.map(([n, j]) => to3D(n, j, heights.get(`${n},${j}`) || 0));
                addQuad(v3d[0], v3d[1], v3d[2], v3d[3], colors[dimer.t]);
            }

            geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
            geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
            geometry.setAttribute('color', new THREE.Float32BufferAttribute(vertexColors, 3));
            geometry.setIndex(indices);

            currentMaterial = new THREE.MeshStandardMaterial({
                vertexColors: true, side: THREE.DoubleSide, flatShading: true,
                roughness: 0.5, metalness: 0.15
            });
            meshGroup.add(new THREE.Mesh(geometry, currentMaterial));

            const edgesGeometry = new THREE.EdgesGeometry(geometry, 10);
            meshGroup.add(new THREE.LineSegments(edgesGeometry, new THREE.LineBasicMaterial({ color: 0x000000, opacity: 0.5, transparent: true })));

            if (needsCenterCamera) {
                camera.position.set(-38.2, 9.9, 21.3);
                camera.zoom = 1.968;
                camera.updateProjectionMatrix();
                controls.target.set(-2.2, -8.1, 3.3);
                controls.update();
                needsCenterCamera = false;
            }
        }

        // Helper: clear meshGroup with proper material array disposal
        function clearMeshGroup() {
            if (!meshGroup) return;
            while (meshGroup.children.length > 0) {
                const child = meshGroup.children[0];
                if (child.geometry) child.geometry.dispose();
                if (child.material) {
                    if (Array.isArray(child.material)) child.material.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
                    else child.material.dispose();
                }
                meshGroup.remove(child);
            }
        }

        // ===== LEGO brick rendering =====
        function buildLegoGeometry() {
            if (!meshGroup) return;
            clearMeshGroup();
            clearFog();
            if (currentDimers.length === 0) return;

            // BFS height computation
            const vertexToDimers = new Map();
            for (const dimer of currentDimers) {
                for (const [n, j] of getVertexKeys(dimer)) {
                    const key = `${n},${j}`;
                    if (!vertexToDimers.has(key)) vertexToDimers.set(key, []);
                    vertexToDimers.get(key).push(dimer);
                }
            }
            const heights = new Map();
            const firstVerts = getVertexKeys(currentDimers[0]);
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
                    const myIdx = verts.findIndex(([vn, vj]) => vn === cn && vj === cj);
                    if (myIdx >= 0) {
                        for (let i = 0; i < 4; i++) {
                            const vkey = `${verts[i][0]},${verts[i][1]}`;
                            if (!heights.has(vkey)) {
                                heights.set(vkey, currentH + (pattern[i] - pattern[myIdx]));
                                queue.push(vkey);
                            }
                        }
                    }
                }
            }

            const geometry = new THREE.BufferGeometry();
            const vertices = [], normals = [], vertexColors = [], indices = [];
            const shrink = 0.97;

            function addQuad(v1, v2, v3, v4, color) {
                const baseIndex = vertices.length / 3;
                vertices.push(v1.x, v1.y, v1.z, v2.x, v2.y, v2.z, v3.x, v3.y, v3.z, v4.x, v4.y, v4.z);
                const edge1 = { x: v2.x - v1.x, y: v2.y - v1.y, z: v2.z - v1.z };
                const edge2 = { x: v4.x - v1.x, y: v4.y - v1.y, z: v4.z - v1.z };
                const nx = edge1.y * edge2.z - edge1.z * edge2.y;
                const ny = edge1.z * edge2.x - edge1.x * edge2.z;
                const nz = edge1.x * edge2.y - edge1.y * edge2.x;
                const len = Math.sqrt(nx*nx + ny*ny + nz*nz) || 1;
                for (let i = 0; i < 4; i++) normals.push(nx/len, ny/len, nz/len);
                const clr = new THREE.Color(color);
                for (let i = 0; i < 4; i++) vertexColors.push(clr.r, clr.g, clr.b);
                indices.push(baseIndex, baseIndex+1, baseIndex+2, baseIndex, baseIndex+2, baseIndex+3);
            }

            // Pre-compute tile positions
            const tileData = [];
            for (const dimer of currentDimers) {
                const verts = getVertexKeys(dimer);
                const h0 = heights.get(`${verts[0][0]},${verts[0][1]}`);
                if (h0 === undefined) { tileData.push(null); continue; }
                const pattern = getHeightPattern(dimer.t);
                const baseH = h0 - pattern[0];
                const v3d = verts.map(([n, j], i) => to3D(n, j, baseH + pattern[i]));
                tileData.push({ dimer, verts, v3d });
            }

            // Build edge adjacency for brick merging
            const edgeToTiles = new Map();
            const tileEdgeKeys = [];
            for (let di = 0; di < tileData.length; di++) {
                if (!tileData[di]) { tileEdgeKeys.push(null); continue; }
                const { verts } = tileData[di];
                const keys = [];
                for (let e = 0; e < 4; e++) {
                    const [n1, j1] = verts[e];
                    const [n2, j2] = verts[(e + 1) % 4];
                    const key = (n1 < n2 || (n1 === n2 && j1 < j2))
                        ? `${n1},${j1}-${n2},${j2}` : `${n2},${j2}-${n1},${j1}`;
                    keys.push(key);
                    if (!edgeToTiles.has(key)) edgeToTiles.set(key, []);
                    edgeToTiles.get(key).push(di);
                }
                tileEdgeKeys.push(keys);
            }

            // Brick merging: 50% chance to merge adjacent wall tiles along vertical edges
            const mergedEdges = new Set();
            for (const [key, tiles] of edgeToTiles) {
                if (tiles.length === 2) {
                    const d0 = tileData[tiles[0]], d1 = tileData[tiles[1]];
                    if (d0 && d1 && d0.dimer.t === d1.dimer.t && d0.dimer.t !== 2) {
                        const edgeIdx = tileEdgeKeys[tiles[0]].indexOf(key);
                        const pattern = getHeightPattern(d0.dimer.t);
                        const nextIdx = (edgeIdx + 1) % 4;
                        if (d0.verts[edgeIdx][1] - pattern[edgeIdx] !== d0.verts[nextIdx][1] - pattern[nextIdx]) {
                            if (Math.random() < 0.5) mergedEdges.add(key);
                        }
                    }
                }
            }
            // Propagate wall merges to Type 2 (top face) tiles above
            for (const key of [...mergedEdges]) {
                const tiles = edgeToTiles.get(key);
                if (!tiles || tiles.length !== 2) continue;
                const d0 = tileData[tiles[0]], d1 = tileData[tiles[1]];
                if (!d0 || !d1 || d0.dimer.t === 2) continue;
                const ek0 = tileEdgeKeys[tiles[0]], ek1 = tileEdgeKeys[tiles[1]];
                if (!ek0 || !ek1) continue;
                const tt0 = edgeToTiles.get(ek0[0]), tt1 = edgeToTiles.get(ek1[0]);
                if (!tt0 || !tt1) continue;
                let t2a = -1, t2b = -1;
                for (const ti of tt0) if (tileData[ti] && tileData[ti].dimer.t === 2) { t2a = ti; break; }
                for (const ti of tt1) if (tileData[ti] && tileData[ti].dimer.t === 2) { t2b = ti; break; }
                if (t2a >= 0 && t2b >= 0 && t2a !== t2b) {
                    const ka = tileEdgeKeys[t2a], kb = new Set(tileEdgeKeys[t2b]);
                    if (ka) for (const k of ka) { if (kb.has(k)) { mergedEdges.add(k); break; } }
                }
            }

            // Render with selective per-edge gaps (gaps only at non-merged edges)
            const gap = 1 - shrink;
            const linePositions = [];
            for (let di = 0; di < tileData.length; di++) {
                if (!tileData[di]) continue;
                const { dimer, v3d } = tileData[di];
                const edgeKeys = tileEdgeKeys[di];

                const shrunk = v3d.map((v, i) => {
                    const prev = (i + 3) % 4;
                    const next = (i + 1) % 4;
                    let dx = 0, dy = 0, dz = 0;
                    if (!mergedEdges.has(edgeKeys[i])) {
                        dx += gap * (v3d[prev].x - v.x) / 2;
                        dy += gap * (v3d[prev].y - v.y) / 2;
                        dz += gap * (v3d[prev].z - v.z) / 2;
                    }
                    if (!mergedEdges.has(edgeKeys[prev])) {
                        dx += gap * (v3d[next].x - v.x) / 2;
                        dy += gap * (v3d[next].y - v.y) / 2;
                        dz += gap * (v3d[next].z - v.z) / 2;
                    }
                    return { x: v.x + dx, y: v.y + dy, z: v.z + dz };
                });

                addQuad(shrunk[0], shrunk[1], shrunk[2], shrunk[3], IPAM[0]);

                for (let e = 0; e < 4; e++) {
                    if (!mergedEdges.has(edgeKeys[e])) {
                        linePositions.push(
                            shrunk[e].x, shrunk[e].y, shrunk[e].z,
                            shrunk[(e+1)%4].x, shrunk[(e+1)%4].y, shrunk[(e+1)%4].z
                        );
                    }
                }
            }

            geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
            geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
            geometry.setAttribute('color', new THREE.Float32BufferAttribute(vertexColors, 3));
            geometry.setIndex(indices);
            geometry.computeBoundingSphere();

            // Plastic material
            currentMaterial = new THREE.MeshStandardMaterial({
                vertexColors: true, side: THREE.DoubleSide, flatShading: true,
                roughness: 0.35, metalness: 0.0,
                polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
            });
            meshGroup.add(new THREE.Mesh(geometry, currentMaterial));

            // Brick edge lines (only at non-merged boundaries)
            const lineGeom = new THREE.BufferGeometry();
            lineGeom.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
            const edgesMaterial = new THREE.LineBasicMaterial({ color: 0x333333, linewidth: 2 });
            meshGroup.add(new THREE.LineSegments(lineGeom, edgesMaterial));

            // Studs on type 2 (top) faces: 4 cylindrical bumps per tile
            const type2Verts = [];
            let type2Normal = null;
            for (let di = 0; di < tileData.length; di++) {
                if (!tileData[di]) continue;
                const { dimer, v3d } = tileData[di];
                if (dimer.t === 2) {
                    type2Verts.push(v3d);
                    if (!type2Normal) {
                        const e1 = { x: v3d[1].x - v3d[0].x, y: v3d[1].y - v3d[0].y, z: v3d[1].z - v3d[0].z };
                        const e2 = { x: v3d[3].x - v3d[0].x, y: v3d[3].y - v3d[0].y, z: v3d[3].z - v3d[0].z };
                        const nx = e1.y * e2.z - e1.z * e2.y;
                        const ny = e1.z * e2.x - e1.x * e2.z;
                        const nz = e1.x * e2.y - e1.y * e2.x;
                        const len = Math.sqrt(nx*nx + ny*ny + nz*nz) || 1;
                        type2Normal = new THREE.Vector3(nx/len, ny/len, nz/len);
                    }
                }
            }

            if (type2Verts.length > 0 && type2Normal) {
                const segments = 16;
                const studR = 0.13, studH = 0.10;
                const studGeom = new THREE.CylinderGeometry(studR, studR, studH, segments);
                const yAxis = new THREE.Vector3(0, 1, 0);
                const studMat = new THREE.MeshStandardMaterial({
                    color: new THREE.Color(IPAM[0]),
                    roughness: 0.25, metalness: 0.0, flatShading: true, side: THREE.DoubleSide
                });

                const totalStuds = type2Verts.length * 4;
                const instancedMesh = new THREE.InstancedMesh(studGeom, studMat, totalStuds);
                const flipped = type2Normal.clone().negate();
                const quaternion = new THREE.Quaternion().setFromUnitVectors(yAxis, flipped);
                const dummy = new THREE.Matrix4();
                const nOffset = flipped.clone().multiplyScalar(0.08);

                // Precompute rotated circle for stud rim outlines
                const circleTop = [], circleBot = [];
                for (let i = 0; i <= segments; i++) {
                    const angle = (i / segments) * Math.PI * 2;
                    const cos = Math.cos(angle) * studR, sin = Math.sin(angle) * studR;
                    circleTop.push(new THREE.Vector3(cos, studH/2, sin).applyQuaternion(quaternion));
                    circleBot.push(new THREE.Vector3(cos, -studH/2, sin).applyQuaternion(quaternion));
                }

                const studLinePos = [];
                let idx = 0;
                for (const v3d of type2Verts) {
                    const a = { x: v3d[1].x - v3d[0].x, y: v3d[1].y - v3d[0].y, z: v3d[1].z - v3d[0].z };
                    const b = { x: v3d[3].x - v3d[0].x, y: v3d[3].y - v3d[0].y, z: v3d[3].z - v3d[0].z };
                    for (const [s, t] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
                        const cx = v3d[0].x + s * a.x + t * b.x + nOffset.x;
                        const cy = v3d[0].y + s * a.y + t * b.y + nOffset.y;
                        const cz = v3d[0].z + s * a.z + t * b.z + nOffset.z;
                        dummy.compose(new THREE.Vector3(cx, cy, cz), quaternion, new THREE.Vector3(1, 1, 1));
                        instancedMesh.setMatrixAt(idx++, dummy);
                        for (let i = 0; i < segments; i++) {
                            studLinePos.push(
                                cx + circleTop[i].x, cy + circleTop[i].y, cz + circleTop[i].z,
                                cx + circleTop[i+1].x, cy + circleTop[i+1].y, cz + circleTop[i+1].z,
                                cx + circleBot[i].x, cy + circleBot[i].y, cz + circleBot[i].z,
                                cx + circleBot[i+1].x, cy + circleBot[i+1].y, cz + circleBot[i+1].z
                            );
                        }
                    }
                }

                instancedMesh.instanceMatrix.needsUpdate = true;
                meshGroup.add(instancedMesh);

                if (studLinePos.length > 0) {
                    const studLineGeom = new THREE.BufferGeometry();
                    studLineGeom.setAttribute('position', new THREE.Float32BufferAttribute(studLinePos, 3));
                    meshGroup.add(new THREE.LineSegments(studLineGeom, edgesMaterial));
                }
            }

            if (needsCenterCamera) {
                camera.position.set(-38.2, 9.9, 21.3);
                camera.zoom = 1.968;
                camera.updateProjectionMatrix();
                controls.target.set(-2.2, -8.1, 3.3);
                controls.update();
                needsCenterCamera = false;
            }
            if (renderer) renderer.render(scene, camera);
        }

        let isRunning = false;
        let animationId = null;
        let autoRotate = false;
        const rotateSpeed = 0.012;
        let currentMaterial = null;
        let renderMode = 'standard';

        function regenerate() {
            currentDimers = sampler.hexagon(currentA, B, C);
            if (renderMode === 'lego') buildLegoGeometry();
            else buildGeometry();
            descEl.innerHTML = `surface in <span id="bridge-box-size">${currentA} × 12 × 9</span> box`;
            if (renderer) renderer.render(scene, camera);
        }

        function animate() {
            if (!isRunning || !renderer || !camera || !controls) return;

            if (autoRotate) {
                const axis = camera.up.clone().normalize();
                const offset = camera.position.clone().sub(controls.target);
                offset.applyAxisAngle(axis, rotateSpeed);
                camera.position.copy(controls.target).add(offset);
                camera.lookAt(controls.target);
            }

            controls.update();
            renderer.render(scene, camera);
            animationId = requestAnimationFrame(animate);
        }

        function start() {
            if (isRunning) return;
            isRunning = true;
            animate();
        }

        function pause() {
            isRunning = false;
            if (animationId) {
                cancelAnimationFrame(animationId);
                animationId = null;
            }
        }

        function startAutoRotate() {
            autoRotate = true;
            if (!isRunning) start();
        }

        function stopAutoRotate() {
            autoRotate = false;
        }

        // The view of the first builds: where the rotation comes to rest
        function resetView() {
            if (!camera || !controls) return;
            camera.position.set(-38.2, 9.9, 21.3);
            camera.zoom = 1.968;
            camera.updateProjectionMatrix();
            controls.target.set(-2.2, -8.1, 3.3);
            controls.update();
            if (renderer) renderer.render(scene, camera);
        }

        function setLayerCount(a) {
            currentA = Math.max(1, Math.min(9, a));
            regenerate();
        }

        const BOX_COUNTS = {
            4: '1,291,064,254,877,933,536',
            9: '1,340,992,301,315,806,672,824,460,528,012,500'
        };

        // Establishes the whole state of a build
        function setBuild(step) {
            const show = (id, on) => { const el = document.getElementById(id); if (el) el.style.opacity = on ? '1' : '0'; };
            stopAutoRotate();
            renderMode = 'standard';
            const a = step >= 2 ? 9 : 4;
            if (currentA !== a || currentDimers.length === 0) setLayerCount(a);
            else { buildGeometry(); if (renderer) renderer.render(scene, camera); }
            descEl.innerHTML = `surface in <span id="bridge-box-size">${a} × 12 × 9</span> box`;

            show('macmahon-text', step >= 1);
            show('macmahon-example', step >= 1);
            show('macmahon-z', step >= 3);
            const boxEl = document.getElementById('macmahon-box');
            if (boxEl) boxEl.textContent = `${a} × 12 × 9`;
            const numberEl = document.getElementById('macmahon-number');
            if (numberEl) numberEl.textContent = BOX_COUNTS[a];

            show('snowflake-title', step >= 4);
            const snowflakeDescEl = document.getElementById('snowflake-description');
            if (snowflakeDescEl) snowflakeDescEl.textContent = step === 5 ? 'A uniformly random tiling' : '';
            snowflake.show(step);
        }

        // Register with slide engine
        function waitForSlideEngine() {
            if (window.slideEngine) {
                window.slideEngine.registerSimulation('surfaces-count', {
                    start,
                    pause,
                    steps: 5,
                    onSlideEnter() {
                        initThreeJS();
                        lakeSurfaces.then(surface => surface.warm());
                        currentDimers = [];
                        needsCenterCamera = true;
                        resize();
                        snowflake.resize();
                        setBuild(0);
                        if (window.slideEngine.mode !== 'print') start();
                    },
                    onSlideLeave() {
                        stopAutoRotate();
                        pause();
                        disposeThreeJS();
                    },
                    // Builds, all with a fixed camera: 0 = 4x12x9 box, 1 = MacMahon and its count,
                    // 2 = widen to 9x12x9 and its count, 3 = Z,
                    // 4 = snowflake region, 5 = snowflake sample
                    onStep(step) { setBuild(step); },
                    onStepBack(step) { setBuild(step); }
                }, 0);
            } else {
                setTimeout(waitForSlideEngine, 50);
            }
        }
        waitForSlideEngine();
    })();
}

// ===== Snowflake Visualization (2D Canvas) =====
async function init2to3dSnowflakeSim(sampler) {
    'use strict';

    const canvas = document.getElementById('bridge-snowflake-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const region = await sampler.load('christmas-tree-big');
    let currentDimers = [];
    const NEW_YEAR = ColorSchemes.find(s => s.name === 'New Year').colors;  // red, green, snow white, gold
    const colors = [NEW_YEAR[0], NEW_YEAR[1], NEW_YEAR[2]];

    const slope = 1 / Math.sqrt(3);
    const deltaC = 2 / Math.sqrt(3);
    function getVertex(n, j) { return { x: n, y: slope * n + j * deltaC }; }

    function getLatticeVerts(dimer) {
        const { bn, bj, t } = dimer;
        if (t === 0) return [[bn, bj], [bn+1, bj], [bn+1, bj-1], [bn, bj-1]];
        if (t === 1) return [[bn, bj], [bn+1, bj-1], [bn+1, bj-2], [bn, bj-1]];
        return [[bn-1, bj], [bn, bj], [bn+1, bj-1], [bn, bj-1]];
    }
    function getLozengeVerts(dimer) {
        return getLatticeVerts(dimer).map(([n, j]) => getVertex(n, j));
    }

    // The outline of the region: the lozenge edges that lie in one lozenge only, the same for
    // every tiling
    const outline = (() => {
        const count = new Map();
        for (const d of region.dimers(region.minGrid)) {
            const v = getLatticeVerts(d);
            for (let e = 0; e < 4; e++) {
                const a = v[e], b = v[(e + 1) % 4];
                const key = a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? `${a}|${b}` : `${b}|${a}`;
                const entry = count.get(key);
                if (entry) entry.n++;
                else count.set(key, { n: 1, a, b });
            }
        }
        return [...count.values()].filter(e => e.n === 1).map(({ a, b }) => [getVertex(...a), getVertex(...b)]);
    })();

    function toCanvas(x, y, centerX, centerY, scale) {
        return [centerX + x * scale, centerY - y * scale];
    }

    function computeBounds() {
        if (currentDimers.length === 0) return { minX: -50, maxX: 50, minY: -50, maxY: 50 };
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const d of currentDimers) {
            const verts = getLozengeVerts(d);
            for (const v of verts) {
                if (v.x < minX) minX = v.x;
                if (v.x > maxX) maxX = v.x;
                if (v.y < minY) minY = v.y;
                if (v.y > maxY) maxY = v.y;
            }
        }
        return { minX, maxX, minY, maxY };
    }

    function resize() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (w === 0 || h === 0) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', () => { resize(); draw(); });

    function draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);

        if (currentDimers.length === 0) return;

        const bounds = computeBounds();
        const worldW = bounds.maxX - bounds.minX;
        const worldH = bounds.maxY - bounds.minY;
        const padding = 0.02;
        const scale = Math.min(w / (worldW * (1 + padding)), h / (worldH * (1 + padding)));
        const centerX = w / 2 - (bounds.minX + bounds.maxX) / 2 * scale;
        const centerY = h / 2 + (bounds.minY + bounds.maxY) / 2 * scale;

        for (const d of currentDimers) {
            const verts = getLozengeVerts(d);
            const canvasVerts = verts.map(v => toCanvas(v.x, v.y, centerX, centerY, scale));

            ctx.fillStyle = colors[d.t];
            ctx.beginPath();
            ctx.moveTo(canvasVerts[0][0], canvasVerts[0][1]);
            for (let i = 1; i < canvasVerts.length; i++) {
                ctx.lineTo(canvasVerts[i][0], canvasVerts[i][1]);
            }
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = colors[d.t];
            ctx.lineWidth = 0.5;
            ctx.stroke();
        }

        ctx.beginPath();
        for (const [a, b] of outline) {
            ctx.moveTo(...toCanvas(a.x, a.y, centerX, centerY, scale));
            ctx.lineTo(...toCanvas(b.x, b.y, centerX, centerY, scale));
        }
        ctx.strokeStyle = '#222222';
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    // A tree sample takes a few seconds, so every earlier build starts the next one in a worker. Build 5
    // shows it when it is there, and until then the region with "Sampling..." under it.
    // Print has no worker and draws on the spot.
    const descEl = document.getElementById('snowflake-description');
    let nextGrid = null, pending = null, shownStep = 0;
    function prefetch() {
        if (nextGrid || pending || !sampler.canRunWorker) return pending;
        pending = region.drawInWorker()
            .then(grid => { nextGrid = grid; })
            .catch(() => {})
            .finally(() => { pending = null; });
        return pending;
    }

    function showSample() {
        currentDimers = region.dimers(nextGrid);
        nextGrid = null;
        if (descEl) descEl.textContent = 'A uniformly random tiling';
        draw();
    }

    function show(step) {
        shownStep = step;
        if (step < 4) { currentDimers = []; prefetch(); }
        else if (step === 4) { currentDimers = region.dimers(region.minGrid); prefetch(); }
        else if (nextGrid) return showSample();
        else if (!sampler.canRunWorker) currentDimers = region.dimers(region.draw());
        else {
            currentDimers = region.dimers(region.minGrid);
            if (descEl) descEl.textContent = 'Sampling\u2026';
            prefetch().then(() => { if (shownStep === 5 && nextGrid) showSample(); });
        }
        draw();
    }
    return { resize, show };
}

init2to3dHexagonSim();
