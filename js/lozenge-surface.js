// Surface for /lozenge-draw/. Each row gives the four lattice corners of a
// tile, as offsets from its black triangle, and their relative heights.
const lozengeCorners = [
    [[0, 0, 0], [1,  0, 0], [1, -1, 0], [0, -1, 0]],
    [[0, 0, 1], [1, -1, 0], [1, -2, 0], [0, -1, 1]],
    [[-1, 0, 1], [0, 0, 1], [1, -1, 0], [0, -1, 0]]
];

function buildLozengeSurface(dimers, colors, {bound = false, brightness = 1} = {}) {
    const count = dimers.length;
    const corners = new Int32Array(4 * count);
    const next = new Int32Array(4 * count);
    const head = new Int32Array(4 * count).fill(-1);
    let minN = Infinity, maxN = -Infinity, minJ = Infinity, maxJ = -Infinity;
    for (const {bn, bj} of dimers) {
        minN = Math.min(minN, bn - 1);
        maxN = Math.max(maxN, bn + 1);
        minJ = Math.min(minJ, bj - 2);
        maxJ = Math.max(maxJ, bj);
    }

    // Avoid allocating a bounding rectangle for sparse drawings.
    const stride = maxJ - minJ + 1;
    const area = (maxN - minN + 1) * stride;
    const dense = area <= 8 * count + 32 ? new Int32Array(area).fill(-1) : null;
    const sparse = dense ? null : new Map();
    let vertexCount = 0;
    // Prepend in reverse so the BFS visits incident tiles in input order.
    // First arrival determines the cut when a hole has nonzero winding.
    for (let f = count - 1; f >= 0; --f) {
        const {bn, bj, t} = dimers[f];
        for (let k = 0; k < 4; ++k) {
            const [dn, dj] = lozengeCorners[t][k];
            const n = bn + dn, j = bj + dj;
            let v;
            if (dense) {
                const key = (n - minN) * stride + j - minJ;
                v = dense[key];
                if (v === -1) dense[key] = v = vertexCount++;
            } else {
                const key = n + ',' + j;
                v = sparse.get(key);
                if (v === undefined) sparse.set(key, v = vertexCount++);
            }
            const c = 4 * f + k;
            corners[c] = v;
            next[c] = head[v];
            head[v] = c;
        }
    }

    const unseen = 0x7fffffff;
    const height = new Int32Array(vertexCount).fill(unseen);
    const queue = new Int32Array(vertexCount);
    let end = 0;
    if (count) {
        height[corners[0]] = 0;
        queue[end++] = corners[0];
    }
    for (let i = 0; i < end; ++i) {
        const v = queue[i];
        for (let c = head[v]; c !== -1; c = next[c]) {
            const pattern = lozengeCorners[dimers[c >> 2].t];
            const base = height[v] - pattern[c & 3][2];
            for (let k = 0; k < 4; ++k) {
                const u = corners[(c & ~3) + k];
                if (height[u] !== unseen) continue;
                height[u] = base + pattern[k][2];
                queue[end++] = u;
            }
        }
    }

    // Standard view uses each tile's local pattern across cuts. The CFTP
    // bounds use the shared vertex heights, including zero on unreached tiles.
    let faces = count;
    if (!bound && end < vertexCount) {
        faces = 0;
        for (let f = 0; f < count; ++f) {
            if (height[corners[4 * f]] !== unseen) ++faces;
        }
    }
    const positions = new Float32Array(12 * faces);
    const normals = new Float32Array(12 * faces);
    const rgb = new Float32Array(12 * faces);
    const Index = 4 * faces < 65536 ? Uint16Array : Uint32Array;
    const indices = new Index(6 * faces);
    const palette = colors.map(color => new THREE.Color(color).multiplyScalar(brightness));
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), origin = new THREE.Vector3();
    let face = 0;
    for (let f = 0; f < count; ++f) {
        const h0 = height[corners[4 * f]];
        if (!bound && h0 === unseen) continue;
        const {bn, bj, t} = dimers[f];
        const pattern = lozengeCorners[t];
        const start = 12 * face;
        for (let k = 0; k < 4; ++k) {
            const [dn, dj, dh] = pattern[k];
            const global = height[corners[4 * f + k]];
            const h = bound ? (global === unseen ? 0 : global) : h0 + dh - pattern[0][2];
            const p = start + 3 * k;
            positions[p] = h;
            positions[p + 1] = -(bn + dn) - h;
            positions[p + 2] = bj + dj - h;
            palette[t].toArray(rgb, p);
        }
        origin.fromArray(positions, start);
        e1.fromArray(positions, start + 3).sub(origin);
        e2.fromArray(positions, start + 9).sub(origin);
        e1.cross(e2).normalize();
        for (let k = 0; k < 4; ++k) e1.toArray(normals, start + 3 * k);
        const v = 4 * face, i = 6 * face;
        indices[i] = v;
        indices[i + 1] = v + 1;
        indices[i + 2] = v + 2;
        indices[i + 3] = v;
        indices[i + 4] = v + 2;
        indices[i + 5] = v + 3;
        ++face;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    geometry.computeBoundingSphere();
    if (bound) return {geometry};

    // Match oppositely directed sides using the existing incidence lists.
    // Different lifts at the same projected edge leave two exposed sides.
    const lines = [];
    const successor = c => (c & ~3) + ((c + 1) & 3);
    const lift = c => {
        const pattern = lozengeCorners[dimers[c >> 2].t];
        return height[corners[c & ~3]] + pattern[c & 3][2] - pattern[0][2];
    };
    face = 0;
    for (let f = 0; f < count; ++f) {
        if (height[corners[4 * f]] === unseen) continue;
        for (let k = 0; k < 4; ++k) {
            const a = 4 * f + k, b = successor(a);
            let draw = true;
            for (let c = head[corners[b]]; c !== -1; c = next[c]) {
                const d = successor(c);
                if (corners[d] !== corners[a] || lift(a) !== lift(d) || lift(b) !== lift(c)) continue;
                draw = c > a && dimers[c >> 2].t !== dimers[f].t;
                break;
            }
            if (draw) lines.push(4 * face + k, 4 * face + ((k + 1) & 3));
        }
        ++face;
    }
    const edgesGeometry = new THREE.BufferGeometry();
    edgesGeometry.setAttribute('position', geometry.attributes.position);
    edgesGeometry.setIndex(new THREE.BufferAttribute(new Index(lines), 1));

    // Only the first view needs the camera's lattice bounds.
    function* cameraHeights() {
        for (let i = 0; i < end; ++i) {
            const v = queue[i], c = head[v];
            const {bn, bj, t} = dimers[c >> 2];
            const [dn, dj] = lozengeCorners[t][c & 3];
            yield [`${bn + dn},${bj + dj}`, height[v]];
        }
    }
    return {geometry, edgesGeometry, cameraHeights};
}
