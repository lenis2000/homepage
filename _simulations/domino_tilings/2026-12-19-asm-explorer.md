---
a11y-description: "Explore one alternating sign matrix in two linked views. Flip individual domino pairs, spread a monotone triangle onto a square grid, highlight ice arrows or trace fully packed loops."
author: "Based on Dan Romik’s ASM Simulator (2009)"
code:
  - link: 'https://github.com/lenis2000/homepage/blob/master/js/asm-explorer.js'
    txt: Interactive views and scalar reference implementations
  - link: 'https://github.com/lenis2000/homepage/blob/master/_simulations/domino_tilings/2026-12-19-asm-explorer.cpp'
    txt: Bit-parallel coupling from the past in C++ and WebAssembly
  - link: 'https://github.com/lenis2000/homepage/blob/master/_simulations/domino_tilings/asm-growth.h'
    txt: Packed domino growth
  - link: 'https://github.com/lenis2000/homepage/blob/master/js/asm-sampler.js'
    txt: Worker and random stream replay
  - link: 'https://github.com/lenis2000/homepage/blob/master/tools/test-asm-explorer.cjs'
    txt: 'Small-order enumeration and sampling tests'
model: domino-tilings
papers:
  - title: 'James Propp. The many faces of alternating-sign matrices'
    arxiv-url: 'https://arxiv.org/abs/math/0208125'
  - title: 'F. Colomo and A. G. Pronko. The limit shape of large alternating sign matrices'
    arxiv-url: 'https://arxiv.org/abs/0803.2697'
permalink: /simulations/asm-explorer/
title: Alternating sign matrices and Aztec diamonds
---

<link rel="stylesheet" href="{{ '/css/simulation-lab.css' | relative_url }}">
<style>
#asm-lab .asm-pair { display:flex; gap:10px; align-items:flex-start; justify-content:center; }
#asm-lab .asm-view { flex:1; min-width:0; max-width:calc(100svh - 260px); }
#asm-lab .asm-view .lab-row { gap:4px; margin:4px 0 12px; flex-wrap:nowrap; }
#asm-lab .asm-view button { font-size:19px; min-width:38px; }
#asm-lab .asm-view canvas { cursor:crosshair; }
#asm-lab .asm-view .lab-stage { max-height:none; }
#asm-lab .lab-tabs button { white-space:nowrap; }
#asm-lab .asm-fill { flex:1; }
#asm-lab .asm-line { margin-top:9px; }
#asm-lab .asm-stat { font-variant-numeric:tabular-nums; font-weight:bold; }
#asm-lab #asm-position { min-height:1.6em; font-variant-numeric:tabular-nums; }
#asm-lab dialog { width:min(92%,440px); background:var(--lab-paper); color:inherit; border:1px solid var(--lab-rule); border-radius:7px; padding:20px; }
#asm-lab dialog::backdrop { background:#0008; }
#asm-lab dialog h2 { font-size:1.35rem; }
#asm-lab dialog dt { float:left; }
#asm-lab dialog dd { margin-left:100px; }
@media(max-width:767px) {
  #asm-lab .asm-pair { gap:6px; }
  #asm-lab .asm-view { max-width:none; }
  #asm-lab .asm-view button { min-width:44px; }
  #asm-lab .asm-view select { padding-inline:3px; }
}
@media(max-height:580px) {
  #asm-lab .asm-view { max-width:none; }
  #asm-lab > figure { position:static; }
}
</style>

<p><span class="d-md-none">Based on <a href="https://danromik.com/pages/software.html">Dan Romik’s ASM Simulator</a>. </span>Click a <strong>+1</strong> to flip a pair of dominoes while keeping the matrix fixed.</p>

