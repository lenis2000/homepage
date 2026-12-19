---
a11y-description: "A rotating point cloud, two vertical lines of particles and a time plot compare an actual random sorting network with its sinusoidal prediction. Pick a particle by number or by clicking the picture. Scrub through the swaps, jump to the largest difference, and magnify the error."
author: "Leonid Petrov"
code:
  - link: 'https://github.com/lenis2000/homepage/blob/master/js/sorting-networks.js'
    txt: Hook walks, the Edelman–Greene bijection and the interactive plots
model: permutations
papers:
  - title: "Omer Angel, Alexander E. Holroyd, Dan Romik and Bálint Virág. Random sorting networks"
    arxiv-url: "https://arxiv.org/abs/math/0609538"
  - title: "Duncan Dauvergne. The Archimedean limit of random sorting networks"
    arxiv-url: "https://arxiv.org/abs/1802.08934"
permalink: /simulations/sorting-networks/
title: The rotating disk in a random sorting network
---

<link rel="stylesheet" href="{{ '/css/simulation-lab.css' | relative_url }}">
<style>
  #sorting-networks {
    --sn-actual: #002f6c;
    --sn-prediction: #b34e00;
    --sn-error: #087165;
  }
  [data-theme=dark] #sorting-networks {
    --sn-actual: #99cfff;
    --sn-prediction: #ffac53;
    --sn-error: #65ddc6;
  }
  #sorting-networks canvas { display: block; width: 100%; cursor: crosshair; }
  #sorting-networks .lab-row label + input[type=range] { width: 0; }
  #sorting-networks .sn-play { display: flex; align-items: center; gap: 7px; }
  #sorting-networks .sn-play input { width: 0; }
  #sorting-networks .sn-play button { flex: none; min-width: 66px; }
  #sorting-networks .sn-play output { min-width: 5ch; }
  #sorting-networks .sn-key { display: flex; gap: 18px; justify-content: center; margin: 6px 0; }
  #sorting-networks .sn-key span { display: inline-flex; align-items: center; gap: 6px; }
  #sorting-networks .sn-key span::before { content: ""; width: 24px; border-top: 3px solid; }
  #sorting-networks .sn-key .sn-prediction::before { border-top-style: dashed; }
  #sorting-networks .sn-prediction { color: var(--sn-prediction); }
  #sorting-networks .sn-actual { color: var(--sn-actual); }
  #sorting-networks .sn-error { color: var(--sn-error); }
  #sorting-networks .lab-actions button { flex: 1; }
  #sorting-networks .lab-stats output { font-variant-numeric: tabular-nums; }
  @media (max-height: 720px), (max-width: 959px) {
    #sorting-networks figure { position: static; }
  }
</style>

