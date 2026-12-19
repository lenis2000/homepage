// Both cutout models use the same stepped surface. Join equal-height runs
// across each row and represent a whole vertical strip with one rectangle.
// Axis pairs follow the original winding, including the two rear walls.
function cutoutGeometry(heights, mask, n, colors) {
    function visit(face) {
        for (let y = 0; y < n; ++y) {
            for (let x = 0; x < n; ++x) {
                const i = y * n + x;
                const h = heights[i];
                if (!mask[i] || !h) continue;
                if (!x || !mask[i-1] || heights[i-1] !== h) {
                    let run = 1;
                    while (x + run < n && mask[i+run] && heights[i+run] === h) ++run;
                    face(x, y, h, 0, 1, run, 1);
                }
                const right = x+1 < n && mask[i+1] ? heights[i+1] : 0;
                const down = y+1 < n && mask[i+n] ? heights[i+n] : 0;
                if (h > right) face(x+1, y, right, 1, 2, 1, h-right);
                if (h > down) face(x, y+1, down, 2, 0, h-down, 1);
                if (!x || !mask[i-1]) face(x, y, 0, 2, 1, h, 1);
                if (!y || !mask[i-n]) face(x, y, 0, 0, 2, 1, h);
            }
        }
    }

    let count = 0;
    visit(() => ++count);
    if (!count) return null;
    const positions = new Float32Array(12 * count);
    const normals = new Float32Array(12 * count);
    const rgb = new Float32Array(12 * count);
    const Index = 4 * count < 65536 ? Uint16Array : Uint32Array;
    const indices = new Index(6 * count);
    const palette = [colors.right, colors.left, colors.top].map(c => new THREE.Color(c));

    // Match unit edges even when consecutive strips have different lengths.
    // The signed key encodes the lower endpoint, axis and traversal direction.
    const stride = n + 1;
    const step = [1, stride, stride * stride];
    const pending = new Map();
    const lines = [];
    function line(key) {
        const axis = key % 3;
        const start = Math.floor(key / 3);
        const x = start % stride, y = Math.floor(start / stride) % stride;
        const z = Math.floor(start / step[2]);
        lines.push(x, y, z, x + (axis === 0), y + (axis === 1), z + (axis === 2));
    }
    function side(start, axis, length, sign, normal) {
        for (let i = 0; i < length; ++i, start += step[axis]) {
            const key = 3 * start + axis;
            const directed = sign * (key + 1);
            const opposite = pending.get(-directed);
            if (opposite === undefined) {
                pending.set(directed, normal);
            } else {
                if (opposite !== normal) line(key);
                pending.delete(-directed);
            }
        }
    }

    let f = 0;
    visit((x, y, z, u, v, width, height) => {
        const axis = 3 - u - v;
        const normal = (u + 1) % 3 === v ? 1 : -1;
        const base = 4 * f;
        for (let k = 0; k < 4; ++k) {
            const p = 3 * (base + k);
            positions[p] = x;
            positions[p+1] = y;
            positions[p+2] = z;
            if (k === 1 || k === 2) positions[p+u] += width;
            if (k >= 2) positions[p+v] += height;
            normals[p+axis] = normal;
            palette[axis].toArray(rgb, p);
        }
        const i = 6 * f++;
        indices[i] = base;
        indices[i+1] = base + 1;
        indices[i+2] = base + 2;
        indices[i+3] = base;
        indices[i+4] = base + 2;
        indices[i+5] = base + 3;

        const start = x + y * stride + z * step[2];
        const direction = normal * (axis + 1);
        side(start, u, width, 1, direction);
        side(start + width * step[u], v, height, 1, direction);
        side(start + height * step[v], u, width, -1, direction);
        side(start, v, height, -1, direction);
    });
    for (const key of pending.keys()) line(Math.abs(key) - 1);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    const edgesGeometry = new THREE.BufferGeometry();
    edgesGeometry.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
    return {geometry, edgesGeometry};
}

class CutoutVisualizer3D {
    constructor(container) {
        this.container = container;
        this.colors = {
            top: '#E57200',
            right: '#232D4B',
            left: '#F9DCBF',
            border: '#333333'
        };

        // Three.js setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xffffff);

        // Camera
        this.camera = new THREE.PerspectiveCamera(
            45,
            container.clientWidth / container.clientHeight,
            0.1,
            10000
        );
        this.camera.up.set(0, 0, 1);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({
            canvas: document.getElementById('three-canvas'),
            antialias: true
        });
        this.renderer.setSize(container.clientWidth, container.clientHeight);

        // Controls
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.enablePan = true;
        this.controls.screenSpacePanning = false;
        this.controls.mouseButtons = {
            LEFT: THREE.MOUSE.ROTATE,
            MIDDLE: THREE.MOUSE.DOLLY,
            RIGHT: THREE.MOUSE.PAN
        };

        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.5);
        directionalLight.position.set(10, 10, 15);
        this.scene.add(directionalLight);

        const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.3);
        directionalLight2.position.set(-10, -10, 10);
        this.scene.add(directionalLight2);

        // Group for geometry
        this.meshGroup = new THREE.Group();
        this.scene.add(this.meshGroup);

        // Handle window resize
        window.addEventListener('resize', () => this.handleResize());

        this.controls.addEventListener('change', () => this.requestRender());
        this.renderer.domElement.addEventListener('webglcontextrestored', () => this.requestRender());
    }

    handleResize() {
        if (this.container.style.display === 'none') return;
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
        this.requestRender();
    }

    requestRender() {
        if (this.pending) return;
        this.pending = true;
        requestAnimationFrame(() => {
            this.pending = false;
            if (this.container.style.display === 'none') return;
            this.controls.update();
            this.renderer.render(this.scene, this.camera);
        });
    }

    updateColors(palette) {
        this.colors = {
            top: palette.colors[0],
            right: palette.colors[1],
            left: palette.colors[2],
            border: palette.colors[3] || '#333333'
        };
    }

    buildFromHeights(heights, mask, n, maxHeight) {
        // Clear existing geometry
        while (this.meshGroup.children.length > 0) {
            const child = this.meshGroup.children[0];
            if (child.geometry) child.geometry.dispose();
            if (child.material) child.material.dispose();
            this.meshGroup.remove(child);
        }

        this.requestRender();
        const surface = cutoutGeometry(heights, mask, n, this.colors);
        if (!surface) return;
        const {geometry, edgesGeometry} = surface;

        const material = new THREE.MeshPhongMaterial({
            vertexColors: true,
            side: THREE.DoubleSide,
            flatShading: true
        });

        const mesh = new THREE.Mesh(geometry, material);
        this.meshGroup.add(mesh);

        // Add edges
        const edgesMaterial = new THREE.LineBasicMaterial({
            color: this.colors.border,
            linewidth: 1
        });
        const edges = new THREE.LineSegments(edgesGeometry, edgesMaterial);
        this.meshGroup.add(edges);

        // Center camera on first build
        if (!this.cameraInitialized) {
            this.centerCamera(n, n, maxHeight);
            this.cameraInitialized = true;
        }
    }

    centerCamera(maxX, maxY, maxZ) {
        const centerX = maxX / 2;
        const centerY = maxY / 2;
        const centerZ = maxZ / 2;

        const maxDim = Math.max(maxX, maxY, maxZ);
        const distance = maxDim * 2.5;

        this.camera.position.set(
            centerX + distance * 0.7,
            centerY - distance * 0.7,
            centerZ + distance * 0.5
        );

        this.controls.target.set(centerX, centerY, centerZ);
        this.controls.update();
    }

    resetCamera() {
        this.cameraInitialized = false;
    }
}
