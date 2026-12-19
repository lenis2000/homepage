// Coordinates from Christophe Charlier's MATLAB Draw_Dominos and Draw_Lozenges.
// The matching is indexed from (1, 1) at lower left. Keep time slices vertical
// in both pictures. site and nearest use the same (r, k) as the gap event.
function TilingGapsGeometry(config) {
  const engine = typeof module !== 'undefined' && module.exports
    ? require('./tiling-gaps-engine.js') : TilingGaps;
  const {model, n, A, B, C} = config;
  const hex = model === 'hexagon';
  const root3 = Math.sqrt(3);
  const N = hex ? 2*(A+B+C-1) : 2*n;
  const bounds = hex
    ? {left:0, right:root3*(B+C), bottom:-B, top:2*A+C}
    : {left:-0.5, right:N+1.5, bottom:-0.5, top:N+1.5};

  function site(r, k) {
    return hex ? [root3*r, 2*k-r] : [r, N+2*k-r];
  }

  // Snap to a column first, then to the lattice on that column. Do not
  // clamp here, so a gesture outside the region can be rejected by the UI.
  function nearest(x, y) {
    const r = Math.round(hex ? x/root3 : x);
    const k = hex ? Math.floor((y+r)/2)+0.5 : Math.round((y+r-N)/2);
    return {r, k};
  }

  function domino(x, y, draw) {
    // South, west, east, north in the order used for the four colors.
    const type = 2*(1-(x&1)) + 1-(y&1);
    const s = type === 0 || type === 3 ? 1 : -1;
    const polygon = [[x-1.5,y+s*0.5], [x-0.5*s,y+1.5],
                     [x+1.5,y-s*0.5], [x+0.5*s,y-1.5]];
    if (type === 3) return draw(type, polygon, [], []);
    if (type === 2) return draw(type, polygon, [[x,y+1],[x,y-1]], []);

    // Pull the determinantal paths back by (r,k) -> (r,N+2k-r).
    // The west step bends through its odd-time particle. Vertical runs
    // at even times do not contribute particles to the gap event.
    const path = [[x-1,y+1-type], [x,y+type], [x+1,y-1+type]];
    draw(type, polygon, path, [path[0], path[1]]);
  }

  function lozenge(x, y, draw) {
    const u = x*root3/2, v = y-x/2;
    if (!(x&1)) {
      draw(2, [[u-root3,v], [u,v+1], [u+root3,v], [u,v-1]], [], []);
      return;
    }
    // The two remaining lozenges follow the path between vertical edge
    // midpoints. Only the right endpoint counts at the current time.
    const type = y&1;
    const d = type ? -0.5 : 0.5;
    const left = u-root3/2, right = u+root3/2;
    const path = [[left,v-d], [right,v+d]];
    const polygon = [[left,v-d-1], [left,v-d+1], [right,v+d+1], [right,v+d-1]];
    draw(type, polygon, path, x === 1 ? path : [path[1]]);
  }

  function visit(M, draw, clip) {
    const tile = hex ? lozenge : domino;
    for (let x = clip?.first ?? 1; x <= (clip?.last ?? N); x++) {
      const shift = hex ? x/2 : 0;
      const first = clip ? Math.max(1, Math.floor(clip.bottom + shift)) : 1;
      const last = clip ? Math.min(N, Math.ceil(clip.top + shift)) : N;
      for (let y = first; y <= last; y++) {
        if (M(x,y) && (!hex || engine.inHexagon(config,x,y))) tile(x,y,draw);
      }
    }
  }

  return {bounds, site, nearest, visit};
}

if (typeof module !== 'undefined' && module.exports) module.exports = TilingGapsGeometry;
