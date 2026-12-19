---
a11y-description: "Drag a vertical interval to exclude particles from a random Aztec diamond or hexagon. The controls also set the interval numerically and report the probability of all the gaps."
author: "Based on Christophe Charlier’s MATLAB simulations"
code:
  - link: 'https://github.com/lenis2000/homepage/blob/master/js/tiling-gaps-engine.js'
    txt: Weighted reduction and domino shuffling
  - link: 'https://github.com/lenis2000/homepage/blob/master/js/tiling-gaps-worker.js'
    txt: Background sampling for large regions
  - link: 'https://github.com/lenis2000/homepage/blob/master/js/tiling-gaps-geometry.js'
    txt: Paths, particles and tiles
  - link: 'https://github.com/lenis2000/homepage/blob/master/js/tiling-gaps.js'
    txt: Interactive gap selection and drawing
model: domino-tilings
papers:
  - title: "Christophe Charlier and Tom Claeys. Counting domino and lozenge tilings of reduced domains with Padé-type approximants"
    arxiv-url: "https://arxiv.org/abs/2502.19096"
permalink: /simulations/tiling-gaps/
title: Gap probabilities in Aztec diamonds and hexagons
---

<link rel="stylesheet" href="{{ '/css/simulation-lab.css' | relative_url }}">
<style>
  #tiling-gaps .dimensions label { flex: 1; }
  #tiling-gaps .dimensions input { flex: 1; width: 0; padding-inline: 4px; }
  #tiling-gaps .gap-control label { width: 58px; }
  #tiling-gaps .gap-control output { text-align: right; width: 57px; }
  #tiling-gaps .lab-stage { max-height: calc(100svh - 240px); }
  #tiling-gaps .lab-stage + .lab-actions button { min-width: 44px; }
  #tiling-gaps .lab-tabs { margin-bottom: 9px; }
  #tiling-gaps #gap-status { min-height: 1.4em; }
  #tiling-gaps textarea { width:100%; font:14px/1.4 monospace; background:var(--lab-paper); color:inherit; }
  #tiling-gaps #gap-matrix { margin-top:10px; }
</style>
<a class="skip-link" href="#gap-view">Skip to the tiling</a>
<div class="sim-lab" id="tiling-gaps">
  <aside>
    <details open>
      <summary>Region and sampling</summary>
      <div class="lab-tabs">
        <button id="gap-aztec" aria-pressed="true">Aztec diamond</button>
        <button id="gap-hex" aria-pressed="false">Hexagon</button>
      </div>
      <div class="lab-row" id="gap-order">
        <label for="gap-n">Order</label>
        <input type="number" min="1" max="1800" value="48" id="gap-n" required>
        <button class="primary" data-sample aria-keyshortcuts="s">Sample</button>
      </div>
      <div class="lab-row dimensions" id="gap-box" hidden>
        <label>A <input id="gap-A" type="number" min="1" max="600" value="22" required></label>
        <label>B <input id="gap-B" type="number" min="1" max="600" value="22" required></label>
        <label>C <input id="gap-C" type="number" min="1" max="600" value="22" required></label>
      </div>
      <div class="lab-row">
        <label for="gap-weights">Weights</label>
        <select id="gap-weights">
          <option value="1">Uniform</option>
          <option value="2">Two-periodic</option>
          <option value="3">Three-periodic</option>
          <option value="custom">Custom matrix</option>
        </select>
      </div>
      <div class="lab-row" id="gap-weight-row" hidden>
        <label for="gap-w">Weight w</label>
        <input id="gap-w" type="range" min="0.005" max="40" step="0.005" value="0.35">
        <output for="gap-w"></output>
      </div>
      <div id="gap-matrix" hidden>
        <label for="gap-input">Periodic weights</label>
        <textarea id="gap-input" rows="3" spellcheck="false">1 0.4