<a class="skip-link" href="#sn-play">Skip to the sorting network</a>
<div class="sim-lab" id="sorting-networks">
  <aside>
    <details open>
      <summary>Random network</summary>
      <div class="lab-row">
        <label for="sn-n">Particles</label>
        <input type="number" min="2" max="4000" value="128" id="sn-n" required>
        <button id="sn-sample" aria-label="Sample a new sorting network" aria-keyshortcuts="s" class="primary">Sample</button>
      </div>
      <div class="lab-row" id="sn-work" hidden>
        <span id="sn-progress" role="status"></span>
        <button id="sn-cancel" aria-label="Cancel sampling" aria-keyshortcuts="Escape">Cancel</button>
      </div>
      <div class="lab-row">
        <label for="sn-speed">Playback speed</label>
        <select id="sn-speed">
          <option value="0.25">¼×</option>
          <option value="0.5">½×</option>
          <option value="1" selected>1×</option>
          <option value="2">2×</option>
        </select>
      </div>
      <div class="lab-actions">
        <button id="sn-prev" aria-label="Previous swap" aria-keyshortcuts="ArrowLeft">← Swap</button>
        <button id="sn-next" aria-label="Next swap" aria-keyshortcuts="ArrowRight">Swap →</button>
      </div>
    </details>
    <details open>
      <summary>Follow a particle</summary>
      <div class="lab-row">
        <label for="sn-particle">Label</label>
        <input type="range" min="1" max="128" value="32" id="sn-particle">
        <output for="sn-particle" id="sn-label"></output>
      </div>
      <div class="lab-row">
        <label for="sn-gain">Error scale</label>
        <select id="sn-gain">
          <option value="0">Fit to plot</option>
          <option value="1">1×</option>
          <option value="2">2×</option>
          <option value="4">4×</option>
          <option value="8">8×</option>
          <option value="16">16×</option>
          <option value="32">32×</option>
        </select>
      </div>
      <div class="lab-row">
        <label><input type="checkbox" id="sn-others" checked>Show other trajectories</label>
      </div>
      <p class="lab-note" id="sn-dense" hidden>Background paths are sampled at screen resolution. The selected path shows every swap.</p>
      <div class="lab-actions">
        <button id="sn-miss" aria-label="Jump to the largest miss in this network">Find largest miss</button>
      </div>
      <p class="lab-note">This finds the largest absolute error over all particles and all completed swaps.</p>
    </details>
    <div class="lab-stats">
      <div>Swaps completed <output id="sn-step"></output></div>
      <div class="sn-actual">Actual position <output id="sn-pos"></output></div>
      <div class="sn-prediction">Projection <output id="sn-proj"></output></div>
      <div class="sn-error">Actual − projection <output id="sn-residual"></output></div>
    </div>
    <div class="lab-actions">
      <button id="sn-png" aria-label="Download plots as PNG">Save PNG</button>
      <button id="sn-csv" aria-label="Download swap sequence as CSV">Swaps CSV</button>
    </div>
  </aside>
  <figure>
    <div class="sn-play">
      <button id="sn-play" class="primary" aria-label="Play" aria-keyshortcuts="p">Play</button>
      <input type="range" id="sn-time" min="0" aria-label="Time through the network">
      <output id="sn-clock" for="sn-time"></output>
      <button id="sn-half" aria-label="Pause halfway" aria-keyshortcuts="h">Halfway</button>
    </div>
    <div class="sn-key">
      <span class="sn-actual">Actual</span>
      <span class="sn-prediction">Projection</span>
    </div>
    <canvas id="sn-view" role="img" aria-label="Rotating disk, predicted and actual particle positions, trajectories and signed error. The particle slider and time controls select the same data."></canvas>
    <div id="sn-status" class="sr-only" role="status" aria-live="polite"></div>
    <figcaption>Pick a point in the disk or a path in the network. Use <kbd>P</kbd> to play or pause, <kbd>H</kbd> for halfway and <kbd>S</kbd> to sample.</figcaption>
  </figure>
</div>

Start with $n$ particles in order. Each swap exchanges two neighbors. Reversing the order takes at least $N=n(n-1)/2$ swaps, one for each pair. The simulation chooses uniformly among all sequences of this minimum length. It samples a staircase tableau by the [Greene–Nijenhuis–Wilf hook walk]({{ '/simulations/2025-07-07-hookwalk-tableau/' | relative_url }}) and applies the Edelman–Greene bijection.

**How much can you predict from just two snapshots?** Write $x$ for a particle’s initial position and $y$ for its position halfway through the network. Positions are centered and scaled by mapping rank $j$ to $(2j-1-n)/n$. Each swap moves the two particles linearly, so halfway makes sense even for odd $N$.

Place a point at horizontal coordinate $y$ and height $x$. Rotate it by $\pi t$ and read off its height. The dashed curve is this prediction,

$$
  x\cos(\pi t) + y\sin(\pi t), \qquad 0\le t\le 1.
$$

The prediction agrees exactly at the start, halfway and at the end. Try increasing $n$ with a fixed error scale. Omer Angel, Alexander Holroyd, Dan Romik and Bálint Virág [conjectured the sine curves](https://arxiv.org/abs/math/0609538). Duncan Dauvergne [proved](https://arxiv.org/abs/1802.08934) that even the largest deviation tends to zero in probability as $n$ grows.

<script src="{{ '/js/sorting-networks.js' | relative_url }}"></script>