<div id="asm-lab" class="sim-lab">
  <a class="skip-link" href="#asm-left">Skip to the matrix</a>
  <aside aria-label="Sampling and display">
    <details open>
      <summary>Sampling</summary>
      <div class="lab-tabs" role="group" aria-label="Sampling measure">
        <button id="asm-domino" aria-pressed="true" aria-label="Uniform domino tiling">Domino measure</button>
        <button id="asm-uniform" aria-pressed="false" aria-label="Uniform alternating sign matrix">Uniform ASM</button>
      </div>
      <form>
        <div class="lab-row asm-line">
          <label for="asm-order">Order</label>
          <input id="asm-order" type="number" min="1" max="4000" value="12" required>
          <button class="primary" aria-label="Sample a new matrix" aria-keyshortcuts="S">Sample (S)</button>
        </div>
      </form>
      <button id="asm-cancel" hidden class="asm-line" aria-label="Cancel sampling">Cancel</button>
      <div id="asm-growth" class="lab-row asm-line">
        <button id="asm-start" aria-label="Return to order one">n = 1</button>
        <button id="asm-step" aria-label="Grow one step" aria-keyshortcuts="A">+1</button>
        <button id="asm-jump" aria-label="Grow ten steps">+10</button>
        <button id="asm-play" class="asm-fill" aria-label="Play or pause growth" aria-keyshortcuts="G">Play</button>
      </div>
      <p id="asm-law" class="lab-note"></p>
      <button id="asm-reroll" class="asm-line" aria-label="Resample dominoes for this matrix" aria-keyshortcuts="D">Shuffle domino pairs (D)</button>
    </details>
    <details open>
      <summary>Display</summary>
      <div class="lab-row">
        <label for="asm-palette">Palette</label>
        <select id="asm-palette"></select>
        <button id="asm-color" aria-label="Random palette" title="Random palette" aria-keyshortcuts="C">↻</button>
      </div>
      <div class="lab-row">
        <label><input id="asm-grid" type="checkbox" checked> Grid</label>
        <label id="asm-turn-label"><input id="asm-turn" type="checkbox"> Rotate diamond</label>
      </div>
      <div class="lab-row" id="asm-triangle-options" hidden>
        <label><input id="asm-spread" type="checkbox"> Spread on grid</label>
        <label><input id="asm-frozen" type="checkbox" checked> Frozen</label>
      </div>
      <div class="lab-row" id="asm-ice-options" hidden>
        <label><input id="asm-down" type="checkbox"> Highlight down arrows</label>
      </div>
      <div class="lab-row" id="asm-curves">
        <label><input id="asm-circle" type="checkbox"> Arctic circle</label>
        <label><input id="asm-cp" type="checkbox"> Colomo–Pronko</label>
      </div>
    </details>
    <div class="lab-stats">
      <div>Positive entries <output id="asm-plus"></output></div>
      <div>Negative entries <output id="asm-minus"></output></div>
      <div>Compatible tilings <span>2<sup id="asm-count"></sup></span></div>
    </div>
  </aside>
  <figure>
    <div class="asm-pair">
      {% assign panes = "left,right" | split: "," %}
      {% for pane in panes %}
      <div class="asm-view">
        <div class="lab-row">
          <select aria-label="{{ pane | capitalize }} view">
            <option value="matrix">Matrix</option>
            <option value="aztec" {% if pane == 'right' %}selected{% endif %}>Dominoes</option>
            <option value="ice">Square ice</option>
            <option value="triangle">Monotone triangle</option>
            <option value="loop">Fully packed loops</option>
            <option value="colors">Three-coloring</option>
            <option value="height">Height function</option>
            <option value="corner">Corner sums</option>
            <option value="column">Column sums</option>
            <option value="dots">Signed dots</option>
          </select>
          <button aria-label="Expand {{ pane }} view" aria-pressed="false" title="Expand view">⛶</button>
        </div>
        <div class="lab-stage">
          <canvas id="asm-{{ pane }}" tabindex="0" role="img" aria-describedby="asm-hint">Use CSV to download the matrix.</canvas>
        </div>
      </div>
      {% endfor %}
    </div>
    <figcaption>
      <div class="asm-stat" id="asm-status" role="status" aria-live="polite">Sampling…</div>
      <div id="asm-position" aria-live="off"></div>
      <div id="asm-hint"></div>
    </figcaption>
    <div class="lab-actions">
      <button id="asm-again" class="d-md-none" aria-label="New sample">Sample</button>
      <button id="asm-png" aria-label="Download visible views as PNG">Save PNG</button>
      <button id="asm-csv" aria-label="Download the alternating sign matrix as CSV">Matrix CSV</button>
      <button id="asm-help" aria-label="Keyboard shortcuts" aria-haspopup="dialog" aria-keyshortcuts="Shift+/">?</button>
    </div>
    <dialog aria-labelledby="asm-keys" aria-modal="true">
      <h2 id="asm-keys">Keyboard shortcuts</h2>
      <dl>
        <dt>S</dt><dd>Sample a new matrix</dd>
        <dt>D</dt><dd>Shuffle domino pairs</dd>
        <dt>A / G</dt><dd>Step / play domino growth</dd>
        <dt>C</dt><dd>Random palette</dd>
        <dt>Arrow keys</dt><dd>Inspect a cell in the focused view</dd>
        <dt>Enter</dt><dd>Click the selected cell</dd>
        <dt>Esc</dt><dd>Close help or restore both views</dd>
      </dl>
      <button aria-label="Close keyboard shortcuts">Close</button>
    </dialog>
  </figure>
