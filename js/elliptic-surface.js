// Use lattice units relative to the center of the hexagon in both 2D
// renderers. Its bounding box is constant as S varies with T fixed.
function ellipticViewport(stage, refresh) {
  const tools = stage.querySelector('.zoom-tools');
  const pointers = new Map();
  let width, height, x = 0, y = 0, zoom = 1, queued = false;

  function update() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (!tools.hidden) refresh();
    });
  }

  function reset() {
    x = y = 0;
    zoom = 1;
    update();
  }

  function region(a,T,is3D) {
    const w = T*Math.sqrt(3)/2, h = a+T/2;
    if (w !== width || h !== height) {
      x = y = 0;
      zoom = 1;
      width = w;
      height = h;
    }
    tools.hidden = is3D;
    if (is3D) pointers.clear();
  }

  // Stick to fractional CSS coordinates for the camera. Rounding the
  // viewport to backing pixels here causes cursor drift at high zoom.
  function frame(rect = stage.getBoundingClientRect()) {
    const {width:w,height:h} = rect;
    const scale = 0.98*zoom*Math.min(w/width,h/height);
    return {x,y,scale,left:x-w/(2*scale),right:x+w/(2*scale),
      bottom:y-h/(2*scale),top:y+h/(2*scale)};
  }

  // Keep the lattice point under the pointer (or pinch midpoint) fixed
  // as the scale changes, then translate by the gesture displacement.
  function move(factor,fromX=0,fromY=0,toX=fromX,toY=fromY) {
    if (tools.hidden || !width) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const before = frame(rect).scale;
    zoom = Math.max(0.2,Math.min(zoom*factor,Math.max(10,width/2,height/2)));
    const after = frame(rect).scale;
    x += fromX/before - toX/after;
    y += fromY/before - toY/after;
    update();
  }

  function point(e) {
    const rect = stage.getBoundingClientRect();
    return {x:e.clientX-rect.left-rect.width/2, y:rect.top+rect.height/2-e.clientY};
  }

  function gesture() {
    const [a,b] = pointers.values();
    if (!b) return {...a,distance:1};
    return {x:(a.x+b.x)/2, y:(a.y+b.y)/2, distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }

  stage.addEventListener('wheel', e => {
    if (tools.hidden || !e.deltaY) return;
    e.preventDefault();
    const p = point(e);
    move(e.deltaY > 0 ? 0.97 : 1.03,p.x,p.y);
  }, {passive:false});
  stage.addEventListener('contextmenu', e => {
    if (!tools.hidden) e.preventDefault();
  });
  stage.addEventListener('pointerdown', e => {
    if (tools.hidden || !e.target.matches('canvas') || pointers.size >= 2) return;
    e.preventDefault();
    e.target.focus({preventScroll:true});
    stage.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,point(e));
  });
  stage.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    const from = gesture();
    pointers.set(e.pointerId,point(e));
    const to = gesture();
    move(to.distance/from.distance,from.x,from.y,to.x,to.y);
  });
  for (const event of ['pointerup','pointercancel','lostpointercapture']) {
    stage.addEventListener(event, e => pointers.delete(e.pointerId));
  }
  tools.querySelector('[name=zoomIn]').onclick = () => move(1.3);
  tools.querySelector('[name=zoomOut]').onclick = () => move(0.7);
  tools.querySelector('[name=fit]').onclick = reset;
  return {region, frame, reset, move};
}

if (typeof module !== 'undefined') module.exports = ellipticViewport;

