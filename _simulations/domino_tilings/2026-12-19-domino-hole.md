---
a11y-description: "Move the missing square along the boundary of a domino tiling. A highlighted trail traces the dominoes that slide as the hole moves. Switch to the two spanning trees to see why the trail can be so long."
author: "Leonid Petrov"
code:
  - link: 'https://github.com/lenis2000/homepage/blob/master/js/domino-hole.js'
    txt: Wilson’s algorithm, Temperley’s bijection and domino slides
model: domino-tilings
papers:
  - title: "Richard W. Kenyon, James G. Propp and David B. Wilson. Trees and Matchings"
    arxiv-url: "https://arxiv.org/abs/math/9903025"
permalink: /simulations/domino-hole/
title: Moving a hole in a domino tiling
---

<link rel="stylesheet" href="{{ '/css/simulation-lab.css' | relative_url }}">
<style>
  #domino-hole .lab-tabs { margin-bottom: 9px; }
  #domino-hole .lab-stage { max-height: calc(100svh - 245px); }
  #domino-hole .lab-row button { flex: 1; }
  #domino-hole [data-random-palette] { flex: none; }
  #domino-hole .lab-row output { min-width: 3em; text-align: right; }
  #domino-hole .lab-stats output { font-size: 13px; }
  #domino-hole :is(#hole-play,#hole-speed) { flex: 1; }
  #domino-hole #hole-steps { flex: 2; }
  #domino-hole canvas:focus-visible { outline-offset: -3px; }
  #domino-hole .lab-note { line-height: 1.45; }
  #domino-hole #hole-status:empty { display: none; }
</style>
<a class="skip-link" href="#hole-view">Skip to the tiling</a>
<div class="sim-lab" id="domino-hole">
  <aside>
    <details open>
      <summary>Board</summary>
      <div class="lab-row">
        <label for="hole-side">Odd side</label>
        <input type="number" id="hole-side" min="3" max="2010" step="2" value="31" required>
        <button class="primary" id="hole-sample" aria-keyshortcuts="s">Sample</button>
      </div>
      <p class="lab-note" role="status" id="hole-status"></p>
      <div class="lab-row">
        <button class="primary" id="hole-longest" aria-keyshortcuts="l">Longest detour</button>
      </div>
      <p class="lab-note">Sample starts at a corner. Longest detour moves the hole between two neighboring marks whose tree path is longest.</p>
    </details>
    <div class="lab-stats">
      <div>Dominoes moved <output id="hole-count" aria-live="off"></output></div>
      <div>Endpoint distance <output id="hole-distance"></output></div>
      <div>Hole (column, row) <output id="hole-position" aria-live="off"></output></div>
    </div>
    <details open>
      <summary>Slide one domino at a time</summary>
      <div class="lab-row">
        <button id="hole-play">Replay</button>
        <input type="range" id="hole-steps" min="0" max="1" value="0" aria-label="Dominoes moved along the path">
      </div>
      <div class="lab-row">
        <label for="hole-speed">Speed</label>
        <select id="hole-speed">
          <option value="0.125">⅛ ×</option>
          <option value="0.5">½ ×</option>
          <option value="1" selected>1 ×</option>
          <option value="2">2 ×</option>
          <option value="4">4 ×</option>
        </select>
        <label><input type="checkbox" id="hole-animate" checked>Animate</label>
      </div>
    </details>
    <details open>
      <summary>Display</summary>
      <div class="lab-row">
        <label><input type="checkbox" id="hole-trail" checked>Trail</label>
        <label><input type="checkbox" id="hole-edges" checked>Edges</label>
        <label><input type="checkbox" id="hole-dual" checked>Dual tree</label>
      </div>
      {% include simulation-palette.html %}
      <p class="lab-note">Zoom in on large boards to see individual tiles, arrows and boundary marks.</p>
    </details>
    <p class="lab-note">Press <kbd>S</kbd> to sample, <kbd>L</kbd> for the longest detour or <kbd>T</kbd> to switch views. With the board focused, use the arrow keys to choose a mark and Enter to move.</p>
  </aside>
  <figure id="hole-view">
    <div class="lab-tabs">
      <button data-view="tiles" aria-pressed="true">Dominoes</button>
      <button data-view="both" aria-pressed="false">Overlay</button>
      <button data-view="trees" aria-pressed="false">Trees</button>
    </div>
    {% include simulation-canvas.html label="Choose a boundary mark with the arrow keys and press Enter to move the hole." %}
    <figcaption id="hole-caption" role="status"></figcaption>
  </figure>
</div>

Click a dot on the boundary to move the hole. **How many dominoes have to slide?** Even when the two squares are just two cells apart, the hole can travel almost all the way across the board and back. The orange trail records its journey. Drag the slider to undo the slides one by one.

**Temperley’s bijection.** The board has side $2n+1$. Place a vertex in every other square of every other row, starting with a corner. These vertices form an $(n+1)\times(n+1)$ grid. Sample a uniform spanning tree by Wilson’s loop-erased random walk algorithm, and direct its edges toward the missing square. In the tree view this is the blue tree. The unused edges of the grid correspond to the red dual tree, directed toward the exterior face.

Each arrow gives one domino covering its tail and the midpoint of its edge. For any fixed marked boundary square this gives a uniform tiling with that square missing. Move the root along a tree edge and just one arrow reverses. Its domino slides one cell, leaving the next vertex uncovered. All the dual dominoes stay put.

The endpoint distance counts horizontal and vertical steps on the board, ignoring the detour. The opening example selects the pair with the longest detour in a single sample. Choosing the pair after sampling biases what you see near the hole.

<script src="{{ '/js/colorschemes.js' | relative_url }}"></script>
<script src="{{ '/js/simulation-canvas.js' | relative_url }}"></script>
<script src="{{ '/js/domino-hole.js' | relative_url }}"></script>