</div>

<script src="{{ '/js/colorschemes.js' | relative_url }}"></script>
<script src="{{ '/js/asm-explorer.js' | relative_url }}"></script>

### Reading the pictures

In an **alternating sign matrix** (ASM), the nonzero entries in every row and column alternate between +1 and −1, beginning and ending with +1. Each +1 gives a choice of two ways to cover a block of four squares in the Aztec diamond. A zero determines a single domino and a −1 contributes none. Try **Shuffle domino pairs** and watch which tiles stay put.

Select **Square ice** and **Monotone triangle** side by side. Click the ice to highlight the downward arrows, then click the triangle to slide each number into its column. Each row now marks the same set of arrows. In **Fully packed loops**, keep the arrows pointing from even to odd sites and forget their directions. Two edges meet at each interior vertex.

The **corner sum** at grid point $(i,j)$ counts the signed entries in the first $i$ rows and $j$ columns. If this sum is $C(i,j)$, the height is $i+j-2C(i,j)$. Reducing heights modulo three gives the three-coloring.

### Two ways to sample

**Domino measure** starts from the unique matrix of order one and grows through compatible matrices using fair coins at the +1 entries. An ASM with $m$ positive entries has $2^m$ compatible tilings, so sampling a uniform tiling gives it weight $2^m$. Compare a large sample with the arctic circle.

**Uniform ASM** gives each matrix the same probability. At each interior grid point, resample its corner sum uniformly from the values allowed by its four neighbors. Coupling from the past runs the smallest and largest possible arrays with the same random choices. If they disagree at the present, double the time window and replay the old choices in its second half. Once the two agree, the common matrix is an exact uniform sample. The Colomo–Pronko curve is the reference curve for this law.

**Larger orders.** The sampler runs in a separate worker. Each checkerboard half-sweep updates sites of one color, so neighboring sites never change at the same time. The C++ kernel packs the increments of the corner sums into bits. Using WebAssembly SIMD, it updates 64 sites of both chains together. To replay the same coin flips it saves the random generator state at the start of each block of sweeps. Large uniform samples can take several minutes. Cancel keeps the previous matrix.

Dan Romik’s [original Mac simulator](https://danromik.com/pages/software.html) inspired the linked views and supplied the domino growth rule. This version also implements the two extensions he proposed in [About ASM Simulator (2009, RTF)]({{ '/assets/asm/About-ASM-Simulator.rtf' | relative_url }}) — fully packed loops and uniform ASM sampling.