0.4 1</textarea>
        <button id="gap-apply">Apply weights</button>
        <p class="lab-note" id="gap-error" role="alert"></p>
      </div>
    </details>
    <div class="lab-stats" role="status">
      <div>Gap probability <output id="gap-prob"></output></div>
      <div>log P <output id="gap-log"></output></div>
      <div id="gap-status"></div>
      <button id="gap-cancel" hidden>Cancel</button>
    </div>
    <details open>
      <summary>Forbidden interval</summary>
      <div class="lab-row" id="gap-event-row">
        <label for="gap-event">Exclude</label>
        <select id="gap-event">
          <option value="particles">Marked particles</option>
          <option value="paths">All path vertices</option>
        </select>
      </div>
      <div class="lab-row gap-control">
        <label for="gap-r">Slice r</label>
        <input type="range" id="gap-r" min="1">
        <output for="gap-r"></output>
      </div>
      <div class="lab-row gap-control">
        <label for="gap-lo">Bottom</label>
        <input type="range" id="gap-lo">
        <output for="gap-lo"></output>
      </div>
      <div class="lab-row gap-control">
        <label for="gap-hi">Top</label>
        <input type="range" id="gap-hi">
        <output for="gap-hi"></output>
      </div>
      <div class="lab-row">
        <button id="gap-pin" class="primary">Pin gap</button>
        <button id="gap-undo">Undo</button>
        <button id="gap-clear">Clear</button>
      </div>
      <p class="lab-note">Drag on the picture to replace the red interval. Pin it first to keep it and add another.</p>
    </details>
    <details open>
      <summary>Display</summary>
      <div class="lab-row">
        <label><input type="checkbox" id="gap-edges" checked>Edges</label>
        <label><input type="checkbox" id="gap-marks" checked>Particles</label>
        <label><input type="checkbox" id="gap-show" checked>Gaps</label>
      </div>
      {% include simulation-palette.html %}
    </details>
    <details>
      <summary>Partition functions</summary>
      <div class="lab-stats">
        <div>log Z with gaps <output id="gap-z"></output></div>
        <div>log Z unrestricted <output id="gap-z0"></output></div>
      </div>
      <p class="lab-note">Subtract the second value from the first to get log P.</p>
    </details>
  </aside>
  <figure id="gap-view">
    <div class="lab-tabs">
      <button data-view="tiles" aria-pressed="true">Tiles</button>
      <button data-view="both" aria-pressed="false">Tiles and paths</button>
      <button data-view="paths" aria-pressed="false">Paths</button>
    </div>
    {% include simulation-canvas.html label="Drag vertically to exclude particles. Use the slice and endpoint sliders for keyboard input." %}
    <figcaption>Drag vertically to make a gap. Switch to paths to see the particles. Press <kbd>S</kbd> for a new sample.</figcaption>
  </figure>
</div>

This simulation is based on **Christophe Charlier’s MATLAB programs** for tiling Aztec diamonds and hexagons, in particular `Draw_Aztec_gap` and `Draw_Hexagon_gap`. The browser implementation uses weighted domino shuffling for both regions.

By default **no marked particle** may lie in any selected interval, including its endpoints. In the Aztec diamond a vertical piece of a path can still pass through the interval between marked points. Choose **All path vertices** to exclude those visits too, as in Charlier’s `Draw_Aztec_gap_paths`. Each sample has the conditional distribution given all the gaps. If the event is impossible, the faded background shows an unrestricted tiling.

The probability comes from the ratio of partition functions with and without the forbidden edges. The logarithm is natural. The calculation uses floating-point arithmetic and keeps track of the order of vanishing at zero separately.

Large regions run in the background. **Cancel** stops a calculation. For the largest samples the program stores one bit per creation choice and recomputes the weights in blocks to save memory.

**Periodic weights.** Enter positive numbers separated by spaces, one row per line. The bottom left entry applies at $(1,1)$ in the edge matrix. The two presets repeat a square block with $w$ on its diagonal and $1$ elsewhere. For a hexagon the columns index path steps and pairs of rows distinguish the two possible step directions. The remaining lozenges have weight one.

<script src="{{ '/js/colorschemes.js' | relative_url }}"></script>
<script src="{{ '/js/simulation-canvas.js' | relative_url }}"></script>
<script src="{{ '/js/tiling-gaps-engine.js' | relative_url }}"></script>
<script src="{{ '/js/tiling-gaps-geometry.js' | relative_url }}"></script>
<script src="{{ '/js/tiling-gaps.js' | relative_url }}"></script>
