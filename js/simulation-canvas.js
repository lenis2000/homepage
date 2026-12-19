// HiDPI viewport for simulation-canvas.html. Draw and hit-test in CSS pixels.
function simulationCanvas(root, paint, gestures = {}) {
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const tool = name => root.querySelector('[data-tool="' + name + '"]');
  let width, height, zoom = 1, x = 0, y = 0, frame = 0, drag, pan = false;

  function draw() {
    frame = 0;
    ({width, height} = canvas.getBoundingClientRect());
    if (!width || !height) return;
    const ratio = window.devicePixelRatio || 1;
    const w = Math.round(width * ratio), h = Math.round(height * ratio);
    if (w !== canvas.width || h !== canvas.height) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.save();
    ctx.fillStyle = getComputedStyle(root).getPropertyValue('--lab-paper').trim();
    ctx.fillRect(0, 0, w, h);
    ctx.scale(w / width, h / height);
    ctx.translate(x, y);
    ctx.scale(zoom, zoom);
    paint(ctx, width, height, zoom);
    ctx.restore();
  }
  function refresh() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function reset() {
    zoom = 1;
    x = y = 0;
    refresh();
  }
  function scale(factor, u = width / 2, v = height / 2) {
    const next = Math.max(1, Math.min(320, zoom * factor));
    if (next === 1) return reset();
    x = u - (u - x) * next / zoom;
    y = v - (v - y) * next / zoom;
    zoom = next;
    refresh();
  }
  function point(e) {
    const box = canvas.getBoundingClientRect();
    return [(e.clientX - box.left - x) / zoom, (e.clientY - box.top - y) / zoom];
  }
  function cursor() { canvas.style.cursor = pan ? 'grab' : 'crosshair'; }
  cursor();
  canvas.style.touchAction = 'none';
  canvas.addEventListener('wheel', e => {
    if (drag || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const box = canvas.getBoundingClientRect();
    scale(Math.exp(-Math.sign(e.deltaY) * 0.16), e.clientX - box.left, e.clientY - box.top);
  }, {passive: false});
  canvas.addEventListener('pointerdown', e => {
    if (drag || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = {id:e.pointerId, pan:pan || e.shiftKey, dx:e.clientX - x, dy:e.clientY - y};
    if (drag.pan) canvas.style.cursor = 'grabbing';
    else gestures.start?.(...point(e), e);
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag) {
      if (!pan) gestures.hover?.(...point(e), e);
    } else if (drag.id === e.pointerId) {
      if (drag.pan) {
        x = e.clientX - drag.dx;
        y = e.clientY - drag.dy;
        refresh();
      } else gestures.move?.(...point(e), e);
    }
  });
  canvas.addEventListener('pointerleave', () => { if (!drag) gestures.leave?.(); });
  function finish(e) {
    if (drag?.id !== e.pointerId) return;
    const wasPan = drag.pan;
    drag = null;
    cursor();
    if (!wasPan) {
      if (e.type === 'pointerup') gestures.end?.(...point(e), e);
      else gestures.cancel?.();
    }
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type, finish);
  tool('fit').onclick = reset;
  tool('in').onclick = () => scale(1.4);
  tool('out').onclick = () => scale(1 / 1.4);
  tool('pan').onclick = () => {
    pan = !pan;
    tool('pan').setAttribute('aria-pressed', String(pan));
    gestures.leave?.();
    cursor();
  };
  tool('save').onclick = () => {
    const a = document.createElement('a');
    a.download = root.id + '.png';
    a.href = canvas.toDataURL();
    a.click();
  };
  new ResizeObserver(refresh).observe(canvas);
  new MutationObserver(refresh).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
  refresh();
  return {canvas, refresh, reset};
}

function simulationPalette(root, initial, refresh) {
  const select = root.querySelector('[data-palette]');
  ColorSchemes.forEach((scheme,i) => select.add(new Option(scheme.name, i)));
  select.value = String(Math.max(0, ColorSchemes.findIndex(s => s.name === initial)));
  select.onchange = refresh;
  root.querySelector('[data-random-palette]').onclick = () => {
    select.selectedIndex = (select.selectedIndex + 1 + Math.floor(Math.random() * (select.length - 1))) % select.length;
    refresh();
  };
  return () => ColorSchemes[select.selectedIndex].colors;
}
