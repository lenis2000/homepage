// APPROVED: Do not modify without explicit user request
/**
 * Lozenges Intro: rotating unit cube (left) + static 9×12×9 hexagon (right)
 */

function initLozIntroSim() {
    (async function() {
        'use strict';

        const cubeCanvas = document.getElementById('li-cube-canvas');
        const hexCanvas = document.getElementById('li-hex-canvas');
        if (!cubeCanvas || !hexCanvas) return;

        const sampler = await lakeLozenges;

        // IPAM colors
        const IPAM = ColorSchemes.find(s => s.name === 'IPAM').colors;  // green, blue, black, light gray
        const LOZENGE_COLORS = [IPAM[1], IPAM[2], IPAM[0]];

        function getVertexKeys(d) {
            const { bn, bj, t } = d;
            if (t === 0) return [[bn,bj],[bn+1,bj],[bn+1,bj-1],[bn,bj-1]];
            if (t === 1) return [[bn,bj],[bn+1,bj-1],[bn+1,bj-2],[bn,bj-1]];
            return [[bn-1,bj],[bn,bj],[bn+1,bj-1],[bn,bj-1]];
        }
        function getHeightPattern(t) {
            if (t === 0) return [0,0,0,0];
            if (t === 1) return [1,0,0,1];
            return [1,1,0,0];
        }
        function to3D(n, j, h) { return { x: h, y: -n - h, z: j - h }; }

        function computeHeights(dimers) {
            const vtod = new Map();
            for (const d of dimers) {
                for (const [n,j] of getVertexKeys(d)) {
                    const k = `${n},${j}`;
                    if (!vtod.has(k)) vtod.set(k, []);
                    vtod.get(k).push(d);
                }
            }
            const heights = new Map();
            const fv = getVertexKeys(dimers[0]);
            heights.set(`${fv[0][0]},${fv[0][1]}`, 0);
            const queue = [`${fv[0][0]},${fv[0][1]}`];
            const visited = new Set();
            while (queue.length > 0) {
                const ck = queue.shift();
                if (visited.has(ck)) continue;
                visited.add(ck);
                const ch = heights.get(ck);
                const [cn, cj] = ck.split(',').map(Number);
                for (const d of (vtod.get(ck) || [])) {
                    const verts = getVertexKeys(d);
                    const pat = getHeightPattern(d.t);
                    const myIdx = verts.findIndex(([vn,vj]) => vn===cn && vj===cj);
                    if (myIdx >= 0) {
                        for (let i = 0; i < 4; i++) {
                            const vk = `${verts[i][0]},${verts[i][1]}`;
                            if (!heights.has(vk)) {
                                heights.set(vk, ch + (pat[i] - pat[myIdx]));
                                queue.push(vk);
                            }
                        }
                    }
                }
            }
            return heights;
        }

        // ===== Three.js setup for a canvas =====
        function createScene(canvas, frustumSize) {
            const scene = new THREE.Scene();
            scene.background = new THREE.Color(0xffffff);
            const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: window.slideEngine.mode === 'print' });
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            const aspect = canvas.clientWidth / canvas.clientHeight || 1;
            const camera = new THREE.OrthographicCamera(
                -frustumSize*aspect/2, frustumSize*aspect/2,
                frustumSize/2, -frustumSize/2, 0.1, 1000
            );
            camera.up.set(0, 0, 1);
            const controls = new THREE.OrbitControls(camera, renderer.domElement);
            controls.enableDamping = true;
            controls.dampingFactor = 0.1;
            controls.rotateSpeed = 0.8;

            scene.add(new THREE.AmbientLight(0xffffff, 0.4));
            const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.3);
            hemi.position.set(0, 20, 0);
            scene.add(hemi);
            const dir = new THREE.DirectionalLight(0xffffff, 0.6);
            dir.position.set(10, 10, 15);
            scene.add(dir);
            const fill = new THREE.DirectionalLight(0xffffff, 0.25);
            fill.position.set(-10, -5, -10);
            scene.add(fill);

            const meshGroup = new THREE.Group();
            scene.add(meshGroup);

            function resize() {
                const w = canvas.clientWidth, h = canvas.clientHeight;
                if (w === 0 || h === 0) return;
                renderer.setSize(w, h, false);
                const a = w / h;
                camera.left = -frustumSize*a/2; camera.right = frustumSize*a/2;
                camera.top = frustumSize/2; camera.bottom = -frustumSize/2;
                camera.updateProjectionMatrix();
            }
            resize();

            return { scene, renderer, camera, controls, meshGroup, resize };
        }

        function disposeScene(s) {
            if (!s || !s.renderer) return;
            if (s.meshGroup) {
                s.meshGroup.traverse(c => {
                    if (c.geometry) c.geometry.dispose();
                    if (c.material) {
                        if (Array.isArray(c.material)) c.material.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
                        else c.material.dispose();
                    }
                });
                s.meshGroup.clear();
            }
            if (s.controls) s.controls.dispose();
            s.renderer.dispose();
            s.renderer = null; s.scene = null; s.camera = null; s.controls = null; s.meshGroup = null;
        }

        function buildMesh(dimers, heights, meshGroup, flat) {
            const geometry = new THREE.BufferGeometry();
            const vertices = [], normals = [], vertexColors = [], indices = [];
            function addQuad(v1, v2, v3, v4, color) {
                const bi = vertices.length / 3;
                vertices.push(v1.x,v1.y,v1.z, v2.x,v2.y,v2.z, v3.x,v3.y,v3.z, v4.x,v4.y,v4.z);
                const e1 = {x:v2.x-v1.x, y:v2.y-v1.y, z:v2.z-v1.z};
                const e2 = {x:v4.x-v1.x, y:v4.y-v1.y, z:v4.z-v1.z};
                const nx = e1.y*e2.z - e1.z*e2.y, ny = e1.z*e2.x - e1.x*e2.z, nz = e1.x*e2.y - e1.y*e2.x;
                const len = Math.sqrt(nx*nx+ny*ny+nz*nz)||1;
                for (let i=0;i<4;i++) normals.push(nx/len,ny/len,nz/len);
                const clr = new THREE.Color(color);
                for (let i=0;i<4;i++) vertexColors.push(clr.r,clr.g,clr.b);
                indices.push(bi,bi+1,bi+2, bi,bi+2,bi+3);
            }
            for (const d of dimers) {
                const verts = getVertexKeys(d);
                const v3d = verts.map(([n,j]) => to3D(n, j, heights.get(`${n},${j}`) || 0));
                addQuad(v3d[0], v3d[1], v3d[2], v3d[3], LOZENGE_COLORS[d.t]);
            }
            geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
            geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
            geometry.setAttribute('color', new THREE.Float32BufferAttribute(vertexColors, 3));
            geometry.setIndex(indices);
            const mat = flat
                ? new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
                : new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true, roughness: 0.5, metalness: 0.15 });
            meshGroup.add(new THREE.Mesh(geometry, mat));
            const edgeAngle = flat ? 1 : 10;
            const edges = new THREE.EdgesGeometry(geometry, edgeAngle);
            const edgeMat = flat
                ? new THREE.LineBasicMaterial({ color: 0x000000 })
                : new THREE.LineBasicMaterial({ color: 0x000000, opacity: 0.5, transparent: true });
            meshGroup.add(new THREE.LineSegments(edges, edgeMat));
        }

        // The same tiling as plastic bricks (from the counting slide's LEGO mode): IPAM green tiles with
        // gaps, neighbouring wall tiles merged into bricks at random, four studs on each top face
        function buildLegoGroup(dimers, heights) {
            const group = new THREE.Group();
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
            for (const dimer of dimers) {
                const verts = getVertexKeys(dimer);
                if (!heights.has(`${verts[0][0]},${verts[0][1]}`)) { tileData.push(null); continue; }
                const v3d = verts.map(([n, j]) => to3D(n, j, heights.get(`${n},${j}`) || 0));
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
            const legoMaterial = new THREE.MeshStandardMaterial({
                vertexColors: true, side: THREE.DoubleSide, flatShading: true,
                roughness: 0.35, metalness: 0.0,
                polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
            });
            group.add(new THREE.Mesh(geometry, legoMaterial));

            // Brick edge lines (only at non-merged boundaries)
            const lineGeom = new THREE.BufferGeometry();
            lineGeom.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
            const edgesMaterial = new THREE.LineBasicMaterial({ color: 0x333333, linewidth: 2 });
            group.add(new THREE.LineSegments(lineGeom, edgesMaterial));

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
                group.add(instancedMesh);

                if (studLinePos.length > 0) {
                    const studLineGeom = new THREE.BufferGeometry();
                    studLineGeom.setAttribute('position', new THREE.Float32BufferAttribute(studLinePos, 3));
                    group.add(new THREE.LineSegments(studLineGeom, edgesMaterial));
                }
            }

            return group;
        }

        // 16x16 pixel textures for the block faces (from the visual talk's Minecraft mode)
        function minecraftTexture(type) {
            const S = 16;
            const texCanvas = document.createElement('canvas');
            texCanvas.width = S; texCanvas.height = S;
            const tctx = texCanvas.getContext('2d');
            const noise = () => {
                const g = [];
                for (let i = 0; i < 25; i++) g.push(Math.random());
                return (x, y) => {
                    const gx = x / S * 4, gy = y / S * 4;
                    const ix = Math.floor(gx), iy = Math.floor(gy);
                    const fx = gx - ix, fy = gy - iy;
                    const v = (r, c) => g[r * 5 + c];
                    return v(iy,ix)*(1-fx)*(1-fy) + v(iy,ix+1)*fx*(1-fy) +
                           v(iy+1,ix)*(1-fx)*fy + v(iy+1,ix+1)*fx*fy;
                };
            };
            const fill = (palette, n) => {
                for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
                    const t = n(x, y) * 0.4 + Math.random() * 0.6;
                    tctx.fillStyle = palette[Math.min(palette.length - 1, (t * palette.length) | 0)];
                    tctx.fillRect(x, y, 1, 1);
                }
            };
            const STONE = ['#555555','#666666','#6E6E6E','#7A7A7A','#848484','#8B8B8B','#8B8B8B','#959595','#9A9A9A','#A0A0A0'];
            const ore = (colors, extra) => {
                fill(STONE, noise());
                const ox = 3 + ((Math.random()*10)|0), oy = 3 + ((Math.random()*10)|0);
                const spots = [[0,0],[1,0],[0,1]];
                if (Math.random() < 0.7) spots.push([1,1]);
                if (Math.random() < 0.5) spots.push([-1,0]);
                if (Math.random() < 0.4) spots.push([0,-1]);
                if (Math.random() < 0.3) spots.push(...extra);
                for (const [dx, dy] of spots) {
                    tctx.fillStyle = colors[(Math.random()*colors.length)|0];
                    tctx.fillRect(ox + dx, oy + dy, 1, 1);
                }
            };
            if (type === 'stone') {
                fill(STONE, noise());
                for (let i = 0; i < 10; i++) { tctx.fillStyle = '#4A4A4A'; tctx.fillRect((Math.random()*S)|0, (Math.random()*S)|0, 1, 1); }
            } else if (type === 'dirt') {
                fill(['#5A4020','#654A2A','#6B4E30','#7A5C3A','#836442','#8B6B4A','#96785A','#9C7C5A','#A8896A'], noise());
                for (let i = 0; i < 8; i++) { tctx.fillStyle = '#4E3618'; tctx.fillRect((Math.random()*S)|0, (Math.random()*S)|0, 1, 1); }
            } else if (type === 'grass') {
                fill(['#2E5510','#3A6818','#3D6B1E','#4A7A28','#52842E','#5B8C32','#68A038','#6EA03E','#7AB848','#88CC50'], noise());
                for (let i = 0; i < 8; i++) {
                    tctx.fillStyle = Math.random() < 0.5 ? '#8AD048' : '#305A12';
                    tctx.fillRect((Math.random()*S)|0, (Math.random()*S)|0, 1, 1);
                }
            } else if (type === 'magma') {
                fill(['#120808','#1A0E0E','#221414','#2A1A1A','#2A1A1A','#332020','#3A2222','#442828'], noise());
                for (let i = 0; i < 5; i++) {
                    let mx = (Math.random()*S)|0, my = (Math.random()*S)|0;
                    for (let k = 0; k < 3 + ((Math.random()*4)|0); k++) {
                        const mc = ['#CC4400','#FF6600','#FF9900','#FFCC00','#FFE040'];
                        tctx.fillStyle = mc[(Math.random()*mc.length)|0];
                        tctx.fillRect(mx, my, 1, 1);
                        mx += [-1,0,1][(Math.random()*3)|0];
                        my += [-1,0,1][(Math.random()*3)|0];
                    }
                }
            } else if (type === 'diamond') {
                ore(['#3DCEBE','#50DED0','#6EEEDE','#88FFF0'], [[2,0]]);
            } else {
                ore(['#1B8C1B','#2DA82D','#40C040','#55DD55'], [[2,0],[0,2]]);
            }
            const tex = new THREE.CanvasTexture(texCanvas);
            tex.magFilter = THREE.NearestFilter;
            tex.minFilter = THREE.NearestFilter;
            return tex;
        }

        // The same tiling as blocks: the faces of one cube share a material chosen by a hash of
        // its position, and a block with a dirt top grows grass on it
        function buildMinecraftGroup(dimers, heights) {
            const group = new THREE.Group();
            const v3dOf = dimers.map(d => {
                const vk = getVertexKeys(d);
                if (!heights.has(`${vk[0][0]},${vk[0][1]}`)) return null;
                return vk.map(([n, j]) => to3D(n, j, heights.get(`${n},${j}`) || 0));
            });

            const TYPES = ['stone', 'dirt', 'grass', 'magma', 'diamond', 'emerald'];
            const hashInts = (a, b, c) => {
                let h = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791);
                h = ((h >> 16) ^ h) * 0x45d9f3b;
                h = ((h >> 16) ^ h) * 0x45d9f3b;
                return (h ^ (h >> 16)) & 0x7fffffff;
            };
            const typeFromHash = h => {
                const r = (h % 1000) / 1000;
                if (r < 0.01) return 5;
                if (r < 0.05) return 4;
                if (r < 0.10) return 3;
                if (r < 0.55) return 1;
                return 0;
            };

            // Faces of different orientations sharing a 3D edge belong to one block
            const parent = new Int32Array(dimers.length);
            for (let i = 0; i < dimers.length; i++) parent[i] = i;
            const find = x => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
            const edgeToTiles = new Map();
            v3dOf.forEach((v, di) => {
                if (!v) return;
                for (let e = 0; e < 4; e++) {
                    const a = v[e], b = v[(e + 1) % 4];
                    const k1 = `${a.x},${a.y},${a.z}`, k2 = `${b.x},${b.y},${b.z}`;
                    const key = k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`;
                    if (!edgeToTiles.has(key)) edgeToTiles.set(key, []);
                    edgeToTiles.get(key).push(di);
                }
            });
            for (const tiles of edgeToTiles.values()) {
                if (tiles.length === 2 && dimers[tiles[0]].t !== dimers[tiles[1]].t) {
                    const a = find(tiles[0]), b = find(tiles[1]);
                    if (a !== b) parent[a] = b;
                }
            }

            const geometry = new THREE.BufferGeometry();
            const verts = [], norms = [], uvs = [], lines = [];
            const groupIdx = TYPES.map(() => []);
            const gap = 0.03;
            v3dOf.forEach((v, di) => {
                if (!v) return;
                const rv = v3dOf[find(di)];
                const cx = Math.round((rv[0].x + rv[1].x + rv[2].x + rv[3].x) * 4);
                const cy = Math.round((rv[0].y + rv[1].y + rv[2].y + rv[3].y) * 4);
                const cz = Math.round((rv[0].z + rv[1].z + rv[2].z + rv[3].z) * 4);
                let type = typeFromHash(hashInts(cx, cy, cz));
                if (type === 1 && dimers[di].t === 2) type = 2;

                const mx = (v[0].x + v[1].x + v[2].x + v[3].x) / 4;
                const my = (v[0].y + v[1].y + v[2].y + v[3].y) / 4;
                const mz = (v[0].z + v[1].z + v[2].z + v[3].z) / 4;
                const q = v.map(p => ({ x: p.x + (mx - p.x) * gap, y: p.y + (my - p.y) * gap, z: p.z + (mz - p.z) * gap }));
                const base = verts.length / 3;
                for (const p of q) verts.push(p.x, p.y, p.z);
                const e1 = { x: q[1].x - q[0].x, y: q[1].y - q[0].y, z: q[1].z - q[0].z };
                const e2 = { x: q[3].x - q[0].x, y: q[3].y - q[0].y, z: q[3].z - q[0].z };
                const nx = e1.y * e2.z - e1.z * e2.y, ny = e1.z * e2.x - e1.x * e2.z, nz = e1.x * e2.y - e1.y * e2.x;
                const len = Math.sqrt(nx*nx + ny*ny + nz*nz) || 1;
                for (let i = 0; i < 4; i++) norms.push(nx/len, ny/len, nz/len);
                uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
                groupIdx[type].push(base, base + 1, base + 2, base, base + 2, base + 3);
                for (let e = 0; e < 4; e++) {
                    const a = q[e], b = q[(e + 1) % 4];
                    lines.push(a.x, a.y, a.z, b.x, b.y, b.z);
                }
            });

            geometry.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
            geometry.setAttribute('normal', new THREE.Float32BufferAttribute(norms, 3));
            geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
            const index = [], materials = [];
            TYPES.forEach((type, g) => {
                if (groupIdx[g].length === 0) return;
                geometry.addGroup(index.length, groupIdx[g].length, materials.length);
                index.push(...groupIdx[g]);
                materials.push(new THREE.MeshLambertMaterial({
                    map: minecraftTexture(type), side: THREE.DoubleSide,
                    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1
                }));
            });
            geometry.setIndex(index);
            group.add(new THREE.Mesh(geometry, materials));
            const lineGeom = new THREE.BufferGeometry();
            lineGeom.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
            group.add(new THREE.LineSegments(lineGeom, new THREE.LineBasicMaterial({ color: 0x1a1a1a })));
            return group;
        }

        // Stack heights written on the horizontal faces (those of constant z), counted from the floor
        function buildHeightLabels(dimers, heights) {
            const group = new THREE.Group();
            const tops = [];
            let floor = Infinity;
            for (const d of dimers) {
                const v = getVertexKeys(d).map(([n, j]) => to3D(n, j, heights.get(`${n},${j}`) || 0));
                for (const p of v) floor = Math.min(floor, p.z);
                if (v.every(p => Math.abs(p.z - v[0].z) < 1e-9)) tops.push(v);
            }
            const materials = new Map();
            for (const v of tops) {
                const value = Math.round(v[0].z - floor);
                if (!materials.has(value)) {
                    const c = document.createElement('canvas');
                    c.width = c.height = 128;
                    const g = c.getContext('2d');
                    g.font = `bold ${value > 9 ? 70 : 92}px "franklingothic-demi", Arial, sans-serif`;
                    g.textAlign = 'center';
                    g.textBaseline = 'middle';
                    g.fillStyle = '#000000';
                    g.fillText(String(value), 64, 70);
                    materials.set(value, new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
                }
                const sprite = new THREE.Sprite(materials.get(value));
                sprite.position.set((v[0].x + v[1].x + v[2].x + v[3].x) / 4, (v[0].y + v[1].y + v[2].y + v[3].y) / 4, v[0].z + 0.05);
                sprite.scale.set(1, 1, 1);
                group.add(sprite);
            }
            group.userData.materials = [...materials.values()];
            return group;
        }

        // The dimer of each lozenge: a bar joining the centres of its two triangles, with a dot at
        // each centre. A lozenge splits into triangles along its short diagonal, which is the
        // diagonal of the square face that points along the view direction of initHex.
        function buildDimerOverlay(dimers, heights) {
            const view = new THREE.Vector3(-1, 1, 1).normalize();
            const halfWidth = 0.055, dotRadius = 0.12, dotSides = 14;
            const positions = [], indices = [];
            const push = p => { positions.push(p.x, p.y, p.z); return positions.length / 3 - 1; };
            for (const d of dimers) {
                const v = getVertexKeys(d).map(([n, j]) => {
                    const p = to3D(n, j, heights.get(`${n},${j}`) || 0);
                    return new THREE.Vector3(p.x, p.y, p.z);
                });
                const d02 = v[2].clone().sub(v[0]), d13 = v[3].clone().sub(v[1]);
                const split02 = Math.abs(d02.dot(view)) > Math.abs(d13.dot(view));
                const centre = (p, q, r) => p.clone().add(q).add(r).divideScalar(3);
                const a = split02 ? centre(v[0], v[1], v[2]) : centre(v[1], v[2], v[3]);
                const b = split02 ? centre(v[0], v[2], v[3]) : centre(v[1], v[3], v[0]);
                const normal = v[1].clone().sub(v[0]).cross(v[3].clone().sub(v[0])).normalize();
                if (normal.dot(view) < 0) normal.negate();
                a.add(normal.clone().multiplyScalar(0.03));
                b.add(normal.clone().multiplyScalar(0.03));
                const along = b.clone().sub(a).normalize();
                const across = normal.clone().cross(along);

                const w = across.clone().multiplyScalar(halfWidth);
                const i0 = push(a.clone().add(w)), i1 = push(a.clone().sub(w));
                const i2 = push(b.clone().sub(w)), i3 = push(b.clone().add(w));
                indices.push(i0, i1, i2, i0, i2, i3);
                for (const c of [a, b]) {
                    const ic = push(c);
                    const rim = [];
                    for (let k = 0; k < dotSides; k++) {
                        const t = 2 * Math.PI * k / dotSides;
                        rim.push(push(c.clone()
                            .add(along.clone().multiplyScalar(dotRadius * Math.cos(t)))
                            .add(across.clone().multiplyScalar(dotRadius * Math.sin(t)))));
                    }
                    for (let k = 0; k < dotSides; k++) indices.push(ic, rim[k], rim[(k + 1) % dotSides]);
                }
            }
            const geometry = new THREE.BufferGeometry();
            geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            geometry.setIndex(indices);
            const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
            mesh.renderOrder = 2;
            return mesh;
        }

        // ===== State =====
        let flatGroup = null;
        let legoGroup = null;
        let minecraftGroup = null;
        let heightLabels = null;
        let dimerOverlay = null;
        let buildStep = 0;

        // Build 0: the tiled hexagon. Build 1: the same tiling as plastic bricks. Build 2: as blocks.
        // Build 3: the heights on the horizontal faces. Build 4: a turn to the view from above and back.
        // Build 5: the dimers in their place.
        function setBuildStep(step) {
            buildStep = step;
            if (flatGroup) flatGroup.visible = step !== 1 && step !== 2;
            if (legoGroup) legoGroup.visible = step === 1;
            if (minecraftGroup) minecraftGroup.visible = step === 2;
            if (heightLabels) heightLabels.visible = step === 3 || step === 4;
            if (dimerOverlay) dimerOverlay.visible = step >= 5;
            hexTopStart = step === 4 ? performance.now() : null;
            resetHexView();
            if (hexScene) hexScene.renderer.render(hexScene.scene, hexScene.camera);
            const heightCard = document.getElementById('li-height-card');
            if (heightCard) heightCard.style.opacity = step >= 3 ? '1' : '0';
            const dimerCard = document.getElementById('li-dimer-card');
            if (dimerCard) dimerCard.style.opacity = step >= 5 ? '1' : '0';
        }

        let cubeScene = null, hexScene = null;
        let cubeRotateId = null, cubeRenderId = null, hexRenderId = null;
        let sampled = false;

        function initCube() {
            if (cubeScene) return;
            cubeScene = createScene(cubeCanvas, 1.9);

            // 1×1×1 hexagon = 3 lozenges (one of each type)
            const cubeDimers = sampler.hexagon(1, 1, 1);
            const cubeHeights = computeHeights(cubeDimers);
            buildMesh(cubeDimers, cubeHeights, cubeScene.meshGroup);

            // Camera: the view of the hexagon, aimed at the centre of the cube, which the rotation keeps fixed
            const cubeCentre = new THREE.Box3().setFromObject(cubeScene.meshGroup).getCenter(new THREE.Vector3());
            cubeScene.controls.target.copy(cubeCentre);
            cubeScene.camera.position.copy(cubeCentre).add(new THREE.Vector3(-1, 1, 1).multiplyScalar(5));
            cubeScene.camera.zoom = 1;
            cubeScene.camera.updateProjectionMatrix();
            cubeScene.controls.update();

            // Start render loop (needed for damping + auto-rotate)
            function renderLoop() {
                if (!cubeScene || !cubeScene.renderer) return;
                cubeScene.controls.update();
                cubeScene.renderer.render(cubeScene.scene, cubeScene.camera);
                if (window.slideEngine.mode !== 'print') cubeRenderId = requestAnimationFrame(renderLoop);
            }
            renderLoop();
        }

        function startCubeRotate() {
            if (cubeRotateId || !cubeScene) return;
            cubeScene.controls.autoRotate = true;
            cubeScene.controls.autoRotateSpeed = 4.0;
        }

        function stopCubeRotate() {
            if (!cubeScene) return;
            cubeScene.controls.autoRotate = false;
        }

        const HEX_VIEW_OFFSET = new THREE.Vector3(-32.0 + 3.1, 21.5 + 7.3, 30.5 - 1.6);

        // In the build after the heights the camera turns to look straight down, where the numbered
        // top faces form the plane partition, and turns straight back. The elevation stops short of 90
        // degrees: straight down, camera.up = z leaves the in-plane orientation undetermined.
        let hexTopStart = null;
        const TOP_AZIMUTH = 152.7 * Math.PI / 180, TOP_ELEVATION = 89.5 * Math.PI / 180;
        const TOP_TURN = 2.0;
        function topHexView() {
            if (hexTopStart === null || !hexScene || !hexScene.controls || !flatGroup) return;
            const t = (performance.now() - hexTopStart) / 1000;
            const total = 2 * TOP_TURN;
            if (t >= total) {
                hexTopStart = null;
                resetHexView();
                return;
            }
            const s = Math.min(t, total - t) / TOP_TURN;
            const e = s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2;
            const o = HEX_VIEW_OFFSET;
            const az0 = Math.atan2(o.y, o.x), el0 = Math.atan2(o.z, Math.hypot(o.x, o.y));
            const az = az0 + (TOP_AZIMUTH - az0) * e, el = el0 + (TOP_ELEVATION - el0) * e;
            const len = o.length();
            const target = HEX_VIEW_TARGET.clone().lerp(new THREE.Box3().setFromObject(flatGroup).getCenter(new THREE.Vector3()), e);
            hexScene.controls.target.copy(target);
            hexScene.camera.position.set(
                target.x + len * Math.cos(el) * Math.cos(az),
                target.y + len * Math.cos(el) * Math.sin(az),
                target.z + len * Math.sin(el));
            hexScene.camera.lookAt(target);
        }

        // Camera along (-1,1,1), the "height" direction in to3D coords
        const HEX_VIEW_TARGET = new THREE.Vector3(-3.1, -7.3, 1.6);
        function resetHexView() {
            if (!hexScene || !hexScene.controls) return;
            hexScene.camera.position.set(-32.0, 21.5, 30.5);
            hexScene.camera.zoom = 1.5;
            hexScene.camera.updateProjectionMatrix();
            hexScene.controls.target.set(-3.1, -7.3, 1.6);
            hexScene.controls.update();
        }

        function initHex() {
            if (hexScene) return;
            hexScene = createScene(hexCanvas, 30);

            if (!sampled) {
                const hexDimers = sampler.hexagon(9, 12, 9);
                const hexHeights = computeHeights(hexDimers);
                flatGroup = new THREE.Group();
                buildMesh(hexDimers, hexHeights, flatGroup, true);
                hexScene.meshGroup.add(flatGroup);
                legoGroup = buildLegoGroup(hexDimers, hexHeights);
                hexScene.meshGroup.add(legoGroup);
                minecraftGroup = buildMinecraftGroup(hexDimers, hexHeights);
                hexScene.meshGroup.add(minecraftGroup);
                heightLabels = buildHeightLabels(hexDimers, hexHeights);
                hexScene.scene.add(heightLabels);
                dimerOverlay = buildDimerOverlay(hexDimers, hexHeights);
                hexScene.scene.add(dimerOverlay);
                setBuildStep(buildStep);
                sampled = true;
            }

            resetHexView();

            // Render loop for interactivity (damping)
            function renderLoop() {
                if (!hexScene || !hexScene.renderer) return;
                topHexView();
                hexScene.controls.update();
                hexScene.renderer.render(hexScene.scene, hexScene.camera);
                if (window.slideEngine.mode !== 'print') hexRenderId = requestAnimationFrame(renderLoop);
            }
            renderLoop();
        }

        function dispose() {
            stopCubeRotate();
            if (cubeRenderId) { cancelAnimationFrame(cubeRenderId); cubeRenderId = null; }
            if (hexRenderId) { cancelAnimationFrame(hexRenderId); hexRenderId = null; }
            if (heightLabels) {
                heightLabels.userData.materials.forEach(m => { m.map.dispose(); m.dispose(); });
                heightLabels = null;
            }
            if (dimerOverlay) {
                dimerOverlay.geometry.dispose();
                dimerOverlay.material.dispose();
                dimerOverlay = null;
            }
            flatGroup = null;
            legoGroup = null;
            minecraftGroup = null;
            disposeScene(cubeScene); cubeScene = null;
            disposeScene(hexScene); hexScene = null;
            sampled = false;
        }

        // ===== Register with slide engine =====
        function waitForSlideEngine() {
            if (window.slideEngine) {
                window.slideEngine.registerSimulation('surfaces-lozenges', {
                    start() { startCubeRotate(); },
                    pause() { stopCubeRotate(); },
                    steps: 5,
                    onStep(step) { setBuildStep(step); },
                    onStepBack(step) { setBuildStep(step); },
                    reset() { setBuildStep(0); },
                    onSlideEnter() {
                        lakeSurfaces.then(surface => surface.warm());
                        setBuildStep(0);
                        const tryInit = () => {
                            if (typeof THREE !== 'undefined' && typeof THREE.OrbitControls !== 'undefined') {
                                initCube();
                                initHex();
                                startCubeRotate();
                            } else {
                                setTimeout(tryInit, 50);
                            }
                        };
                        tryInit();
                    },
                    onSlideLeave() { dispose(); }
                }, 0);
            } else {
                setTimeout(waitForSlideEngine, 50);
            }
        }
        waitForSlideEngine();
    })();
}

initLozIntroSim();