// One instanced square per lozenge. The three axes count level steps,
// rises, and paths. Looking along (1,-1,1) gives the planar tiling.
function ellipticSurface(canvas,viewport) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true});
  const scene = new THREE.Scene();
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    0,0,0, 1,0,0, 1,1,0, 0,1,0
  ],3));
  geometry.setIndex([0,1,2,0,2,3]);
  const uniforms = {
    palette:{value:[new THREE.Color(), new THREE.Color(), new THREE.Color()]},
    border:{value:0}
  };
  const material = new THREE.ShaderMaterial({
    uniforms, side:THREE.DoubleSide, extensions:{derivatives:true},
    vertexShader:`
      attribute vec4 tile;
      uniform vec3 palette[3];
      varying vec3 tint;
      varying vec2 corner;
      void main() {
        corner = position.xy;
        vec3 offset;
        if (tile.w < 0.5) {
          offset = vec3(corner.x,0.,corner.y);
          tint = palette[0];
        } else if (tile.w < 1.5) {
          offset = vec3(0.,corner.x,corner.y);
          tint = palette[1];
        } else {
          offset = vec3(corner,0.);
          tint = palette[2];
        }
        gl_Position = projectionMatrix * modelViewMatrix * vec4(tile.xyz + offset,1.);
      }`,
    fragmentShader:`
      uniform float border;
      varying vec3 tint;
      varying vec2 corner;
      void main() {
        vec2 delta = max(fwidth(corner),vec2(0.00001));
        vec2 distancePx = min(corner,1.-corner) / delta;
        float line = 1.-smoothstep(0.,0.85,min(distancePx.x,distancePx.y));
        float strength = border < 0. ? min(0.55,0.045/max(delta.x,delta.y)) : border;
        gl_FragColor = vec4(tint*(1.-strength*line),1.);
      }`
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const perspective = new THREE.PerspectiveCamera(38,1,0.001,50);
  const ortho = new THREE.OrthographicCamera(-1,1,1,-1,0.001,50);
  const flat = new THREE.OrthographicCamera(-1,1,1,-1,0.001,50);
  for (const camera of [perspective,ortho,flat]) camera.up.set(0,0,1);
  flat.position.set(1,-1,1);
  flat.lookAt(0,0,0);
  let camera = perspective, controls, planar, unit, tiles;

  function render() {
    if (!canvas.hidden && tiles) renderer.render(scene,planar ? flat : camera);
  }
  function resize() {
    if (canvas.hidden || !canvas.clientHeight) return;
    const aspect = canvas.clientWidth/canvas.clientHeight;
    const ratio = Math.min(2,window.devicePixelRatio || 1);
    const width = Math.round(canvas.clientWidth*ratio), height = Math.round(canvas.clientHeight*ratio);
    if (canvas.width !== width || canvas.height !== height) renderer.setSize(width,height,false);
    perspective.aspect = aspect;
    perspective.updateProjectionMatrix();
    ortho.left = -0.52*aspect;
    ortho.right = 0.52*aspect;
    ortho.top = 0.52;
    ortho.bottom = -0.52;
    ortho.updateProjectionMatrix();
    if (planar) {
      const box = viewport.frame();
      flat.left = box.left*unit;
      flat.right = box.right*unit;
      flat.top = box.top*unit;
      flat.bottom = box.bottom*unit;
      flat.updateProjectionMatrix();
    }
    render();
  }
  function reset() {
    camera.position.set(0.82,-1.04,0.96);
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    controls.target.set(0,0,0);
    controls.update();
    render();
  }
  function zoom(factor) {
    if (camera === ortho) {
      camera.zoom = Math.min(500,Math.max(0.1,camera.zoom*factor));
      camera.updateProjectionMatrix();
    } else {
      camera.position.sub(controls.target).divideScalar(factor).add(controls.target);
      controls.update();
    }
    render();
  }
  function project(orthographic) {
    const target = controls ? controls.target.clone() : new THREE.Vector3();
    const position = camera.position.clone();
    controls?.dispose();
    camera = orthographic ? ortho : perspective;
    camera.position.copy(position);
    controls = new THREE.OrbitControls(camera,canvas);
    controls.minDistance = 0.05;
    controls.maxDistance = 12;
    controls.target.copy(target);
    controls.update();
    controls.addEventListener('change',render);
    resize();
  }
  project(false);
  reset();
  new ResizeObserver(resize).observe(canvas);

  function draw(a,b,c,colors,edges,asFlat,visit) {
    planar = asFlat;
    controls.enabled = !planar;
    const T = b+c;
    const capacity = a*T + Math.floor(T*T/4);
    if (!tiles || tiles.count < capacity) {
      if (tiles) geometry.dispose();
      tiles = new THREE.InstancedBufferAttribute(new Uint16Array(capacity*4),4);
      tiles.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute('tile',tiles);
    }
    let index = 0;
    visit((type,x,y,z) => tiles.setXYZW(index++,x,y,z,type));
    geometry.instanceCount = index;
    tiles.updateRange.count = index*4;
    tiles.needsUpdate = true;
    uniforms.palette.value.forEach((color,i) => color.set(colors[i]));
    uniforms.border.value = {auto:-1, off:0, fine:0.23, bold:0.8}[edges];
    const size = Math.hypot(a,T);
    mesh.scale.setScalar(1/size);
    mesh.position.set(-b/2,-c/2,-a/2).divideScalar(size);
    unit = Math.sqrt(2/3)/size;
    resize();
  }
  return {draw, project, reset, zoom, resize};
}
