---
title: T-embeddings of the Aztec diamond with arbitrary weights
model: domino-tilings
author: 'Leonid Petrov'
code:
  - link: 'https://github.com/lenis2000/homepage/blob/master/_simulations/domino_tilings/2025-12-11-t-embedding-arbitrary-weights.md'
    txt: 'JavaScript implementation'
  - link: 'https://github.com/lenis2000/homepage/blob/master/_simulations/domino_tilings/2025-12-11-t-embedding-arbitrary-weights.cpp'
    txt: 'C++ source (WASM)'
  - link: 'https://github.com/lenis2000/homepage/blob/master/_simulations/domino_tilings/double-dimer-cli.cpp'
    txt: 'Standalone C++ CLI for faster domino shuffling'
a11y-description: "Interactive visualization of t-embeddings of the Aztec diamond with arbitrary user-specified edge weights. The t-embedding maps the planar graph to the complex plane preserving harmonicity, revealing the conformal structure of the tiling."
---

<details style="margin-bottom: 15px;">
  <summary style="cursor: pointer; font-weight: bold; padding: 5px; background: #fff8e8; border: 1px solid #d4a017;">About this simulation</summary>
  <div style="margin-top: 10px; padding: 15px; background: #fff; border: 1px solid #ddd; font-size: 14px; line-height: 1.6;">

<p>This simulation computes and visualizes <strong>perfect T-embeddings</strong> of the Aztec diamond graph with arbitrary edge weights. For the mathematical definitions and recurrence formulas, see the <em>"Perfect T-embeddings and their computation"</em> section below.</p>

<h5>Controls</h5>
<ul>
  <li><strong>n</strong>: Size of the Aztec diamond (number of domino rows). Values above 60 may take noticeable time.</li>
  <li><strong>Weights</strong>: Select a weight preset (see below for details).</li>
  <li><strong>Compute</strong>: Runs the T-embedding recurrence with the current parameters.</li>
</ul>

<h5>Weight Presets</h5>
<ol>
  <li><strong>Uniform</strong>: All edge weights equal 1 (the classical uniformly weighted Aztec diamond). Computation is faster because all coefficients are 1, so the folding phase is skipped.</li>
  <li><strong>i.i.d. random</strong>: Independent identically distributed random edge weights. Choose a distribution:
    <ul>
      <li><em>Uniform [a, b]</em>: Uniformly distributed on interval [a, b].</li>
      <li><em>Bernoulli (p, v₁, v₂)</em>: Weight = v₁ with probability p, otherwise v₂.</li>
      <li><em>Exponential (λ)</em>: Exponential distribution with rate λ.</li>
      <li><em>Pareto (α, x_min)</em>: Pareto distribution with shape α and scale x_min.</li>
      <li><em>Geometric (p)</em>: Geometric distribution with success probability p (integer-valued).</li>
    </ul>
  </li>
  <li><strong>Gamma i.i.d.</strong>: Edge weights drawn from the Gamma domino tiling model with constant shape parameters α and β.</li>
  <li><strong>Gamma 2×2 periodic</strong>: Same Gamma model, but the α and β shape parameters repeat with a 2×2 period in the black-face diagonal coordinates.</li>
  <li><strong>Layered (diagonal)</strong>: Diagonally layered weights where each diagonal (i + j = const) shares the same weight. Offers 6 regimes:
    <ul>
      <li><em>Regime 1 (Critical Scaling)</em>: Weights vary as Val1 + 2/√n or Val2 − 1/√n with given probabilities.</li>
      <li><em>Regime 2 (Rare Event Scaling)</em>: Weight = Val1 with probability 1/√n, otherwise Val2.</li>
      <li><em>Regime 3 (Bernoulli)</em>: Weight = Val1 (prob p₁) or Val2 (prob p₂). Default regime.</li>
      <li><em>Regime 4 (Deterministic Periodic)</em>: Alternates between w₁ and w₂ by diagonal.</li>
      <li><em>Regime 5 (Continuous Uniform)</em>: Weights uniform on [a, b], varying by diagonal.</li>
      <li><em>Regime 6 (Heavy Tails)</em>: Layer weights are Pareto-distributed; smaller α gives heavier tails.</li>
    </ul>
  </li>
  <li><strong>Layered (straight)</strong>: Horizontally layered weights where each row (y = const) shares the same weight. Same 6 regimes as diagonal layered, but layers run horizontally instead of along diagonals.</li>
  <li><strong>Periodic (k×l)</strong>: k-by-l periodic pattern of edge weights on black faces (α top, β right, γ left). Opens an editor to set individual weights.</li>
</ol>

<h5>Edge Weight Export/Import</h5>
<ul>
  <li><strong>↓ Export</strong>: Saves current edge weights to a JSON file for later use or sharing.</li>
  <li><strong>↑ Import</strong>: Loads edge weights from a previously saved JSON file, overriding the current weight preset.</li>
</ul>

<h5>Main Visualization</h5>
<ul>
  <li><strong>2D/3D toggle</strong>: Switch between 2D T-embedding view and 3D origami surface view.</li>
  <li><strong>V / E sliders</strong>: Adjust vertex size and edge thickness.</li>
  <li><strong>Origami checkbox</strong>: Show/hide the origami map overlay (2D mode only).</li>
  <li><strong>Zoom buttons</strong>: +, −, and reset (⟲) for zooming the canvas.</li>
  <li><strong>Mouse/touch controls</strong>:
    <ul>
      <li>2D: Drag to pan, scroll/pinch to zoom.</li>
      <li>3D: Drag to rotate, Cmd/Ctrl+drag to pan, scroll/pinch to zoom.</li>
    </ul>
  </li>
</ul>

<h5>T-embedding to T-graph interpolation</h5>
<p>The <strong>T + s·O</strong> slider in the T-graph section draws $\mathcal{T} + s\,\mathcal{O}$ for $s \in [0,1]$: $s=0$ is the T-embedding, $s=1$ is the T-graph. On each face $f$ of one bipartite class, $d\mathcal{O} = \eta_f^2\, d\overline{\mathcal{T}}$ along its edges with $|\eta_f| = 1$, so $\mathcal{T} + s\,\mathcal{O}$ moves $f$ by the real-linear map $z \mapsto z + s\,\eta_f^2 \bar z$. This map stretches the direction $\eta_f$ by $1+s$ and compresses the orthogonal direction by $1-s$, so at $s=1$ these faces degenerate into segments. <strong>Shade</strong> fills exactly these faces. The slider runs over $s \in [-1,1]$. At $s=-1$ the same faces degenerate again, now into segments in the direction $i\eta_f$, which gives the second T-graph $\mathcal{T} - \mathcal{O}$.</p>

<h5>Dimer Covering on T-Graph</h5>
<p>The <strong>Dimer covering</strong> button samples dimer configurations on an Aztec diamond of size N = n − 3, where n is the T-embedding order. The key correspondence is:</p>

<ul>
  <li><strong>T-graph faces</strong> (quadrilateral cells) correspond to <strong>Aztec diamond vertices</strong>.</li>
  <li>A <strong>domino</strong> covering two adjacent Aztec vertices corresponds to an edge connecting two adjacent T-graph face centers.</li>
  <li><strong>Face centers:</strong> Computed via circumcenter construction: pick a starting face, set its center to the circumcenter (equidistant from all vertices), then propagate to adjacent faces by reflecting across the shared T-embedding edge. This gives the dual graph embedding.</li>
</ul>

<p>Two view modes are available:</p>
<ul>
  <li><strong>Single</strong>: Shows one dimer configuration as edges between face centers.</li>
  <li><strong>Double (XOR)</strong>: Shows the symmetric difference of two independent dimer configurations, which forms disjoint closed loops.</li>
</ul>

<p><em>Note:</em> Boundary faces are not used. This is just a smaller-size sample (Aztec diamond of size N = n−3) placed onto only the interior quadrilateral faces, for illustration purposes.</p>

<h5>Dual Graph Embedding</h5>
<p>The <strong>Dual</strong> checkbox shows the dual graph of the T-embedding, with vertices at face centers and edges connecting adjacent faces. Two embedding modes are available:</p>
<ul>
  <li><strong>Proper embedding</strong> (default): Uses the reflection algorithm (Lemma 2.3 from [KLRR]). Starting from w₀ (shown in orange), face centers are computed by reflecting across shared T-embedding edges. The position of w₀ can be dragged or adjusted via offset controls.</li>
  <li><strong>Naive embedding</strong>: Uses approximate incenters of each face independently. For triangles, this is the true incenter (weighted by opposite edge lengths). For quadrilaterals, vertices are weighted by opposite diagonal lengths. This gives a simpler embedding that doesn't depend on a starting position.</li>
  <li><strong>Circle patterns</strong> (proper embedding only): Displays circumcircles at each T-embedding vertex. By the circle pattern property (Lemma 2.3 from CLR), all adjacent dual vertices lie on a single circle centered at that T-embedding vertex. Shown in gold.</li>
</ul>
<p>The <strong>V</strong> and <strong>E</strong> controls adjust vertex size and edge thickness for the dual graph independently of the T-embedding.</p>

<h5>3D Mode Options</h5>
<ul>
  <li><strong>Re(Origami) / Im(Origami), matched</strong>: Select which surface(s) to display. When both are shown, they are rendered together with depth sorting. The Im surface is transformed to match the Re surface at boundary corners.</li>
  <li><strong>Projection toggle (🎯)</strong>: Switch between orthographic and perspective projection.</li>
  <li><strong>Preset cycle (☀️)</strong>: Cycle through visual presets (lighting, colors).</li>
  <li><strong>Auto-rotate (🔄)</strong>: Enable continuous rotation animation.</li>
</ul>

<h5>Export Options</h5>
<ul>
  <li><strong>PDF</strong>: Vector export respecting all current overlays (T-embedding, origami, checkerboard, dual graph, circle patterns, dimer loops).</li>
  <li><strong>PNG</strong>: Raster image export with quality slider (1–100). Captures all visible overlays.</li>
  <li><strong>OBJ</strong>: 3D mesh export for external 3D viewers/software.</li>
  <li><strong>GIF</strong>: Animated GIF showing T-embeddings for a range of n values. Options:
    <ul>
      <li><em>n range</em>: Set starting and ending n (e.g., n=1..50).</li>
      <li><em>skip</em>: Export every k-th frame (e.g., skip=4 exports n=1,5,9,...).</li>
      <li><em>show n</em>: Toggle display of "n = X" label on each frame.</li>
    </ul>
    The GIF uses the currently selected weight preset and respects the Origami checkbox and V/E size sliders.
  </li>
</ul>

<h5>Random Domino Sampler</h5>
<p>The <strong>🎲 Sample</strong> button generates random domino tilings of the Aztec diamond using the domino shuffling algorithm with the currently selected edge weights.</p>
<ul>
  <li><strong>Size (N)</strong>: The Aztec diamond size (supports up to N = 1500).</li>
  <li><strong>Border</strong>: Gap between dominoes for visual clarity.</li>
  <li><strong>Double Dimer</strong>: When checked, samples two independent dimer configurations and displays their symmetric difference as colored loops. Dominoes shared by both configurations are hidden; the remaining dominoes form disjoint closed loops.</li>
  <li><strong>Min loop</strong>: Filter to show only loops of at least this length (useful for hiding short loops).</li>
</ul>
<p><em>Tip:</em> Press Enter in the Size or Border fields to quickly re-sample.</p>

<h5>Step-by-Step Visualization (n ≤ 15)</h5>
<p>For small n, explore the T-embedding recurrence level by level:</p>
<ul>
  <li><strong>Left panel (Aztec diamond graph)</strong>: Shows the weighted bipartite graph. Arrow buttons (« ← → ») navigate between steps of the domino shuffling / urban renewal. Toggle edge weights (E wts) and face weights (F wts). Click on vertices or edges for details.</li>
  <li><strong>Right panel (T-embedding)</strong>: Shows the T-embedding at level k. Buttons (← →) step through the recurrence. Toggle vertex labels with the Labels checkbox.</li>
</ul>

<h5>Mathematica Verification (n ≤ 15)</h5>
<p>For small n, this section provides:</p>
<ul>
  <li><strong>α/β parameters</strong>: The computed boundary parameters at each level.</li>
  <li><strong>T coordinates</strong>: The explicit T-embedding coordinates in Mathematica format.</li>
  <li><strong>XX Verification</strong>: Checks that each interior white vertex satisfies the face weight formula. Green = passed, red = numerical discrepancy.</li>
</ul>

<h5>T-embedding Performance Benchmark</h5>
<p>Measures computation time for n = 10 to 40 and fits a power law t(n) = c·n<sup>α</sup>. Uses the currently selected weight preset.</p>

  </div>
</details>

<details style="margin-bottom: 15px;">
  <summary style="cursor: pointer; font-weight: bold; padding: 5px; background: #f0f8ff; border: 1px solid #9cf;">Perfect T-embeddings and their computation</summary>
  <div style="margin-top: 10px; padding: 15px; background: #fff; border: 1px solid #ddd; font-size: 14px; line-height: 1.6;">

<p>The notion of a <em>t-embedding</em> (also known as a <em>Coulomb gauge</em>) was introduced in
<a href="https://arxiv.org/abs/1810.05616">[KLRR]</a> and further developed in
<a href="https://arxiv.org/abs/2001.11871">[CLR1]</a>, <a href="https://arxiv.org/abs/2109.06272">[CLR2]</a>.</p>

<h5>Definition (T-embedding)</h5>
<p>Let $\mathcal{G}$ be a weighted, finite, bipartite, planar graph with a marked outer face $f_{\mathrm{out}}$,
and let $\mathcal{G}^*$ denote its <em>augmented dual graph</em>. A <strong>t-embedding</strong> of $\mathcal{G}$ is an
embedding $\mathcal{T}: \mathcal{G}^* \to \mathbb{C}$ such that:</p>
<ol type="a">
  <li>$\mathcal{T}$ is a proper embedding: edges are non-degenerate straight segments, inner faces are convex and do not overlap;</li>
  <li><strong>Angle condition:</strong> For each inner vertex $v^*$ of $\mathcal{T}(\mathcal{G}^*)$, the sum of angles at corners corresponding to black faces equals $\pi$ (and similarly for white faces);</li>
  <li><strong>Weight condition:</strong> For each inner face $f$ of $\mathcal{G}$ with face weight $X_f$, if $v^*$ denotes the corresponding dual vertex with neighbors $v^*_1, \ldots, v^*_{2d}$ listed in counterclockwise order, then
    $$X_f = (-1)^{d+1} \prod_{k=1}^d \frac{\mathcal{T}(v^*) - \mathcal{T}(v^*_{2k-1})}{\mathcal{T}(v^*_{2k}) - \mathcal{T}(v^*)}.$$
  </li>
</ol>

<h5>Definition (Perfect T-embedding) <a href="https://arxiv.org/abs/2109.06272">[CLR2]</a></h5>
<p>A t-embedding $\mathcal{T}$ of a finite weighted planar bipartite graph $\mathcal{G}$ is called
<strong>perfect</strong> if the following additional boundary conditions are satisfied:</p>
<ol type="i">
  <li>The outer face of $\mathcal{T}(\mathcal{G}^*)$ is a <em>tangential polygon</em>, i.e., it admits an inscribed circle;</li>
  <li>For each outer vertex $v_k$ of $\mathcal{G}^*$, the edge connecting $v_k$ to its unique inner neighbor $v_{\mathrm{in},k}$ lies on the <em>angle bisector</em> of the corresponding corner of the tangential polygon. Equivalently, the line containing this edge passes through the center of the inscribed circle.</li>
</ol>

<h5>Definition (Face weight)</h5>
<p>Given edge weights $\chi$ on a bipartite graph $\mathcal{G}$, one can associate a <strong>face weight</strong> $X_{v^*}$ to each face of $\mathcal{G}$ by
$$X_{v^*}:=\prod_{s=1}^d\frac{\chi_{b_s w_s}}{\chi_{b_s w_{s+1}}},$$
where the face $v^*$ has degree $2d$ with vertices denoted by $w_1, b_1, \ldots , w_d, b_d$ in counterclockwise order (white vertices $w_i$, black vertices $b_i$, and $w_{d+1}:=w_1$).</p>

<h5>Recurrence algorithm for computing $\mathcal{T}_k$</h5>
<p>The T-embedding $\mathcal{T}$ of the Aztec diamond of size $n$ is computed iteratively as a sequence of embeddings $\mathcal{T}_0, \mathcal{T}_1, \ldots, \mathcal{T}_{n-2}$, where $\mathcal{T}_k$ has vertices at integer points $(i,j)$ with $|i|+|j| \leq k+1$.
This shuffling recurrence was first written down for the uniformly weighted Aztec diamond in <a href="https://arxiv.org/abs/2002.07540">[ChR]</a> (Proposition 2.4). The two-periodic case, and the extension to arbitrary edge weights implemented here, appear in <a href="https://arxiv.org/abs/2508.06697">[BR]</a> (Section 2.3 and Remark 2.9).</p>

<p><strong>Base case ($k=0$):</strong> The initial embedding $\mathcal{T}_0$ has 5 vertices:</p>
$$\mathcal{T}_0(0,0) = 0, \quad \mathcal{T}_0(\pm 1, 0) = \pm 1, \quad \mathcal{T}_0(0, \pm 1) = \pm \frac{i}{\sqrt{X_{\mathrm{root}}}}$$
<p>where $X_{\mathrm{root}}$ is the face weight of the central (root) face.</p>

<p><strong>Recurrence ($k \geq 1$):</strong> Given $\mathcal{T}_{k-1}$, compute $\mathcal{T}_k$ using the following rules:</p>

<ol>
<li><strong>External corners</strong> (vertices at distance $k+1$ from origin, on axes):
$$\mathcal{T}_k(\pm(k+1), 0) = \mathcal{T}_{k-1}(\pm k, 0), \qquad \mathcal{T}_k(0, \pm(k+1)) = \mathcal{T}_{k-1}(0, \pm k)$$
</li>

<li><strong>Alpha vertices</strong> (on-axis boundary, $|i|+|j|=k$, either $i=0$ or $j=0$):

<em>Right</em> (swapped): $(\alpha \cdot \text{outer} + \text{inner})/(\alpha + 1)$
$$\mathcal{T}_k(k, 0) = \frac{\alpha_R \cdot \mathcal{T}_{k-1}(k, 0) + \mathcal{T}_{k-1}(k-1, 0)}{\alpha_R + 1}$$

<em>Left, Top, Bottom</em>: $(\text{outer} + \alpha \cdot \text{inner})/(\alpha + 1)$
$$\mathcal{T}_k(-k, 0) = \frac{\mathcal{T}_{k-1}(-k, 0) + \alpha_L \cdot \mathcal{T}_{k-1}(-(k-1), 0)}{\alpha_L + 1}$$
$$\mathcal{T}_k(0, k) = \frac{\mathcal{T}_{k-1}(0, k) + \alpha_T \cdot \mathcal{T}_{k-1}(0, k-1)}{\alpha_T + 1}$$
$$\mathcal{T}_k(0, -k) = \frac{\mathcal{T}_{k-1}(0, -k) + \alpha_B \cdot \mathcal{T}_{k-1}(0, -(k-1))}{\alpha_B + 1}$$
</li>

<li><strong>Beta vertices</strong> (off-axis boundary, $|i|+|j|=k$, $i \neq 0$ and $j \neq 0$). For $1 \leq m \leq k-1$:

<em>Upper-right quadrant</em> $(i,j) = (m, k-m)$: $(\text{left} + \beta \cdot \text{down})/(\beta + 1)$
$$\mathcal{T}_k(m, k-m) = \frac{\mathcal{T}_{k-1}(m-1, k-m) + \beta_{m,k-m} \cdot \mathcal{T}_{k-1}(m, k-m-1)}{\beta_{m,k-m} + 1}$$

<em>Lower-right quadrant</em> $(i,j) = (m, -(k-m))$: $(\text{left} + \beta \cdot \text{up})/(\beta + 1)$
$$\mathcal{T}_k(m, -(k-m)) = \frac{\mathcal{T}_{k-1}(m-1, -(k-m)) + \beta_{m,-(k-m)} \cdot \mathcal{T}_{k-1}(m, -(k-m)+1)}{\beta_{m,-(k-m)} + 1}$$

<em>Upper-left quadrant</em> $(i,j) = (-m, k-m)$: $(\text{right} + \beta \cdot \text{down})/(\beta + 1)$
$$\mathcal{T}_k(-m, k-m) = \frac{\mathcal{T}_{k-1}(-m+1, k-m) + \beta_{-m,k-m} \cdot \mathcal{T}_{k-1}(-m, k-m-1)}{\beta_{-m,k-m} + 1}$$

<em>Lower-left quadrant</em> $(i,j) = (-m, -(k-m))$: $(\beta \cdot \text{up} + \text{right})/(\beta + 1)$
$$\mathcal{T}_k(-m, -(k-m)) = \frac{\beta_{-m,-(k-m)} \cdot \mathcal{T}_{k-1}(-m, -(k-m)+1) + \mathcal{T}_{k-1}(-m+1, -(k-m))}{\beta_{-m,-(k-m)} + 1}$$
</li>

<li><strong>Interior pass-through</strong> ($|i|+|j| < k$, $i+j+k$ even):
$$\mathcal{T}_k(i,j) = \mathcal{T}_{k-1}(i,j)$$
</li>

<li><strong>Interior recurrence</strong> ($|i|+|j| < k$, $i+j+k$ odd):
$$\mathcal{T}_k(i,j) = \frac{\gamma_{i,j}(\mathcal{T}_k(i-1,j) + \mathcal{T}_k(i+1,j)) + (\mathcal{T}_k(i,j-1) + \mathcal{T}_k(i,j+1))}{\gamma_{i,j} + 1} - \mathcal{T}_{k-1}(i,j)$$
where $\gamma_{i,j}$ is the face weight at position $(i,j)$. Note: $\gamma$ multiplies the horizontal (left/right) neighbors.
</li>
</ol>

<h5>Classification of weights: α, β, γ</h5>

<p>Given an Aztec diamond with arbitrary edge weights, the T-embedding recurrence uses three types of weights classified by their position in the reduced graph at each level $k$:</p>

<ul>
<li><strong>α (alpha) weights</strong> — <em>On-axis boundary weights</em>: These correspond to faces at positions $(i,j)$ where $|i|+|j| = k$ and either $i=0$ or $j=0$. That is, the four cardinal positions:
$$\alpha_R \leftrightarrow (k, 0), \quad \alpha_L \leftrightarrow (-k, 0), \quad \alpha_T \leftrightarrow (0, k), \quad \alpha_B \leftrightarrow (0, -k).$$
</li>

<li><strong>β (beta) weights</strong> — <em>Off-axis boundary weights</em>: These correspond to faces at positions $(i,j)$ where $|i|+|j| = k$ with $i \neq 0$ and $j \neq 0$. These are the diagonal boundary positions:
$$\beta_{m, k-m} \text{ for } 1 \leq m \leq k-1 \text{ in each quadrant.}$$
</li>

<li><strong>γ (gamma) weights</strong> — <em>Interior weights</em>: These correspond to faces at positions $(i,j)$ where $|i|+|j| \leq k-1$. These are the interior face weights of the reduced graph.
</li>
</ul>

<h5>Extraction from double edges</h5>

<p>The α and β weights are extracted during the <em>urban renewal</em> and <em>double edge combination</em> steps of the Aztec diamond graph reduction. After performing:</p>
<ol>
<li>Gauge transformations (to equalize edges along the boundary)</li>
<li>Degree-2 vertex removal and edge contraction</li>
<li>Urban renewal on the 4-valent faces</li>
</ol>

<p>the graph develops <em>double edges</em> (pairs of edges connecting the same two vertices). The α and β weights are then computed as ratios of these double edge weights:</p>

$$\alpha = \frac{w_{\text{black} \to \text{white}}}{w_{\text{white} \to \text{black}}}$$

<p>where:</p>
<ul>
<li><strong>Alpha edges</strong>: Double edges where <em>both</em> endpoints lie on the boundary (at maximal distance from the origin).</li>
<li><strong>Beta edges</strong>: Double edges where <em>exactly one</em> endpoint lies on the boundary and one is interior.</li>
</ul>

<p>The γ weights are simply the face weights at interior positions, stored during the reduction process.</p>

<h5>Edge Weight Distributions</h5>

<p>This simulation supports several edge weight distributions:</p>

<p><strong>IID Distributions:</strong> Each edge weight drawn independently from:</p>
<ul>
  <li><em>Uniform [a, b]</em>: $w \sim \mathrm{Uniform}(a, b)$.</li>
  <li><em>Bernoulli</em>: $w = v_1$ with prob. $p$, else $w = v_2$.</li>
  <li><em>Exponential</em>: $w \sim \mathrm{Exp}(1)$. (Other rates only scale weights, which doesn't affect T-embeddings.)</li>
  <li><em>Pareto (α, x_min)</em>: $w = x_{\min} \cdot U^{-1/\alpha}$ where $U \sim \mathrm{Uniform}(0,1)$. Heavy-tailed distribution.</li>
  <li><em>Geometric (p)</em>: $w \sim \mathrm{Geom}(p)$ with support $\{1, 2, 3, \ldots\}$. Mean = $1/p$.</li>
</ul>

<p><strong>Gamma Distribution</strong> <a href="https://arxiv.org/abs/2512.03033">[Duits–Van Peski]</a>:
The top edge of each black face has weight $\sim \Gamma(\alpha, 1)$; the right edge of each black face has weight $\sim \Gamma(\beta, 1)$; all other edges have weight $1$. The 2×2 periodic preset replaces the constants $\alpha,\beta$ by shape matrices $\alpha_{ij},\beta_{ij}$ repeated periodically in the black-face diagonal coordinates.</p>

<p><strong>Layered Weights</strong> (diagonal: <a href="https://arxiv.org/abs/2507.08560">[Bufetov–Petrov–Zografos]</a>; straight: <a href="https://arxiv.org/abs/2507.11964">[Moulard–Toninelli]</a>):
Weight depends on layer index (diagonal $i+j$ or row $y$). Six regimes:</p>
<ul>
  <li><em>Regime 1 (Critical Scaling)</em>: $w = v_1 + 2/\sqrt{n}$ with prob. $p_1$, else $w = v_2 - 1/\sqrt{n}$.</li>
  <li><em>Regime 2 (Rare Event)</em>: $w = v_1$ with prob. $1/\sqrt{n}$, else $w = v_2$.</li>
  <li><em>Regime 3 (Bernoulli)</em>: $w = v_1$ with prob. $p_1$, else $w = v_2$.</li>
  <li><em>Regime 4 (Deterministic)</em>: $w = w_1, w_2, w_1, w_2, \ldots$ alternating by layer.</li>
  <li><em>Regime 5 (Uniform)</em>: $w \sim \mathrm{Uniform}(a, b)$ drawn independently for each layer.</li>
  <li><em>Regime 6 (Heavy Tails)</em>: $w = x_{\min} U^{-1/\alpha}$ independently for each layer; smaller α gives heavier tails.</li>
</ul>

<p><strong>Periodic (k×l)</strong>: The top (α), right (β), and left (γ) edges of each black face carry weights from $k \times l$ matrices repeated periodically in diagonal coordinates (bottom edges have weight 1), set via an interactive editor; the resulting face weights are periodic with the same period.</p>

<h5>3D Visualization: Origami Map</h5>
<p>The <strong>origami map</strong> $\mathcal{O}$ is a companion to the T-embedding. Together, $\mathcal{T}$ and $\mathcal{O}$ define a <strong>t-surface</strong>
$\bigl(\mathrm{Re}(\mathcal{T}), \mathrm{Im}(\mathcal{T}), \mathrm{Re}(\mathcal{O}), \mathrm{Im}(\mathcal{O})\bigr)$
in the Minkowski space $\mathbb{R}^{2,2}$. For uniform weights, the limiting surface lies in $\mathbb{R}^{2,1}$ [ChR]; for periodic weights with gas regions, it converges to a <em>space-like maximal surface</em> in $\mathbb{R}^{2,2}$ not contained in any $\mathbb{R}^{2,1}$ [BNR].
The scaling limit for arbitrary (non-periodic) weights remains an open question.</p>

<p>The <strong>3D view</strong> shows a projection: the T-embedding as the $(x,y)$ base and $\mathrm{Re}(\mathcal{O})$ as height $z$.</p>

<p><strong>Im(Origami), matched:</strong> The imaginary part $\mathrm{Im}(\mathcal{O})$ gives a second height function, but with different boundary conditions than $\mathrm{Re}(\mathcal{O})$.
To compare them, we apply a linear transformation $z = a \cdot \mathrm{Im}(\mathcal{O}) + b$
where the scale $a$ and offset $b$ are chosen via least squares to match $\mathrm{Re}(\mathcal{O})$ at the four external corners.
This "matched" Im surface can be overlaid with Re to visualize how the two components relate.</p>

<h5>References</h5>
<ul style="font-size: 13px;">
  <li><strong>[BNR]</strong> T. Berggren, M. Nicoletti, M. Russkikh. <em>Perfect t-embeddings of doubly periodic Aztec diamonds.</em> <a href="https://arxiv.org/abs/2508.04938">arXiv:2508.04938</a> (2025).</li>
  <li><strong>[BR]</strong> T. Berggren, M. Russkikh. <em>Perfect t-embeddings and the octahedron equation of the two-periodic Aztec diamond.</em> Ann. Inst. Henri Poincaré D (2025). <a href="https://arxiv.org/abs/2508.06697">arXiv:2508.06697</a>.</li>
  <li><strong>[ChR]</strong> D. Chelkak, S. Ramassamy. <em>Fluctuations in the Aztec diamonds via a space-like maximal surface in Minkowski 3-space.</em> Confluentes Math. 16:1–17 (2024). <a href="https://arxiv.org/abs/2002.07540">arXiv:2002.07540</a>.</li>
  <li><strong>[CLR2]</strong> D. Chelkak, B. Laslier, M. Russkikh. <em>Bipartite dimer model: perfect t-embeddings and Lorentz-minimal surfaces.</em> <a href="https://arxiv.org/abs/2109.06272">arXiv:2109.06272</a> (2021).</li>
  <li><strong>[CLR1]</strong> D. Chelkak, B. Laslier, M. Russkikh. <em>Dimer model and holomorphic functions on t-embeddings of planar graphs.</em> Proc. Lond. Math. Soc. 126(5):1656–1739 (2023). <a href="https://arxiv.org/abs/2001.11871">arXiv:2001.11871</a>.</li>
  <li><strong>[KLRR]</strong> R. Kenyon, W. Y. Lam, S. Ramassamy, M. Russkikh. <em>Dimers and circle patterns.</em> Ann. Sci. Éc. Norm. Supér. 55(3):863–901 (2022). <a href="https://arxiv.org/abs/1810.05616">arXiv:1810.05616</a>.</li>
</ul>

  </div>
</details>

<!-- ========== MAIN PARAMETERS ========== -->
<div style="margin-bottom: 15px; padding: 12px; background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 4px;">
  <div style="font-weight: bold; margin-bottom: 10px; font-size: 14px;">⚙️ Configuration</div>

  <div style="display: flex; flex-wrap: wrap; gap: 15px; align-items: center; margin-bottom: 12px;">
    <label style="display: flex; align-items: center; gap: 6px;">
      <strong>Size (n):</strong>
      <input id="n-input" type="number" value="6" min="1" max="1500" style="width: 70px;" aria-label="Aztec diamond size">
    </label>

    <label style="display: flex; align-items: center; gap: 6px;">
      <strong>Weight Type:</strong>
      <select id="weight-preset-select" style="min-width: 140px;" aria-label="Weight type selection">
        <option value="all-ones">All 1's (Uniform)</option>
        <option value="random-iid" selected>Random IID</option>
        <option value="random-layered">Random Layered (diagonal)</option>
        <option value="random-straight-layered">Random Layered (straight)</option>
        <option value="random-gamma">Random Gamma</option>
        <option value="gamma-periodic-2x2">Gamma 2×2 Periodic</option>
        <option value="periodic">k × l Periodic</option>
      </select>
    </label>

    <!-- Periodic params (inline) -->
    <span id="periodic-params" style="display: none;">
      <label style="margin-right: 8px;">k: <input id="periodic-k" type="number" value="2" min="1" max="5" style="width: 50px;" aria-label="Periodic pattern width"></label>
      <label>l: <input id="periodic-l" type="number" value="2" min="1" max="5" style="width: 50px;" aria-label="Periodic pattern height"></label>
    </span>

    <!-- Export/Import edge weights -->
    <button id="export-weights-btn"
            style="padding: 6px 12px; font-size: 13px; font-weight: 600; background: transparent; color: #232D4B; border: 1.5px solid #232D4B; border-radius: 4px; cursor: pointer; margin-left: auto;"
            aria-label="Export edge weights to JSON">
      ↓ Export
    </button>
    <button id="import-weights-btn"
            style="padding: 6px 12px; font-size: 13px; font-weight: 600; background: transparent; color: #232D4B; border: 1.5px solid #232D4B; border-radius: 4px; cursor: pointer; margin-left: 8px;"
            aria-label="Import edge weights from JSON">
      ↑ Import
    </button>
    <input type="file" id="import-weights-file" accept=".json" style="display: none;">

    <button id="compute-btn"
            style="padding: 10px 24px; font-size: 15px; font-weight: bold; background: #E57200; color: white; border: none; border-radius: 4px; cursor: pointer; margin-left: 12px;"
            aria-label="Compute T-embedding with current parameters">
      ▶ Compute
    </button>
    <span id="time-estimate" style="margin-left: 12px; font-size: 13px; color: #666; align-self: center;"></span>
  </div>

  <div id="compute-time" style="margin-bottom: 8px; color: #E57200; font-weight: 500; min-height: 20px;" role="status" aria-live="polite"></div>
</div>

<!-- Random IID params panel -->
<div id="iid-params" style="display: block; margin-bottom: 12px; padding: 12px; border: 1px solid #232D4B; border-left-width: 4px; background: #f8f9fa; border-radius: 4px;">
  <div style="margin-bottom: 10px; font-weight: bold; font-size: 14px;">📊 IID Distribution</div>

  <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 10px;">
    <label style="display: flex; align-items: center; gap: 6px;">
      <strong>Distribution:</strong>
      <select id="iid-distribution-select" style="min-width: 140px;" aria-label="Select IID distribution type">
        <option value="uniform" selected>Uniform [a, b]</option>
        <option value="bernoulli">Bernoulli (p, v₁, v₂)</option>
        <option value="exponential">Exponential (1)</option>
        <option value="pareto">Pareto (α, x_min)</option>
        <option value="geometric">Geometric (p), X≥1</option>
      </select>
    </label>
    <label style="display: flex; align-items: center; gap: 6px;">
      <strong>Seed:</strong>
      <input id="random-seed" type="number" value="42" style="width: 70px;" aria-label="Random seed for IID weights">
    </label>
  </div>

  <!-- Uniform distribution params -->
  <div id="iid-uniform-params" style="padding: 8px; background: #fff; border: 1px solid #dee2e6; border-radius: 4px;">
    <div style="font-size: 12px; color: #666; margin-bottom: 6px;">Each edge weight ~ Uniform[a, b]</div>
    <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center;">
      <label style="display: flex; align-items: center; gap: 4px;">
        <span>a:</span>
        <input type="number" id="iid-min" value="0.5" step="0.1" min="0.001" style="width: 70px;" aria-label="Uniform distribution minimum">
      </label>
      <label style="display: flex; align-items: center; gap: 4px;">
        <span>b:</span>
        <input type="number" id="iid-max" value="2.0" step="0.1" min="0.001" style="width: 70px;" aria-label="Uniform distribution maximum">
      </label>
    </div>
  </div>

  <!-- Exponential distribution params -->
  <div id="iid-exponential-params" style="display: none; padding: 8px; background: #fff; border: 1px solid #dee2e6; border-radius: 4px;">
    <div style="font-size: 12px; color: #666;">Each edge weight ~ Exp(1). Mean = 1</div>
    <div style="font-size: 11px; color: #999; margin-top: 4px;">(General Exp(λ) only scales weights, which doesn't affect T-embeddings)</div>
  </div>

  <!-- Pareto distribution params -->
  <div id="iid-pareto-params" style="display: none; padding: 8px; background: #fff; border: 1px solid #dee2e6; border-radius: 4px;">
    <div style="font-size: 12px; color: #666; margin-bottom: 6px;">Each edge weight ~ Pareto(α, x_min). Heavy tail.</div>
    <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center;">
      <label style="display: flex; align-items: center; gap: 4px;">
        <span>α:</span>
        <input type="number" id="iid-pareto-alpha" value="2.0" step="0.1" min="0.1" style="width: 70px;" aria-label="Pareto shape parameter">
      </label>
      <label style="display: flex; align-items: center; gap: 4px;">
        <span>x_min:</span>
        <input type="number" id="iid-pareto-xmin" value="1.0" step="0.1" min="0.01" style="width: 70px;" aria-label="Pareto scale parameter">
      </label>
    </div>
  </div>

  <!-- Geometric distribution params -->
  <div id="iid-geometric-params" style="display: none; padding: 8px; background: #fff; border: 1px solid #dee2e6; border-radius: 4px;">
    <div style="font-size: 12px; color: #666; margin-bottom: 6px;">Each edge weight ~ Geometric(p), X ≥ 1. Mean = 1/p</div>
    <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center;">
      <label style="display: flex; align-items: center; gap: 4px;">
        <span>p:</span>
        <input type="number" id="iid-geom-p" value="0.5" step="0.05" min="0.01" max="0.99" style="width: 70px;" aria-label="Geometric distribution probability">
      </label>
    </div>
  </div>

  <!-- Bernoulli distribution params -->
  <div id="iid-bernoulli-params" style="display: none; padding: 8px; background: #fff; border: 1px solid #dee2e6; border-radius: 4px;">
    <div style="font-size: 12px; color: #666; margin-bottom: 6px;">Weight = v₁ with prob p, else v₂</div>
    <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center;">
      <label style="display: flex; align-items: center; gap: 4px;">
        <span>p:</span>
        <input type="number" id="iid-bernoulli-p" value="0.5" step="0.1" min="0" max="1" style="width: 70px;" aria-label="Bernoulli probability">
      </label>
      <label style="display: flex; align-items: center; gap: 4px;">
        <span>v₁:</span>
        <input type="number" id="iid-bernoulli-v1" value="0.5" step="0.1" min="0.001" style="width: 70px;" aria-label="Bernoulli value 1">
      </label>
      <label style="display: flex; align-items: center; gap: 4px;">
        <span>v₂:</span>
        <input type="number" id="iid-bernoulli-v2" value="2.0" step="0.1" min="0.001" style="width: 70px;" aria-label="Bernoulli value 2">
      </label>
    </div>
  </div>
</div>

<!-- Random Gamma params panel -->
<div id="gamma-params" style="display: none; margin-bottom: 12px; padding: 12px; border: 1px solid #E57200; border-left-width: 4px; background: #f8f9fa; border-radius: 4px;">
  <div style="margin-bottom: 10px; font-weight: bold; font-size: 14px;">
    📈 Gamma Distribution
    <span style="font-weight: normal; font-size: 0.85em; color: #666;">(Duits, Van Peski <a href="https://arxiv.org/abs/2512.03033" target="_blank">[arXiv:2512.03033]<span class="sr-only"> (opens in new tab)</span></a>)</span>
  </div>

  <div style="padding: 8px; background: #fff; border: 1px solid #dee2e6; border-radius: 4px;">
    <div style="font-size: 12px; color: #666; margin-bottom: 8px;">α edges (top of black faces) ~ Γ(α, 1), β edges (right of black faces) ~ Γ(β, 1)</div>
    <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center;">
      <label style="display: flex; align-items: center; gap: 4px;">
        <span>α:</span>
        <input id="gamma-alpha" type="number" value="0.2" min="0.01" max="50" step="0.01" style="width: 70px;" aria-label="Gamma alpha parameter">
      </label>
      <label style="display: flex; align-items: center; gap: 4px;">
        <span>β:</span>
        <input id="gamma-beta" type="number" value="0.25" min="0.01" max="50" step="0.01" style="width: 70px;" aria-label="Gamma beta parameter">
      </label>
      <label style="display: flex; align-items: center; gap: 6px;">
        <strong>Seed:</strong>
        <input id="gamma-seed" type="number" value="42" style="width: 70px;" aria-label="Random seed for Gamma weights">
      </label>
    </div>
  </div>
</div>

<!-- Random Gamma 2x2 Periodic params panel -->
<div id="gamma-periodic-params" style="display: none; margin-bottom: 12px; padding: 12px; border: 1px solid #E57200; border-left-width: 4px; background: #f8f9fa; border-radius: 4px;">
  <div style="margin-bottom: 10px; font-weight: bold; font-size: 14px;">
    📈 Gamma 2×2 Periodic
    <span style="font-weight: normal; font-size: 0.85em; color: #666;">shape parameters for the Gamma domino tiling model</span>
  </div>

  <div style="padding: 8px; background: #fff; border: 1px solid #dee2e6; border-radius: 4px;">
    <div style="font-size: 12px; color: #666; margin-bottom: 8px;">α edges use Γ(α<sub>ij</sub>, 1), β edges use Γ(β<sub>ij</sub>, 1), with (i,j) repeated periodically modulo 2 in diagonal coordinates.</div>
    <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 10px;">
      <label style="display: flex; align-items: center; gap: 6px;">
        <strong>Seed:</strong>
        <input id="gamma-periodic-seed" type="number" value="42" style="width: 70px;" aria-label="Random seed for periodic Gamma weights">
      </label>
    </div>

    <div style="display: flex; flex-wrap: wrap; gap: 18px; align-items: flex-start;">
      <div style="padding: 8px; background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 4px;">
        <div style="font-weight: bold; margin-bottom: 6px; font-size: 12px;">α shape matrix</div>
        <div style="display: grid; grid-template-columns: repeat(2, 62px); gap: 4px;">
          <input id="gamma-periodic-alpha-0-0" type="number" value="0.20" min="0.01" max="50" step="0.01" style="width: 58px;" aria-label="Periodic Gamma alpha 0 0">
          <input id="gamma-periodic-alpha-0-1" type="number" value="0.60" min="0.01" max="50" step="0.01" style="width: 58px;" aria-label="Periodic Gamma alpha 0 1">
          <input id="gamma-periodic-alpha-1-0" type="number" value="1.20" min="0.01" max="50" step="0.01" style="width: 58px;" aria-label="Periodic Gamma alpha 1 0">
          <input id="gamma-periodic-alpha-1-1" type="number" value="0.35" min="0.01" max="50" step="0.01" style="width: 58px;" aria-label="Periodic Gamma alpha 1 1">
        </div>
      </div>

      <div style="padding: 8px; background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 4px;">
        <div style="font-weight: bold; margin-bottom: 6px; font-size: 12px;">β shape matrix</div>
        <div style="display: grid; grid-template-columns: repeat(2, 62px); gap: 4px;">
          <input id="gamma-periodic-beta-0-0" type="number" value="0.25" min="0.01" max="50" step="0.01" style="width: 58px;" aria-label="Periodic Gamma beta 0 0">
          <input id="gamma-periodic-beta-0-1" type="number" value="1.00" min="0.01" max="50" step="0.01" style="width: 58px;" aria-label="Periodic Gamma beta 0 1">
          <input id="gamma-periodic-beta-1-0" type="number" value="0.50" min="0.01" max="50" step="0.01" style="width: 58px;" aria-label="Periodic Gamma beta 1 0">
          <input id="gamma-periodic-beta-1-1" type="number" value="1.50" min="0.01" max="50" step="0.01" style="width: 58px;" aria-label="Periodic Gamma beta 1 1">
        </div>
      </div>
    </div>
  </div>
</div>

<!-- Random Layered params panel -->
<div id="layered-params" style="display: none; margin-bottom: 12px; padding: 12px; border: 1px solid #2A69A6; border-left-width: 4px; background: #f8f9fa; border-radius: 4px;">
  <div style="margin-bottom: 10px; font-weight: bold; font-size: 14px;">
    📶 Layered Weight Regime
    <span style="font-weight: normal; font-size: 0.85em; color: #666;">(Bufetov, Petrov, Zografos <a href="https://arxiv.org/abs/2507.08560" target="_blank">[arXiv:2507.08560]<span class="sr-only"> (opens in new tab)</span></a>)</span>
  </div>

  <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 10px;">
    <label style="display: flex; align-items: center; gap: 6px;">
      <strong>Seed:</strong>
      <input id="layered-seed" type="number" value="42" style="width: 70px;" aria-label="Random seed for layered weights">
    </label>
  </div>

  <div style="padding: 8px; background: #fff; border: 1px solid #dee2e6; border-radius: 4px;">
    <!-- Regime 1 -->
    <div style="margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #eee;">
      <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
        <input type="radio" id="layered-regime1" name="layered-regime" value="1" aria-label="Select Regime 1">
        <strong>Regime 1: Critical Scaling</strong>
      </label>
      <div id="layered-regime1-params" style="display: none; margin-top: 8px; margin-left: 24px; padding: 8px; background: #f8f9fa; border-radius: 4px;">
        <div style="font-size: 12px; color: #666; margin-bottom: 6px;">Weight = Val1 + 2/√n (prob p₁) or Val2 - 1/√n (prob p₂)</div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <label style="display: flex; align-items: center; gap: 4px;">Val1: <input type="number" id="layered1-val1" value="1" step="0.1" style="width: 60px;" aria-label="Value 1"></label>
          <label style="display: flex; align-items: center; gap: 4px;">Val2: <input type="number" id="layered1-val2" value="1" step="0.1" style="width: 60px;" aria-label="Value 2"></label>
          <label style="display: flex; align-items: center; gap: 4px;">p₁: <input type="number" id="layered1-prob1" value="0.5" step="0.1" min="0" max="1" style="width: 60px;" aria-label="Probability 1"></label>
          <label style="display: flex; align-items: center; gap: 4px;">p₂: <input type="number" id="layered1-prob2" value="0.5" step="0.1" min="0" max="1" style="width: 60px;" aria-label="Probability 2"></label>
        </div>
      </div>
    </div>

    <!-- Regime 2 -->
    <div style="margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #eee;">
      <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
        <input type="radio" id="layered-regime2" name="layered-regime" value="2" aria-label="Select Regime 2">
        <strong>Regime 2: Rare Event Scaling</strong>
      </label>
      <div id="layered-regime2-params" style="display: none; margin-top: 8px; margin-left: 24px; padding: 8px; background: #f8f9fa; border-radius: 4px;">
        <div style="font-size: 12px; color: #666; margin-bottom: 6px;">Weight = Val1 (prob 1/√n) or Val2 (prob (√n-1)/√n)</div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <label style="display: flex; align-items: center; gap: 4px;">Val1: <input type="number" id="layered2-val1" value="2" step="0.1" style="width: 60px;" aria-label="Value 1"></label>
          <label style="display: flex; align-items: center; gap: 4px;">Val2: <input type="number" id="layered2-val2" value="1" step="0.1" style="width: 60px;" aria-label="Value 2"></label>
        </div>
      </div>
    </div>

    <!-- Regime 3 (default) -->
    <div style="margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #eee;">
      <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
        <input type="radio" id="layered-regime3" name="layered-regime" value="3" checked aria-label="Select Regime 3">
        <strong>Regime 3: Bernoulli (Default)</strong>
      </label>
      <div id="layered-regime3-params" style="display: block; margin-top: 8px; margin-left: 24px; padding: 8px; background: #f8f9fa; border-radius: 4px;">
        <div style="font-size: 12px; color: #666; margin-bottom: 6px;">Weight = Val1 (prob p₁) or Val2 (prob p₂)</div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <label style="display: flex; align-items: center; gap: 4px;">Val1: <input type="number" id="layered3-val1" value="2" step="0.1" style="width: 60px;" aria-label="Value 1"></label>
          <label style="display: flex; align-items: center; gap: 4px;">Val2: <input type="number" id="layered3-val2" value="0.5" step="0.1" style="width: 60px;" aria-label="Value 2"></label>
          <label style="display: flex; align-items: center; gap: 4px;">p₁: <input type="number" id="layered3-prob1" value="0.5" step="0.1" min="0" max="1" style="width: 60px;" aria-label="Probability 1"></label>
          <label style="display: flex; align-items: center; gap: 4px;">p₂: <input type="number" id="layered3-prob2" value="0.5" step="0.1" min="0" max="1" style="width: 60px;" aria-label="Probability 2"></label>
        </div>
      </div>
    </div>

    <!-- Regime 4 -->
    <div style="margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #eee;">
      <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
        <input type="radio" id="layered-regime4" name="layered-regime" value="4" aria-label="Select Regime 4">
        <strong>Regime 4: Deterministic Periodic</strong>
      </label>
      <div id="layered-regime4-params" style="display: none; margin-top: 8px; margin-left: 24px; padding: 8px; background: #f8f9fa; border-radius: 4px;">
        <div style="font-size: 12px; color: #666; margin-bottom: 6px;">Pattern: w₁, w₂, w₁, w₂, ... by diagonal</div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <label style="display: flex; align-items: center; gap: 4px;">w₁: <input type="number" id="layered4-w1" value="2" step="0.1" style="width: 60px;" aria-label="Weight 1"></label>
          <label style="display: flex; align-items: center; gap: 4px;">w₂: <input type="number" id="layered4-w2" value="0.5" step="0.1" style="width: 60px;" aria-label="Weight 2"></label>
        </div>
      </div>
    </div>

    <!-- Regime 5 -->
    <div style="margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #eee;">
      <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
        <input type="radio" id="layered-regime5" name="layered-regime" value="5" aria-label="Select Regime 5">
        <strong>Regime 5: Continuous Uniform [a,b]</strong>
      </label>
      <div id="layered-regime5-params" style="display: none; margin-top: 8px; margin-left: 24px; padding: 8px; background: #f8f9fa; border-radius: 4px;">
        <div style="font-size: 12px; color: #666; margin-bottom: 6px;">Weight ~ Uniform[a, b]</div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <label style="display: flex; align-items: center; gap: 4px;">a: <input type="number" id="layered5-min" value="0.5" step="0.1" style="width: 60px;" aria-label="Minimum value"></label>
          <label style="display: flex; align-items: center; gap: 4px;">b: <input type="number" id="layered5-max" value="2.0" step="0.1" style="width: 60px;" aria-label="Maximum value"></label>
        </div>
      </div>
    </div>

    <!-- Regime 6 -->
    <div>
      <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
        <input type="radio" id="layered-regime6" name="layered-regime" value="6" aria-label="Select Regime 6">
        <strong>Regime 6: Heavy Tails (Pareto)</strong>
      </label>
      <div id="layered-regime6-params" style="display: none; margin-top: 8px; margin-left: 24px; padding: 8px; background: #f8f9fa; border-radius: 4px;">
        <div style="font-size: 12px; color: #666; margin-bottom: 6px;">Layer weight ~ Pareto(α, x_min), drawn independently for each diagonal. Smaller α gives heavier tails.</div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <label style="display: flex; align-items: center; gap: 4px;">α: <input type="number" id="layered6-alpha" value="0.5" step="0.05" min="0.01" style="width: 60px;" aria-label="Heavy-tail alpha"></label>
          <label style="display: flex; align-items: center; gap: 4px;">x_min: <input type="number" id="layered6-xmin" value="1.0" step="0.1" min="0.01" style="width: 60px;" aria-label="Heavy-tail x min"></label>
        </div>
      </div>
    </div>
  </div>
</div>

<!-- Random Straight Layered params panel -->
<div id="straight-layered-params" style="display: none; margin-bottom: 12px; padding: 12px; border: 1px solid #28a745; border-left-width: 4px; background: #f8f9fa; border-radius: 4px;">
  <div style="margin-bottom: 10px; font-weight: bold; font-size: 14px;">
    📏 Straight Layered Weight Regime
    <span style="font-weight: normal; font-size: 0.85em; color: #666;">(layers at y = const, varying in x-direction; Moulard, Toninelli <a href="https://arxiv.org/abs/2507.11964" target="_blank">[arXiv:2507.11964]<span class="sr-only"> (opens in new tab)</span></a>)</span>
  </div>

  <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 10px;">
    <label style="display: flex; align-items: center; gap: 6px;">
      <strong>Seed:</strong>
      <input id="straight-layered-seed" type="number" value="42" style="width: 70px;" aria-label="Random seed for straight layered weights">
    </label>
  </div>

  <div style="padding: 8px; background: #fff; border: 1px solid #dee2e6; border-radius: 4px;">
    <!-- Regime 1 -->
    <div style="margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #eee;">
      <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
        <input type="radio" id="straight-layered-regime1" name="straight-layered-regime" value="1" aria-label="Select Regime 1">
        <strong>Regime 1: Critical Scaling</strong>
      </label>
      <div id="straight-layered-regime1-params" style="display: none; margin-top: 8px; margin-left: 24px; padding: 8px; background: #f8f9fa; border-radius: 4px;">
        <div style="font-size: 12px; color: #666; margin-bottom: 6px;">Weight = Val1 + 2/√n (prob p₁) or Val2 - 1/√n (prob p₂)</div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <label style="display: flex; align-items: center; gap: 4px;">Val1: <input type="number" id="straight-layered1-val1" value="1" step="0.1" style="width: 60px;" aria-label="Value 1"></label>
          <label style="display: flex; align-items: center; gap: 4px;">Val2: <input type="number" id="straight-layered1-val2" value="1" step="0.1" style="width: 60px;" aria-label="Value 2"></label>
          <label style="display: flex; align-items: center; gap: 4px;">p₁: <input type="number" id="straight-layered1-prob1" value="0.5" step="0.1" min="0" max="1" style="width: 60px;" aria-label="Probability 1"></label>
          <label style="display: flex; align-items: center; gap: 4px;">p₂: <input type="number" id="straight-layered1-prob2" value="0.5" step="0.1" min="0" max="1" style="width: 60px;" aria-label="Probability 2"></label>
        </div>
      </div>
    </div>

    <!-- Regime 2 -->
    <div style="margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #eee;">
      <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
        <input type="radio" id="straight-layered-regime2" name="straight-layered-regime" value="2" aria-label="Select Regime 2">
        <strong>Regime 2: Rare Event Scaling</strong>
      </label>
      <div id="straight-layered-regime2-params" style="display: none; margin-top: 8px; margin-left: 24px; padding: 8px; background: #f8f9fa; border-radius: 4px;">
        <div style="font-size: 12px; color: #666; margin-bottom: 6px;">Weight = Val1 (prob 1/√n) or Val2 (prob (√n-1)/√n)</div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <label style="display: flex; align-items: center; gap: 4px;">Val1: <input type="number" id="straight-layered2-val1" value="2" step="0.1" style="width: 60px;" aria-label="Value 1"></label>
          <label style="display: flex; align-items: center; gap: 4px;">Val2: <input type="number" id="straight-layered2-val2" value="1" step="0.1" style="width: 60px;" aria-label="Value 2"></label>
        </div>
      </div>
    </div>

    <!-- Regime 3 (default) -->
    <div style="margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #eee;">
      <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
        <input type="radio" id="straight-layered-regime3" name="straight-layered-regime" value="3" checked aria-label="Select Regime 3">
        <strong>Regime 3: Bernoulli (Default)</strong>
      </label>
      <div id="straight-layered-regime3-params" style="display: block; margin-top: 8px; margin-left: 24px; padding: 8px; background: #f8f9fa; border-radius: 4px;">
        <div style="font-size: 12px; color: #666; margin-bottom: 6px;">Weight = Val1 (prob p₁) or Val2 (prob p₂)</div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <label style="display: flex; align-items: center; gap: 4px;">Val1: <input type="number" id="straight-layered3-val1" value="2" step="0.1" style="width: 60px;" aria-label="Value 1"></label>
          <label style="display: flex; align-items: center; gap: 4px;">Val2: <input type="number" id="straight-layered3-val2" value="0.5" step="0.1" style="width: 60px;" aria-label="Value 2"></label>
          <label style="display: flex; align-items: center; gap: 4px;">p₁: <input type="number" id="straight-layered3-prob1" value="0.5" step="0.1" min="0" max="1" style="width: 60px;" aria-label="Probability 1"></label>
          <label style="display: flex; align-items: center; gap: 4px;">p₂: <input type="number" id="straight-layered3-prob2" value="0.5" step="0.1" min="0" max="1" style="width: 60px;" aria-label="Probability 2"></label>
        </div>
      </div>
    </div>

    <!-- Regime 4 -->
    <div style="margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #eee;">
      <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
        <input type="radio" id="straight-layered-regime4" name="straight-layered-regime" value="4" aria-label="Select Regime 4">
        <strong>Regime 4: Deterministic Periodic</strong>
      </label>
      <div id="straight-layered-regime4-params" style="display: none; margin-top: 8px; margin-left: 24px; padding: 8px; background: #f8f9fa; border-radius: 4px;">
        <div style="font-size: 12px; color: #666; margin-bottom: 6px;">Pattern: w₁, w₂, w₁, w₂, ... by row</div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <label style="display: flex; align-items: center; gap: 4px;">w₁: <input type="number" id="straight-layered4-w1" value="2" step="0.1" style="width: 60px;" aria-label="Weight 1"></label>
          <label style="display: flex; align-items: center; gap: 4px;">w₂: <input type="number" id="straight-layered4-w2" value="0.5" step="0.1" style="width: 60px;" aria-label="Weight 2"></label>
        </div>
      </div>
    </div>

    <!-- Regime 5 -->
    <div style="margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid #eee;">
      <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
        <input type="radio" id="straight-layered-regime5" name="straight-layered-regime" value="5" aria-label="Select Regime 5">
        <strong>Regime 5: Continuous Uniform [a,b]</strong>
      </label>
      <div id="straight-layered-regime5-params" style="display: none; margin-top: 8px; margin-left: 24px; padding: 8px; background: #f8f9fa; border-radius: 4px;">
        <div style="font-size: 12px; color: #666; margin-bottom: 6px;">Weight ~ Uniform[a, b]</div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <label style="display: flex; align-items: center; gap: 4px;">a: <input type="number" id="straight-layered5-min" value="0.5" step="0.1" style="width: 60px;" aria-label="Minimum value"></label>
          <label style="display: flex; align-items: center; gap: 4px;">b: <input type="number" id="straight-layered5-max" value="2.0" step="0.1" style="width: 60px;" aria-label="Maximum value"></label>
        </div>
      </div>
    </div>

    <!-- Regime 6 -->
    <div>
      <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
        <input type="radio" id="straight-layered-regime6" name="straight-layered-regime" value="6" aria-label="Select Regime 6">
        <strong>Regime 6: Heavy Tails (Pareto)</strong>
      </label>
      <div id="straight-layered-regime6-params" style="display: none; margin-top: 8px; margin-left: 24px; padding: 8px; background: #f8f9fa; border-radius: 4px;">
        <div style="font-size: 12px; color: #666; margin-bottom: 6px;">Layer weight ~ Pareto(α, x_min), drawn independently for each row. Smaller α gives heavier tails.</div>
        <div style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center;">
          <label style="display: flex; align-items: center; gap: 4px;">α: <input type="number" id="straight-layered6-alpha" value="0.5" step="0.05" min="0.01" style="width: 60px;" aria-label="Straight heavy-tail alpha"></label>
          <label style="display: flex; align-items: center; gap: 4px;">x_min: <input type="number" id="straight-layered6-xmin" value="1.0" step="0.1" min="0.01" style="width: 60px;" aria-label="Straight heavy-tail x min"></label>
        </div>
      </div>
    </div>
  </div>
</div>

<!-- Periodic Weights Editor panel -->
<div id="weights-editor" style="display: none; margin-bottom: 12px; padding: 12px; border: 1px solid #002f6c; border-left-width: 4px; background: #f8f9fa; border-radius: 4px;">
  <div style="margin-bottom: 10px; font-weight: bold; font-size: 14px;">🔲 Periodic Weights (k×l = <span id="weights-editor-dims">2×2</span>)</div>
  <div style="font-size: 12px; color: #666; margin-bottom: 10px;" id="periodic-preset-desc">Preset loaded for this k×l</div>
  <div id="weights-tables" style="display: flex; flex-wrap: wrap; gap: 15px; padding: 8px; background: #fff; border: 1px solid #dee2e6; border-radius: 4px;"></div>
  <div style="margin-top: 12px;">
    <button id="close-weights-btn" style="padding: 6px 16px; background: #232D4B; color: white; border: none; border-radius: 4px; cursor: pointer;" aria-label="Close weights editor">Close Editor</button>
  </div>
</div>

<div id="loading-msg" style="display: none; padding: 10px; background: #ffe; border: 1px solid #cc0; border-left-width: 4px; margin-bottom: 10px; border-radius: 4px;">
  ⏳ Loading WASM module...
</div>


<a href="#main-temb-2d-canvas" class="skip-link">Skip to simulation canvas</a>

<!-- Main T-embedding Visualization Section -->
<details id="main-visualization-section" style="margin-top: 15px;" open>
  <summary style="cursor: pointer; font-weight: bold; padding: 5px; background: #f0e8ff; border: 1px solid #c9f;" aria-label="T-embedding visualization section">
    📊 T-embedding Visualization
  </summary>
  <div style="margin-top: 10px; padding: 10px; border: 1px solid #ccc; background: #f9f9f9;">
    <!-- Display Controls -->
    <div style="margin-bottom: 12px; padding: 12px 14px; background: #fafafa; border: 1px solid #e0e0e0; border-radius: 5px;">
      <div style="display: flex; flex-wrap: wrap; gap: 14px; align-items: center;">
        <label style="display: flex; align-items: center; gap: 5px;">
          <span style="font-size: 11px; font-weight: 600; color: #555; text-transform: uppercase; letter-spacing: 0.3px;">Vertex</span>
          <input type="number" id="main-2d-vertex-size" value="3" min="0.6" max="20" step="0.1" style="width: 50px; padding: 4px 6px; font-size: 12px; font-family: monospace; border: 1px solid #ccc; border-radius: 3px;" aria-label="Vertex size">
        </label>
        <label style="display: flex; align-items: center; gap: 5px;">
          <span style="font-size: 11px; font-weight: 600; color: #555; text-transform: uppercase; letter-spacing: 0.3px;">Edge</span>
          <input type="number" id="main-2d-edge-thickness" value="2" min="0.3" max="10" step="0.1" style="width: 50px; padding: 4px 6px; font-size: 12px; font-family: monospace; border: 1px solid #ccc; border-radius: 3px;" aria-label="Edge thickness">
        </label>
        <div style="display: inline-flex; background: #f5f5f5; border-radius: 4px; padding: 2px; gap: 2px;">
          <label style="display: flex; align-items: center; gap: 4px; cursor: pointer; padding: 4px 8px; border-radius: 3px; transition: background 0.15s;" class="overlay-toggle" data-for="show-origami-chk">
            <input type="checkbox" id="show-origami-chk" style="display: none;" aria-label="Show origami overlay">
            <span style="font-size: 11px; font-weight: 600; color: #666; letter-spacing: 0.02em; user-select: none;">Origami</span>
          </label>
          <label style="display: flex; align-items: center; gap: 4px; cursor: pointer; padding: 4px 8px; border-radius: 3px; transition: background 0.15s;" class="overlay-toggle" data-for="show-checkerboard-chk">
            <input type="checkbox" id="show-checkerboard-chk" style="display: none;" checked aria-label="Checkerboard coloring">
            <span style="font-size: 11px; font-weight: 600; color: #666; letter-spacing: 0.02em; user-select: none;">Checkerboard</span>
          </label>
          <span style="width: 1px; background: #ddd; margin: 2px 0;"></span>
          <label style="display: flex; align-items: center; gap: 4px; cursor: pointer; padding: 4px 8px; border-radius: 3px; transition: background 0.15s;" class="overlay-toggle" data-for="show-dual-graph-chk">
            <input type="checkbox" id="show-dual-graph-chk" style="display: none;" aria-label="Show dual graph">
            <span style="font-size: 11px; font-weight: 600; color: #666; letter-spacing: 0.02em; user-select: none;">Dual</span>
          </label>
        </div>
        <span id="dual-start-controls" style="display: none; align-items: center; gap: 6px; padding: 3px 8px; background: rgba(139,0,139,0.08); border-radius: 3px; border: 1px solid rgba(139,0,139,0.2);">
          <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;" title="Use simple incenter approximation instead of reflection-based embedding">
            <input type="checkbox" id="dual-naive-chk" style="cursor: pointer;" aria-label="Use naive embedding">
            <span style="font-size: 10px; font-weight: 600; color: #8B008B; text-transform: uppercase; letter-spacing: 0.3px;">Naive</span>
          </label>
          <span style="width: 1px; height: 14px; background: rgba(139,0,139,0.3);"></span>
          <label id="circle-pattern-label" style="display: flex; align-items: center; gap: 4px; cursor: pointer;" title="Show circumcircles at T-embedding vertices (circle pattern property from Lemma 2.3)">
            <input type="checkbox" id="circle-pattern-chk" style="cursor: pointer;" aria-label="Show circle patterns">
            <span style="font-size: 10px; font-weight: 600; color: #DAA520; text-transform: uppercase; letter-spacing: 0.3px;">Circles</span>
          </label>
          <span style="width: 1px; height: 14px; background: rgba(139,0,139,0.3);"></span>
          <label style="display: flex; align-items: center; gap: 4px; cursor: pointer;">
            <input type="checkbox" id="drag-w0-chk" style="cursor: pointer;" aria-label="Enable dragging w0">
            <span style="font-size: 10px; font-weight: 600; color: #8B008B; text-transform: uppercase; letter-spacing: 0.3px;">Drag w₀</span>
          </label>
          <span style="width: 1px; height: 14px; background: rgba(139,0,139,0.3);"></span>
          <span style="font-size: 10px; color: #666;">Offset:</span>
          <input type="number" id="dual-start-re" value="0" step="0.1" style="width: 55px; padding: 3px 5px; font-size: 11px; font-family: monospace; border: 1px solid #ccc; border-radius: 3px;" aria-label="Dual offset real part">
          <span style="font-size: 11px; color: #666;">+</span>
          <input type="number" id="dual-start-im" value="0" step="0.1" style="width: 55px; padding: 3px 5px; font-size: 11px; font-family: monospace; border: 1px solid #ccc; border-radius: 3px;" aria-label="Dual offset imaginary part">
          <span style="font-size: 11px; color: #666;">i</span>
          <span style="width: 1px; height: 14px; background: rgba(139,0,139,0.3);"></span>
          <span style="font-size: 10px; color: #666;">V:</span>
          <input type="number" id="dual-vertex-size" value="3" min="0.5" max="20" step="0.5" style="width: 45px; padding: 3px 5px; font-size: 11px; font-family: monospace; border: 1px solid #ccc; border-radius: 3px;" aria-label="Dual vertex size">
          <span style="font-size: 10px; color: #666;">E:</span>
          <input type="number" id="dual-edge-thickness" value="1.5" min="0.5" max="10" step="0.5" style="width: 45px; padding: 3px 5px; font-size: 11px; font-family: monospace; border: 1px solid #ccc; border-radius: 3px;" aria-label="Dual edge thickness">
          <span id="circle-width-control" style="display: inline-flex; align-items: center; gap: 2px;">
            <span style="font-size: 10px; color: #DAA520;">C:</span>
            <input type="number" id="circle-line-width" value="1.5" min="0.5" max="10" step="0.5" style="width: 45px; padding: 3px 5px; font-size: 11px; font-family: monospace; border: 1px solid #DAA520; border-radius: 3px;" aria-label="Circle line width">
          </span>
        </span>
        <span style="width: 1px; height: 20px; background: #ccc;"></span>
        <button id="sample-double-dimer-temb-btn"
                style="padding: 5px 10px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.3px; background: #E57200; color: white; border: none; border-radius: 3px; cursor: pointer;"
                aria-label="Sample dimer covering">
          Dimer covering
        </button>
        <span id="dd-thickness-control" style="display: none; align-items: center; gap: 8px; padding: 4px 8px; background: rgba(229,114,0,0.08); border-radius: 3px; border: 1px solid rgba(229,114,0,0.2);">
          <span style="font-size: 10px; color: #666; font-style: italic; max-width: 180px;">Interior faces only (smaller Aztec diamond for illustration)</span>
          <select id="dd-view-mode" style="padding: 3px 6px; font-size: 11px; font-weight: 500; border: 1px solid #ccc; border-radius: 3px; background: #fff;" aria-label="Dimer view mode">
            <option value="double">Double (XOR)</option>
            <option value="single">Single</option>
          </select>
          <label style="display: flex; align-items: center; gap: 5px;">
            <span style="font-size: 11px; font-weight: 600; color: #555; text-transform: uppercase; letter-spacing: 0.3px;">Width</span>
            <input type="number" id="dd-edge-thickness" value="2" min="0.1" max="10" step="0.1" style="width: 50px; padding: 4px 6px; font-size: 12px; font-family: monospace; border: 1px solid #ccc; border-radius: 3px;" aria-label="Dimer loop thickness">
          </label>
          <label id="dd-min-loop-label" style="display: none; align-items: center; gap: 5px;">
            <span style="font-size: 11px; font-weight: 600; color: #555; text-transform: uppercase; letter-spacing: 0.3px;">Min loop</span>
            <input type="number" id="dd-min-loop-length" value="2" min="2" max="100" step="2" style="width: 50px; padding: 4px 6px; font-size: 12px; font-family: monospace; border: 1px solid #ccc; border-radius: 3px;" aria-label="Minimum loop length">
          </label>
        </span>
      </div>
    </div>

    <!-- Canvas container with floating buttons -->
    <div id="main-canvas-wrapper" style="position: relative;">
      <!-- Floating view controls -->
      <div style="position: absolute; top: 10px; right: 10px; z-index: 10; display: flex; flex-wrap: wrap; gap: 4px; max-width: 300px;" role="toolbar" aria-label="View controls">
        <button id="main-zoom-out-btn"
                style="padding: 6px 12px; font-weight: bold; background: rgba(255,255,255,0.95); border: 1px solid #999; border-radius: 4px; cursor: pointer; min-width: 40px;"
                aria-label="Zoom out"
                title="Zoom out">−</button>
        <button id="main-zoom-reset-btn"
                style="padding: 6px 12px; background: rgba(255,255,255,0.95); border: 1px solid #999; border-radius: 4px; cursor: pointer; min-width: 40px;"
                aria-label="Reset zoom"
                title="Reset zoom">⟲</button>
        <button id="main-zoom-in-btn"
                style="padding: 6px 12px; font-weight: bold; background: rgba(255,255,255,0.95); border: 1px solid #999; border-radius: 4px; cursor: pointer; min-width: 40px;"
                aria-label="Zoom in"
                title="Zoom in">+</button>
        <button id="toggle-2d-3d-btn"
                style="padding: 6px 16px; font-weight: bold; background: rgba(255,255,255,0.95); border: 1px solid #999; border-radius: 4px; cursor: pointer;"
                aria-label="Toggle 2D/3D view"
                title="Toggle 2D/3D view">2D</button>
        <button id="toggle-projection-btn"
                style="display: none; padding: 6px 12px; background: rgba(255,255,255,0.95); border: 1px solid #999; border-radius: 4px; cursor: pointer; min-width: 40px;"
                aria-label="Toggle orthographic/perspective projection"
                title="Toggle projection">🎯</button>
        <button id="cycle-preset-btn"
                style="display: none; padding: 6px 12px; background: rgba(255,255,255,0.95); border: 1px solid #999; border-radius: 4px; cursor: pointer; min-width: 40px;"
                aria-label="Cycle visual preset"
                title="Cycle visual preset">☀️</button>
        <button id="auto-rotate-btn"
                style="display: none; padding: 6px 12px; background: rgba(255,255,255,0.95); border: 1px solid #999; border-radius: 4px; cursor: pointer; min-width: 40px;"
                aria-label="Toggle auto-rotation"
                title="Toggle auto-rotation">🔄</button>
      </div>
      <!-- Floating 3D surface selection (hidden by default, shown in 3D mode) -->
      <div id="surface-select-controls" style="display: none; position: absolute; top: 10px; left: 10px; z-index: 10; background: rgba(255,255,255,0.95); border: 1px solid #999; border-radius: 4px; padding: 8px 12px; font-size: 12px;" role="group" aria-label="Surface selection">
        <label style="margin-right: 12px; display: inline-flex; align-items: center; gap: 4px;">
          <input type="checkbox" id="show-re-surface-chk" checked aria-label="Show real part of origami">
          <span>Re(Origami)</span>
        </label>
        <label style="display: inline-flex; align-items: center; gap: 4px;">
          <input type="checkbox" id="show-im-surface-chk" aria-label="Show imaginary part of origami">
          <span>Im(Origami), matched</span>
        </label>
      </div>

      <!-- 2D Canvas -->
      <div id="main-2d-container">
        <canvas id="main-temb-2d-canvas" role="img" aria-label="2D T-embedding visualization canvas" style="width: 100%; height: 60vh; border: 1px solid #ccc; background: #fafafa;"></canvas>
      </div>

      <!-- 3D Canvas (hidden by default) -->
      <div id="main-3d-container" style="display: none;">
        <canvas id="main-temb-3d-canvas" role="img" aria-label="3D origami surface visualization canvas" style="width: 100%; height: 60vh; border: 1px solid #ccc; background: #fafafa; cursor: grab;"></canvas>
      </div>
    </div>

    <!-- Export Controls -->
    <div style="margin-top: 12px; padding: 10px; background: #fff; border: 1px solid #dee2e6; border-radius: 4px;">
      <div style="font-weight: bold; margin-bottom: 8px; font-size: 13px;">💾 Export Options</div>
      <div style="display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap;" role="group" aria-label="Export options">
        <button id="export-pdf-btn" style="padding: 6px 14px; background: #E57200; color: white; border: none; border-radius: 4px; font-weight: 500;" aria-label="Export as PDF">PDF</button>
        <span style="color: #dee2e6;">|</span>
        <div style="display: flex; align-items: center; gap: 6px;">
          <button id="export-png-btn" style="padding: 6px 14px; background: #2A69A6; color: white; border: none; border-radius: 4px; font-weight: 500;" aria-label="Export as PNG">PNG</button>
          <label style="display: flex; align-items: center; gap: 4px; font-size: 12px;">
            <span>Quality:</span>
            <input type="range" id="png-quality-slider" min="1" max="100" value="85" style="width: 70px;" aria-label="PNG quality">
            <span id="png-quality-value" style="font-family: monospace; min-width: 30px;">85</span>
          </label>
        </div>
        <span style="color: #dee2e6;">|</span>
        <button id="export-obj-btn" style="padding: 6px 14px; background: #002f6c; color: white; border: none; border-radius: 4px; font-weight: 500;" aria-label="Export 3D model as OBJ">OBJ (3D)</button>
      </div>
      <!-- GIF export on second line -->
      <div style="display: flex; align-items: center; justify-content: center; gap: 10px; flex-wrap: wrap; margin-top: 8px; padding-top: 8px; border-top: 1px solid #eee;">
        <button id="export-gif-btn" style="padding: 6px 14px; background: linear-gradient(135deg, #6B4C9A 0%, #4A6B8A 100%); color: white; border: none; border-radius: 4px; font-weight: 500; box-shadow: 0 1px 3px rgba(107,76,154,0.3); transition: all 0.2s ease;" aria-label="Export as GIF animation" onmouseover="this.style.boxShadow='0 2px 6px rgba(107,76,154,0.4)'; this.style.transform='translateY(-1px)';" onmouseout="this.style.boxShadow='0 1px 3px rgba(107,76,154,0.3)'; this.style.transform='translateY(0)';">
          <span style="display: inline-flex; align-items: center; gap: 5px;">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>
            GIF
          </span>
        </button>
        <label style="display: flex; align-items: center; gap: 4px; font-size: 12px;">
          <span>n=</span>
          <input type="number" id="gif-min-n" value="1" min="1" max="99" style="width: 45px; padding: 2px 4px; border: 1px solid #ccc; border-radius: 3px; font-size: 12px;" aria-label="Starting n for GIF">
          <span>..</span>
          <input type="number" id="gif-max-n" value="20" min="2" max="100" style="width: 45px; padding: 2px 4px; border: 1px solid #ccc; border-radius: 3px; font-size: 12px;" aria-label="Maximum n for GIF">
        </label>
        <label style="display: flex; align-items: center; gap: 4px; font-size: 12px;">
          <span>skip:</span>
          <input type="number" id="gif-skip" value="1" min="1" max="10" style="width: 40px; padding: 2px 4px; border: 1px solid #ccc; border-radius: 3px; font-size: 12px;" aria-label="Skip count for GIF frames">
        </label>
        <label style="display: flex; align-items: center; gap: 4px; font-size: 12px; cursor: pointer;">
          <input type="checkbox" id="gif-show-n" checked style="margin: 0;">
          <span>show n</span>
        </label>
        <span style="font-size: 10px; color: #8b7355; font-style: italic;">may take minutes</span>
        <span id="gif-progress" style="display: none; font-size: 12px; color: #6B4C9A; font-weight: 600; background: #f0ebf5; padding: 4px 10px; border-radius: 4px;" role="status" aria-live="polite"></span>
      </div>
    </div>

  </div>
</details>

<!-- T-graph Section (T-embedding + Origami) -->
<details id="tgraph-section" style="margin-top: 15px; border: 1px solid #232D4B; border-radius: 8px; overflow: hidden;">
  <summary style="cursor: pointer; font-weight: bold; padding: 8px 12px; background: linear-gradient(135deg, #232D4B 0%, #002f6c 100%); color: white; user-select: none;" aria-label="T-graph visualization section">
    📐 T-graph (T + Origami)
  </summary>
  <div style="padding: 12px; background: #f9f9f9;">
    <!-- Display Controls -->
    <div style="margin-bottom: 12px; padding: 12px 14px; background: #fff; border: 1px solid #dee2e6; border-radius: 6px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
      <div style="display: flex; flex-wrap: wrap; gap: 14px; align-items: center;">
        <label style="display: flex; align-items: center; gap: 5px;">
          <span style="font-size: 11px; font-weight: 600; color: #232D4B; text-transform: uppercase; letter-spacing: 0.3px;">Vertex</span>
          <input type="number" id="tgraph-vertex-size" value="1" min="0.2" max="10" step="0.1" style="width: 55px; padding: 5px 8px; font-size: 12px; font-family: monospace; border: 1px solid #ccc; border-radius: 4px; transition: border-color 0.15s;" aria-label="T-graph vertex size">
        </label>
        <label style="display: flex; align-items: center; gap: 5px;">
          <span style="font-size: 11px; font-weight: 600; color: #232D4B; text-transform: uppercase; letter-spacing: 0.3px;">Edge</span>
          <input type="number" id="tgraph-edge-thickness" value="0.7" min="0.1" max="5" step="0.1" style="width: 55px; padding: 5px 8px; font-size: 12px; font-family: monospace; border: 1px solid #ccc; border-radius: 4px; transition: border-color 0.15s;" aria-label="T-graph edge thickness">
        </label>
        <label style="display: flex; align-items: center; gap: 5px;">
          <span style="font-size: 11px; font-weight: 600; color: #232D4B; letter-spacing: 0.3px;">T + s·O</span>
          <input type="range" id="tgraph-interp" min="-1" max="1" step="0.01" value="1" style="width: 220px; accent-color: #E57200;" aria-label="Interpolation parameter s: T-embedding at s=0, T-graph at s=1">
          <span style="font-family: monospace; color: #232D4B;">s =</span>
          <input type="number" id="tgraph-interp-value" min="-1" max="1" step="0.01" value="1" style="width: 65px; padding: 5px 8px; font-size: 12px; font-family: monospace; border: 1px solid #ccc; border-radius: 4px;" aria-label="Interpolation parameter s value">
        </label>
        <label style="display: flex; align-items: center; gap: 5px; cursor: pointer;">
          <input type="checkbox" id="tgraph-shade-chk" checked aria-label="Shade the faces that collapse to segments in the T-graph">
          <span style="font-size: 11px; font-weight: 600; color: #232D4B; text-transform: uppercase; letter-spacing: 0.3px;">Shade</span>
        </label>
      </div>
    </div>

    <!-- Canvas container with floating buttons -->
    <div id="tgraph-canvas-wrapper" style="position: relative; border-radius: 6px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08);">
      <!-- Floating view controls -->
      <div style="position: absolute; top: 10px; right: 10px; z-index: 10; display: flex; gap: 4px;" role="toolbar" aria-label="T-graph view controls">
        <button id="tgraph-zoom-out-btn" class="tgraph-zoom-btn"
                style="padding: 6px 12px; font-weight: bold; background: rgba(255,255,255,0.95); border: 1px solid #232D4B; border-radius: 4px; cursor: pointer; min-width: 36px; color: #232D4B; transition: all 0.15s;"
                aria-label="Zoom out" title="Zoom out">−</button>
        <button id="tgraph-zoom-reset-btn" class="tgraph-zoom-btn"
                style="padding: 6px 10px; background: rgba(255,255,255,0.95); border: 1px solid #232D4B; border-radius: 4px; cursor: pointer; min-width: 36px; color: #232D4B; font-size: 14px; transition: all 0.15s;"
                aria-label="Reset zoom" title="Reset zoom">⟲</button>
        <button id="tgraph-zoom-in-btn" class="tgraph-zoom-btn"
                style="padding: 6px 12px; font-weight: bold; background: rgba(255,255,255,0.95); border: 1px solid #232D4B; border-radius: 4px; cursor: pointer; min-width: 36px; color: #232D4B; transition: all 0.15s;"
                aria-label="Zoom in" title="Zoom in">+</button>
      </div>

      <canvas id="tgraph-canvas" role="img" aria-label="T-graph visualization canvas" style="width: 100%; height: 50vh; border: 1px solid #dee2e6; background: #fafafa; cursor: grab;"></canvas>
    </div>

    <!-- Export Controls -->
    <div style="margin-top: 12px; padding: 12px; background: #fff; border: 1px solid #dee2e6; border-radius: 6px;">
      <div style="font-weight: 600; margin-bottom: 10px; font-size: 13px; color: #232D4B;">💾 Export T-graph</div>
      <div style="display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap;" role="group" aria-label="T-graph export options">
        <button id="tgraph-export-pdf-btn" style="padding: 7px 16px; background: #E57200; color: white; border: none; border-radius: 4px; font-weight: 600; cursor: pointer; transition: background 0.15s;" aria-label="Export T-graph as PDF">PDF</button>
        <span style="color: #dee2e6; font-size: 18px;">|</span>
        <div style="display: flex; align-items: center; gap: 8px;">
          <button id="tgraph-export-png-btn" style="padding: 7px 16px; background: #232D4B; color: white; border: none; border-radius: 4px; font-weight: 600; cursor: pointer; transition: background 0.15s;" aria-label="Export T-graph as PNG">PNG</button>
          <label style="display: flex; align-items: center; gap: 5px; font-size: 12px; color: #555;">
            <span>Quality:</span>
            <input type="range" id="tgraph-png-quality" min="1" max="100" value="85" style="width: 70px; accent-color: #E57200;" aria-label="PNG quality">
            <span id="tgraph-png-quality-value" style="font-family: monospace; min-width: 28px; color: #232D4B; font-weight: 500;">85</span>
          </label>
        </div>
      </div>
    </div>
  </div>
</details>

<details id="random-sample-section" style="margin-top: 15px;" open>
  <summary style="cursor: pointer; font-weight: bold; padding: 5px; background: #ffe8f0; border: 1px solid #f9c;" aria-label="Random domino tiling section">
    🎲 Random Domino Tiling
  </summary>
  <div style="margin-top: 10px; padding: 10px; border: 1px solid #ccc; background: #f9f9f9;">
    <!-- Sampling controls -->
    <div style="margin-bottom: 12px; padding: 10px; background: #fff; border: 1px solid #dee2e6; border-radius: 4px;">
      <div style="display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 15px;">
        <label style="display: flex; align-items: center; gap: 6px;">
          <strong>Size (N):</strong>
          <input type="number" id="sample-N-input" value="6" min="1" max="1500" style="width: 70px;" aria-label="Domino tiling size">
        </label>
        <label style="display: flex; align-items: center; gap: 6px;">
          <strong>Border:</strong>
          <input type="number" id="sample-border-input" value="0.1" min="0" max="10" step="0.1" style="width: 60px;" aria-label="Border size">
        </label>
        <label style="cursor: pointer; display: flex; align-items: center; gap: 6px;" id="double-dimer-controls">
          <input type="checkbox" id="sample-double-dimer-chk" aria-label="Enable double dimer mode">
          <span style="font-weight: 500;">Double Dimer</span>
          <span style="font-size: 11px; color: #666;" title="Quenched: both tilings use the same random weights">(quenched)</span>
        </label>
        <span id="double-dimer-options" style="display: none;">
          <label style="display: flex; align-items: center; gap: 6px;">
            <span>Min loop:</span>
            <input type="number" id="sample-min-loop-length" value="2" min="0" max="100" style="width: 60px;" aria-label="Minimum loop length">
          </label>
        </span>
        <button id="height-function-btn"
                style="display: none; padding: 6px 14px; background: #6A0572; color: white; border: none; border-radius: 4px; font-weight: 500; cursor: pointer;"
                aria-label="Show height function graph">
          Height Function
        </button>
        <button id="sample-btn"
                style="padding: 8px 20px; font-weight: bold; background: #232D4B; color: white; border: none; border-radius: 4px; cursor: pointer;"
                aria-label="Generate random domino tiling">
          🎲 Sample
        </button>
        <button id="sample-env-btn"
                style="padding: 8px 16px; font-weight: bold; background: #2A69A6; color: white; border: none; border-radius: 4px; cursor: pointer;"
                aria-label="Resample random weights and domino tiling"
                title="Resample the random weights/environment and then sample a tiling">
          Resample weights and tiling
        </button>
        <button id="sample-annealed-btn"
                style="padding: 8px 16px; font-weight: bold; background: #E57200; color: white; border: none; border-radius: 4px; cursor: pointer;"
                aria-label="Generate annealed double dimer"
                title="Sample two independent random environments and tilings, then draw their double dimer and height-function difference">
          Annealed double dimer
        </button>
        <span id="sample-time" style="color: #232D4B; font-weight: 500;" role="status" aria-live="polite"></span>
        <span id="sample-timing-display" style="margin-left: 8px; color: #666; font-size: 0.9em;" role="status" aria-live="polite"></span>
      </div>
    </div>
    <!-- Canvas with floating controls -->
    <div id="sample-canvas-wrapper" style="position: relative;">
      <div style="position: absolute; top: 10px; right: 10px; z-index: 10; display: flex; flex-wrap: wrap; gap: 4px; max-width: 300px;" role="toolbar" aria-label="View controls for domino tiling">
        <button id="sample-zoom-out-btn"
                style="padding: 6px 12px; font-weight: bold; background: rgba(255,255,255,0.95); border: 1px solid #999; border-radius: 4px; cursor: pointer; min-width: 40px;"
                aria-label="Zoom out"
                title="Zoom out">−</button>
        <button id="sample-zoom-reset-btn"
                style="padding: 6px 12px; background: rgba(255,255,255,0.95); border: 1px solid #999; border-radius: 4px; cursor: pointer; min-width: 40px;"
                aria-label="Reset zoom"
                title="Reset zoom">⟲</button>
        <button id="sample-zoom-in-btn"
                style="padding: 6px 12px; font-weight: bold; background: rgba(255,255,255,0.95); border: 1px solid #999; border-radius: 4px; cursor: pointer; min-width: 40px;"
                aria-label="Zoom in"
                title="Zoom in">+</button>
        <button id="sample-toggle-3d-btn"
                style="padding: 6px 16px; font-weight: bold; background: rgba(255,255,255,0.95); border: 1px solid #999; border-radius: 4px; cursor: pointer;"
                aria-label="Toggle 3D view"
                title="Toggle 3D view">3D</button>
        <button id="sample-perspective-btn"
                style="display: none; padding: 6px 12px; background: rgba(255,255,255,0.95); border: 1px solid #999; border-radius: 4px; cursor: pointer; min-width: 40px;"
                aria-label="Toggle perspective"
                title="Toggle perspective">🎯</button>
        <button id="sample-preset-btn"
                style="display: none; padding: 6px 12px; background: rgba(255,255,255,0.95); border: 1px solid #999; border-radius: 4px; cursor: pointer; min-width: 40px;"
                aria-label="Cycle visual preset"
                title="Cycle visual preset">☀️</button>
        <button id="sample-rotate-btn"
                style="display: none; padding: 6px 12px; background: rgba(255,255,255,0.95); border: 1px solid #999; border-radius: 4px; cursor: pointer; min-width: 40px;"
                aria-label="Toggle auto-rotation"
                title="Toggle auto-rotation">🔄</button>
      </div>
      <canvas id="sample-canvas" role="img" style="width: 100%; height: 50vh; border: 1px solid #ccc; background: #fafafa;" aria-label="Domino tiling visualization canvas"></canvas>
      <div id="sample-3d-container"></div>
    </div>

    <!-- Height Function Pane (for double dimer) -->
    <div id="height-function-container" style="display: none; margin-top: 15px; border: 1px solid #6A0572; border-radius: 4px; overflow: hidden;">
      <div style="background: #6A0572; color: white; padding: 8px 12px; display: flex; justify-content: space-between; align-items: center;">
        <span style="font-weight: bold;">Height Function Difference (h&#8321; &#8722; h&#8322;) <span id="height-function-mode-label" style="font-weight: normal; font-size: 12px; opacity: 0.85;">&mdash; quenched</span></span>
        <button id="height-function-close-btn" style="background: transparent; border: none; color: white; font-size: 18px; cursor: pointer; padding: 0 8px;">&times;</button>
      </div>
      <div id="height-function-canvas-wrapper" style="position: relative; background: #fafafa;">
        <div id="height-function-3d-container" style="width: 100%; height: 40vh;"></div>
      </div>
    </div>

    <!-- Display and Export Controls -->
    <div style="margin-top: 12px; padding: 10px; background: #fff; border: 1px solid #dee2e6; border-radius: 4px;">
      <div style="display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 15px;">
        <label style="display: flex; align-items: center; gap: 6px;">
          <strong>Color Scheme:</strong>
          <select id="sample-palette-select" style="padding: 4px 8px;" aria-label="Select color scheme"></select>
        </label>
        <label style="display: flex; align-items: center; gap: 4px; margin-left: 8px;">
          <input type="checkbox" id="sample-grayscale-checkbox">
          <span style="font-size: 13px;">Grayscale (8-tone)</span>
        </label>
        <span style="color: #dee2e6;">|</span>
        <div style="display: flex; align-items: center; gap: 8px;" role="group" aria-label="Export options">
          <strong style="font-size: 13px;">💾 Export:</strong>
          <button id="sample-export-png-btn" style="padding: 6px 14px; background: #2A69A6; color: white; border: none; border-radius: 4px; font-weight: 500;" aria-label="Export as PNG">PNG</button>
          <label style="display: flex; align-items: center; gap: 4px; font-size: 12px;">
            <span>Q:</span>
            <input type="range" id="sample-png-quality" min="1" max="100" value="85" style="width: 60px;" aria-label="PNG quality">
            <span id="sample-png-quality-value" style="font-family: monospace; min-width: 30px;">85</span>
          </label>
          <button id="sample-export-pdf-btn" style="padding: 6px 14px; background: #E57200; color: white; border: none; border-radius: 4px; font-weight: 500;" aria-label="Export as PDF">PDF</button>
        </div>
      </div>
    </div>

  </div>
</details>

<details id="stepwise-section" style="margin-top: 15px;">
  <summary style="cursor: pointer; font-weight: bold; padding: 5px; background: #e8f4e8; border: 1px solid #9c9;">Step-by-step visualization and explicit edge and face weights</summary>
  <div id="stepwise-large-n-msg" style="display: none; padding: 15px; background: #fff3cd; border: 1px solid #ffc107; margin: 10px 0; border-radius: 4px;">
    <strong>Note:</strong> Step-by-step visualization is only available for n ≤ 15. For larger n, use the main T-embedding visualization above.
  </div>
  <div id="stepwise-content" style="margin-top: 10px; padding: 10px; border: 1px solid #ccc; background: #f9f9f9;">
    <!-- Side-by-side layout -->
    <div style="display: flex; flex-wrap: wrap; gap: 20px;">
      <!-- LEFT: Aztec diamond graph -->
      <div style="flex: 1; min-width: 350px;">
        <div style="margin-bottom: 10px; text-align: center;">
          <button id="aztec-fast-down-btn" style="width: 32px;">«</button>
          <button id="aztec-down-btn" style="width: 32px;">←</button>
          <button id="aztec-up-btn" style="width: 32px;">→</button>
          <button id="aztec-fast-up-btn" style="width: 32px;">»</button>
          <label style="margin-left: 15px;"><input type="checkbox" id="show-aztec-weights-chk" checked> E wts</label>
          <label style="margin-left: 15px;"><input type="checkbox" id="show-face-weights-chk"> F wts</label>
        </div>
        <canvas id="aztec-graph-canvas" role="img" aria-label="Aztec diamond graph visualization canvas" style="width: 100%; height: 50vh; border: 1px solid #ccc; background: #fafafa; cursor: grab;"></canvas>
        <div id="aztec-vertex-info" style="margin-top: 3px; padding: 8px; background: #fff; border: 1px solid #ddd; min-height: 30px; font-family: monospace; font-size: 12px;">
        </div>
      </div>

      <!-- RIGHT: T-embedding canvas -->
      <div style="flex: 1; min-width: 350px;">
        <div style="margin-bottom: 10px; text-align: center;">
          <button id="step-prev-btn" style="width: 60px;">←</button>
          <button id="step-next-btn" style="width: 60px; margin-left: 10px;">→</button>
          <span style="margin-left: 15px;">k = <span id="step-value">0</span></span>
          <label style="margin-left: 15px;"><input type="checkbox" id="show-labels-chk"> Labels</label>
          <label style="margin-left: 15px;">V: <input type="number" id="temb-vertex-size" value="3" min="0.6" max="20" step="0.1" style="width: 3em;"></label>
          <label style="margin-left: 10px;">E: <input type="number" id="temb-edge-thickness" value="2" min="0.3" max="10" step="0.1" style="width: 3em;"></label>
        </div>
        <canvas id="stepwise-temb-canvas" role="img" aria-label="Stepwise T-embedding construction canvas" style="width: 100%; height: 50vh; border: 1px solid #ccc; background: #fafafa; cursor: grab;"></canvas>
        <div id="vertex-info" style="margin-top: 5px; padding: 8px; background: #fff; border: 1px solid #ddd; min-height: 30px; font-family: monospace; font-size: 12px;">
        </div>
      </div>
    </div>
  </div>
</details>

<details id="mathematica-section" style="margin-top: 15px;">
  <summary style="cursor: pointer; font-weight: bold; padding: 5px; background: #e8e8f4; border: 1px solid #99c;">Mathematica verification code for small n</summary>
  <div id="mathematica-large-n-msg" style="display: none; padding: 15px; background: #fff3cd; border: 1px solid #ffc107; margin: 10px 0; border-radius: 4px;">
    <strong>Note:</strong> Mathematica verification is only available for n ≤ 15.
  </div>
  <div id="mathematica-content" style="margin-top: 10px; padding: 10px; border: 1px solid #ccc; background: #f9f9f9;">
    <p style="font-size: 12px; margin-bottom: 10px;">
      The XX verification formula checks that <strong>all</strong> interior vertices satisfy XX · γ + 1 = 0:
    </p>
    <pre style="background: #f5f5f5; padding: 8px; border: 1px solid #ccc; font-size: 11px; margin-bottom: 10px;">XX[n1_, n2_, n3_, n4_][z_] := ((z - n1)(z - n3)) / ((n2 - z)(n4 - z))</pre>
    <p style="font-size: 11px; color: #666; margin-bottom: 10px;">
      where n1, n2, n3, n4 are neighbors in CCW order (R, U, L, D). For T_k, always use γ[k] (the face weight at that level).
    </p>
    <div style="margin-bottom: 10px; position: relative;">
      <div style="font-size: 11px; font-weight: bold; margin-bottom: 3px;">α/β parameters:</div>
      <button id="recompute-face-weights-btn" style="position: absolute; top: 0px; right: 42px; font-size: 10px; padding: 2px 6px;">Recompute</button>
      <button id="copy-face-weights-btn" style="position: absolute; top: 0px; right: 2px; font-size: 10px; padding: 2px 6px;">Copy</button>
      <div id="face-weights-output" style="padding: 8px; background: #fff8e8; border: 1px solid #d4a017; min-height: 30px; font-family: monospace; font-size: 11px; white-space: pre-wrap; max-height: 150px; overflow-y: auto;">
        <em>α/β parameters will appear here</em>
      </div>
    </div>
    <div style="margin-bottom: 10px; position: relative;">
      <div style="font-size: 11px; font-weight: bold; margin-bottom: 3px;">T coordinates:</div>
      <button id="recompute-mathematica-btn" style="position: absolute; top: 0px; right: 42px; font-size: 10px; padding: 2px 6px;">Recompute</button>
      <button id="copy-mathematica-btn" style="position: absolute; top: 0px; right: 2px; font-size: 10px; padding: 2px 6px;">Copy</button>
      <div id="mathematica-output" style="padding: 8px; background: #fff; border: 1px solid #ccc; min-height: 30px; font-family: monospace; font-size: 11px; white-space: pre-wrap; max-height: 300px; overflow-y: auto;">
        <em>T coordinates will appear here</em>
      </div>
    </div>
    <div id="verify-container" style="margin-top: 10px;">
      <div style="font-size: 11px; font-weight: bold; margin-bottom: 3px;">XX Verification (by level):</div>
      <div id="verify-levels" style="display: flex; flex-direction: column; gap: 5px;">
        <em style="font-size: 11px;">XX verification checks will appear here</em>
      </div>
    </div>
  </div>
</details>

<p style="font-size: 0.9em; color: #555; margin-top: 15px;">
<strong>Acknowledgement:</strong> Developed during the reunion conference for the <a href="https://www.ipam.ucla.edu/programs/long-programs/geometry-statistical-mechanics-and-integrability/">IPAM long program on Geometry, Statistical Mechanics, and Integrability</a> (December 2025).
I thank Mikhail Basok, Dmitry Chelkak, and Marianna Russkikh for helpful discussions. I also thank Matthew Nicoletti for providing face-based T-embedding code.
Part of this research was performed while the author was visiting the Institute for Pure and Applied Mathematics (IPAM), which is supported by the National Science Foundation (Grant No. DMS-1925919).
</p>

<!-- Benchmark Section -->
<div style="margin-top: 30px; padding: 15px; border: 1px solid #ccc; border-radius: 8px; background: #f9f9f9;">
  <h3 style="margin-top: 0;">T-embedding Performance Benchmark</h3>
  <p style="margin: 0 0 10px 0; font-size: 0.9em; color: #555;">Runs T-embedding computation for n=10 to n=40, measures time for each, and fits a power law t(n) = c · n<sup>α</sup> (c in nanoseconds). Uses the current weight selection.</p>
  <button id="benchmark-btn" style="padding: 8px 16px; background: #232D4B; color: white; border: none; border-radius: 4px; font-weight: 500; cursor: pointer;">Benchmark (takes about a minute)</button>
  <span id="benchmark-status" style="margin-left: 10px; color: #666;" role="status" aria-live="polite"></span>
  <div id="benchmark-results" style="display: none; margin-top: 15px;">
    <canvas id="benchmark-canvas" role="img" aria-label="Performance benchmark chart" width="500" height="300" style="border: 1px solid #ddd; background: white;"></canvas>
    <div id="benchmark-fit" style="margin-top: 10px; font-family: monospace; font-size: 14px;"></div>
  </div>
</div>

<style>
/* === T-embedding Simulation UI Styles === */

/* Details/Summary refinements */
details {
  border-radius: 4px;
  transition: box-shadow 0.2s ease;
}
details[open] {
  box-shadow: 0 1px 4px rgba(0,0,0,0.08);
}
details > summary {
  transition: background-color 0.15s ease;
  border-radius: 4px;
  user-select: none;
}
details > summary:hover {
  filter: brightness(0.97);
}
details > summary::-webkit-details-marker {
  color: #002f6c;
}

/* Button styling - UVA palette */
button {
  transition: all 0.15s ease;
  font-family: inherit;
}
button:hover:not(:disabled) {
  filter: brightness(0.92);
  transform: translateY(-1px);
}
button:active:not(:disabled) {
  transform: translateY(0);
}
button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Export/Import buttons - outlined secondary style */
#export-weights-btn:hover, #import-weights-btn:hover {
  background: #232D4B !important;
  color: white !important;
  filter: none;
}

/* T-graph zoom buttons */
.tgraph-zoom-btn:hover {
  background: #E57200 !important;
  border-color: #E57200 !important;
  color: white !important;
  filter: none;
}

/* T-graph export buttons */
#tgraph-export-pdf-btn:hover {
  background: #c45f00 !important;
}
#tgraph-export-png-btn:hover {
  background: #1a2235 !important;
}

/* T-graph input focus */
#tgraph-vertex-size:focus, #tgraph-edge-thickness:focus {
  border-color: #E57200;
  box-shadow: 0 0 0 2px rgba(229, 114, 0, 0.15);
}

/* Input field refinements */
input[type="number"], input[type="text"], select {
  border: 1px solid #DADADA;
  border-radius: 3px;
  padding: 4px 8px;
  font-family: inherit;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
input[type="number"]:focus, input[type="text"]:focus, select:focus {
  outline: none;
  border-color: #2A69A6;
  box-shadow: 0 0 0 2px rgba(42, 105, 166, 0.15);
}

/* Canvas containers */
#stepwise-temb-canvas.panning, #aztec-graph-canvas.panning { cursor: grabbing; }
#sample-canvas {
  image-rendering: crisp-edges;
  image-rendering: pixelated;
  cursor: grab;
  touch-action: none;
  -webkit-touch-callout: none;
  -webkit-user-select: none;
  user-select: none;
}
#sample-canvas-wrapper {
  overscroll-behavior: contain;
}
#sample-canvas.dragging {
  cursor: grabbing !important;
}
#sample-3d-container {
  width: 100%;
  height: 50vh;
  border: 1px solid #DADADA;
  display: none;
  background: #F1F1EF;
  border-radius: 6px;
}
#sample-3d-container canvas {
  width: 100% !important;
  height: 100% !important;
  display: block;
}

/* Overlay toggle buttons */
.overlay-toggle:hover {
  background: rgba(0, 0, 0, 0.06);
}
.overlay-toggle.active {
  background: #8B008B;
}
.overlay-toggle.active span {
  color: #fff;
}
.overlay-toggle.active-alt {
  background: #e57200;
}
.overlay-toggle.active-alt span {
  color: #fff;
}

/* Panel hover effects */
#iid-params, #gamma-params, #layered-params, #weights-editor {
  transition: box-shadow 0.2s ease;
}
#iid-params:hover, #gamma-params:hover, #layered-params:hover, #weights-editor:hover {
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
}

/* Dark mode support */
[data-theme="dark"] details > summary {
  background-color: #2d2d2d !important;
  border-color: #4a4a4a !important;
  color: #e8e8e8;
}
[data-theme="dark"] details > div {
  background-color: #1a1a1a !important;
  border-color: #4a4a4a !important;
  color: #e8e8e8;
}
[data-theme="dark"] input[type="number"],
[data-theme="dark"] input[type="text"],
[data-theme="dark"] select {
  background-color: #2d2d2d !important;
  border-color: #4a4a4a !important;
  color: #e8e8e8 !important;
}
[data-theme="dark"] input[type="number"]:focus,
[data-theme="dark"] input[type="text"]:focus,
[data-theme="dark"] select:focus {
  border-color: #66b3ff !important;
  box-shadow: 0 0 0 2px rgba(102, 179, 255, 0.2);
}
[data-theme="dark"] canvas {
  background-color: #1a1a1a !important;
}
[data-theme="dark"] #sample-3d-container {
  background: #2d2d2d !important;
  border-color: #4a4a4a !important;
}
/* Dark mode panels - override inline styles */
[data-theme="dark"] div[style*="background: #f8f9fa"],
[data-theme="dark"] div[style*="background: #fff"],
[data-theme="dark"] div[style*="background: #f9f9f9"],
[data-theme="dark"] div[style*="background: #fafafa"],
[data-theme="dark"] div[style*="background: #f5f5f5"],
[data-theme="dark"] div[style*="background: white"] {
  background-color: #2d2d2d !important;
  border-color: #4a4a4a !important;
  color: #e8e8e8;
}
[data-theme="dark"] div[style*="background: #fff8e8"],
[data-theme="dark"] div[style*="background: #f0f8ff"],
[data-theme="dark"] div[style*="background: #f0e8ff"],
[data-theme="dark"] div[style*="background: #ffe8f0"],
[data-theme="dark"] div[style*="background: #e8f4e8"],
[data-theme="dark"] div[style*="background: #e8e8f4"],
[data-theme="dark"] div[style*="background: #fff3cd"] {
  background-color: #2d2d2d !important;
  border-color: #4a4a4a !important;
  color: #e8e8e8;
}
/* Specific panel IDs for reliable dark mode */
[data-theme="dark"] #iid-uniform-params,
[data-theme="dark"] #iid-bernoulli-params,
[data-theme="dark"] #iid-exponential-params,
[data-theme="dark"] #iid-pareto-params,
[data-theme="dark"] #iid-geometric-params,
[data-theme="dark"] #weights-tables,
[data-theme="dark"] #aztec-vertex-info,
[data-theme="dark"] #vertex-info,
[data-theme="dark"] #mathematica-output,
[data-theme="dark"] #face-weights-output {
  background-color: #2d2d2d !important;
  border-color: #4a4a4a !important;
  color: #e8e8e8;
}
[data-theme="dark"] span[style*="color: #666"],
[data-theme="dark"] span[style*="color: #555"],
[data-theme="dark"] div[style*="color: #666"],
[data-theme="dark"] div[style*="color: #555"] {
  color: #aaa !important;
}
[data-theme="dark"] strong {
  color: #e8e8e8;
}
[data-theme="dark"] label {
  color: #e8e8e8;
}
</style>

<script src="/js/colorschemes.js"></script>
<script src="https://cdn.jsdelivr.net/npm/three@0.132.2/build/three.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/three@0.132.2/examples/js/controls/OrbitControls.js"></script>
<script src="/js/2025-12-11-t-embedding-arbitrary-weights.js"></script>

<script>
(function() {
  const loadingMsg = document.getElementById('loading-msg');
  const stepwiseCanvas = document.getElementById('stepwise-temb-canvas');
  const stepwiseCtx = stepwiseCanvas.getContext('2d');
  const aztecCanvas = document.getElementById('aztec-graph-canvas');
  const aztecCtx = aztecCanvas.getContext('2d');
  const main3DCanvas = document.getElementById('main-temb-3d-canvas');
  const main3DCtx = main3DCanvas.getContext('2d');

  // 3D view state (rotation angles in radians, zoom, pan)
  let view3DRotX = -0.6;  // Rotation around X axis (tilt)
  let view3DRotZ = 0.5;   // Rotation around Z axis (spin)
  let view3DZoom = 1.0;
  let view3DPanX = 0, view3DPanY = 0;  // Pan offset in screen pixels
  let view3DIsDragging = false;
  let view3DIsPanning = false;  // Cmd+drag panning mode
  let view3DLastX = 0, view3DLastY = 0;
  let mainViewIs3D = false;  // Toggle between 2D and 3D view
  let view3DPerspective = false;  // false = orthographic, true = perspective
  let view3DPresetIndex = 0;  // Current visual preset index
  let view3DAutoRotate = false;  // Auto-rotate mode
  let view3DAutoRotateId = null;  // Animation frame ID

  // 3D Visual Presets
  const VISUAL_PRESETS_3D = [
    {
      name: 'Default',
      icon: '☀️',
      background: '#fafafa',
      baseColor: { r: 220, g: 225, b: 235 },
      ambient: 0.25,
      lights: [
        { dir: { x: 0.5, y: 0.7, z: 0.5 }, intensity: 0.35 },
        { dir: { x: -0.6, y: 0.3, z: -0.4 }, intensity: 0.20 },
        { dir: { x: 0.0, y: 1.0, z: 0.0 }, intensity: 0.15 },
        { dir: { x: 0.3, y: -0.5, z: 0.6 }, intensity: 0.10 }
      ],
      edgeColor: '#000',
      vertexColor: '#000'
    },
    {
      name: 'Clean',
      icon: '✨',
      background: '#ffffff',
      baseColor: { r: 245, g: 245, b: 250 },
      ambient: 0.35,
      lights: [
        { dir: { x: 0.0, y: 1.0, z: 0.3 }, intensity: 0.45 },
        { dir: { x: -0.5, y: 0.3, z: -0.5 }, intensity: 0.15 }
      ],
      edgeColor: '#333',
      vertexColor: '#333'
    },
    {
      name: 'Mathematical',
      icon: '📐',
      background: '#ffffff',
      baseColor: { r: 255, g: 255, b: 255 },
      ambient: 0.5,
      lights: [
        { dir: { x: 0.0, y: 1.0, z: 0.0 }, intensity: 0.35 },
        { dir: { x: 0.5, y: 0.5, z: 0.5 }, intensity: 0.15 }
      ],
      edgeColor: '#000',
      vertexColor: '#000'
    },
    {
      name: 'Dramatic',
      icon: '🎭',
      background: '#1a1a2e',
      baseColor: { r: 180, g: 190, b: 220 },
      ambient: 0.15,
      lights: [
        { dir: { x: 0.7, y: 0.5, z: 0.3 }, intensity: 0.60 },
        { dir: { x: -0.3, y: 0.8, z: -0.2 }, intensity: 0.20 },
        { dir: { x: -0.5, y: -0.3, z: 0.5 }, intensity: 0.10 }
      ],
      edgeColor: '#444',
      vertexColor: '#666'
    },
    {
      name: 'Warm',
      icon: '🌅',
      background: '#fff8f0',
      baseColor: { r: 255, g: 235, b: 220 },
      ambient: 0.30,
      lights: [
        { dir: { x: 0.6, y: 0.6, z: 0.4 }, intensity: 0.40 },
        { dir: { x: -0.4, y: 0.5, z: -0.3 }, intensity: 0.20 },
        { dir: { x: 0.0, y: 1.0, z: 0.0 }, intensity: 0.10 }
      ],
      edgeColor: '#664433',
      vertexColor: '#553322'
    },
    {
      name: 'Wireframe',
      icon: '🔲',
      background: '#ffffff',
      baseColor: { r: 200, g: 200, b: 200 },
      ambient: 0.5,
      lights: [
        { dir: { x: 0.0, y: 1.0, z: 0.0 }, intensity: 0.5 }
      ],
      edgeColor: '#000000',
      vertexColor: '#333333',
      showFaces: false
    }
  ];

  // T-embedding data
  let tembData = null;
  let wasmReady = false;
  let isComputing = false;  // Flag to prevent re-entrancy during computation

  // Hard cap on n
  const MAX_N = 1500;

  // Step-by-step visualization is only available for n <= this threshold
  const STEP_BY_STEP_MAX_N = 15;

  // Full T_0,...,T_k precomputation is convenient for small/GIF use cases,
  // but it stores O(n^3) vertices.  Large interactive runs only materialize
  // the final level, which keeps n≈300 usable on iOS Safari.
  const FULL_TEMB_PRECOMPUTE_MAX_N = 102;  // final k <= 100

  // Helper to parse and clamp n input
  function parseN() {
    let n = parseInt(document.getElementById('n-input').value) || 6;
    n = Math.max(1, Math.min(MAX_N, n));
    document.getElementById('n-input').value = n;  // Update input to show clamped value
    return n;
  }

  // Update stepwise and Mathematica section visibility based on n
  function updateStepwiseSectionForN(n) {
    const stepSection = document.getElementById('stepwise-section');
    const stepContent = document.getElementById('stepwise-content');
    const stepMsg = document.getElementById('stepwise-large-n-msg');
    const mathSection = document.getElementById('mathematica-section');
    const mathContent = document.getElementById('mathematica-content');
    const mathMsg = document.getElementById('mathematica-large-n-msg');

    if (n > STEP_BY_STEP_MAX_N) {
      // Large n: collapse sections, show messages, hide content
      stepSection.removeAttribute('open');
      stepMsg.style.display = 'block';
      stepContent.style.display = 'none';

      mathSection.removeAttribute('open');
      mathMsg.style.display = 'block';
      mathContent.style.display = 'none';
    } else {
      // Small n: allow sections to be open, hide messages, show content
      stepMsg.style.display = 'none';
      stepContent.style.display = 'block';

      mathMsg.style.display = 'none';
      mathContent.style.display = 'block';
    }
  }

  // Update V/E controls based on n for appropriate sizing
  // Reference: n=6, V=3, E=2 work well; scale inversely with n
  function updateVEForN(n) {
    const baseN = 6;
    const baseV = 3;
    const baseE = 2;

    const newV = (baseV * baseN / n).toFixed(1);
    const newE = (baseE * baseN / n).toFixed(1);

    document.getElementById('main-2d-vertex-size').value = newV;
    document.getElementById('main-2d-edge-thickness').value = newE;
    document.getElementById('temb-vertex-size').value = newV;
    document.getElementById('temb-edge-thickness').value = newE;
  }

  // WASM function wrappers
  let setN, initCoefficients, computeTembedding, freeString;
  let generateAztecGraph, getAztecGraphJSON, getAztecFacesJSON, getStoredFaceWeightsJSON, getBetaRatiosJSON, getTembeddingLevelJSON, getOrigamiLevelJSON;
  let getFirstReductionJSON;  // Export reduced graph after first 5 steps
  let applyExternalWeights;  // Golden bridge: JS sends weights to C++
  let resetAztecGraphPreservingWeights, setAztecGraphLevel;
  let aztecGraphStepDown, aztecGraphStepUp, getAztecReductionStep, getAztecLevel, canAztecStepUp, canAztecStepDown;
  let getComputeTimeMs;
  let clearTembLevels;
  let clearStoredWeightsExport;

  const parsedTembLevelCache = new Map();
  const parsedOrigamiLevelCache = new Map();
  const PARSED_LEVEL_CACHE_MAX_ENTRIES = 4;

  function clearParsedLevelCaches() {
    parsedTembLevelCache.clear();
    parsedOrigamiLevelCache.clear();
  }

  function rememberParsedLevel(cache, k, data) {
    if (cache.has(k)) cache.delete(k);
    cache.set(k, data);
    while (cache.size > PARSED_LEVEL_CACHE_MAX_ENTRIES) {
      cache.delete(cache.keys().next().value);
    }
    return data;
  }

  function getParsedTembLevel(k) {
    if (parsedTembLevelCache.has(k)) return parsedTembLevelCache.get(k);
    const ptr = getTembeddingLevelJSON(k);
    const json = Module.UTF8ToString(ptr);
    freeString(ptr);
    return rememberParsedLevel(parsedTembLevelCache, k, JSON.parse(json));
  }

  function getParsedOrigamiLevel(k) {
    if (parsedOrigamiLevelCache.has(k)) return parsedOrigamiLevelCache.get(k);
    const ptr = getOrigamiLevelJSON(k);
    const json = Module.UTF8ToString(ptr);
    freeString(ptr);
    return rememberParsedLevel(parsedOrigamiLevelCache, k, JSON.parse(json));
  }

  // Track current weight mode: 0=All 1's (uniform), 1=Random IID, 2=Layered, 3=Gamma, 4=Periodic
  let currentWeightMode = 1;  // Default to Random IID
  let manualWeightsActive = false;  // Imported edge weights should still run folding

  // Classify face type based on centroid coordinates and current face count
  // Returns: {type: 'ROOT'|'alpha_top'|'alpha_bottom'|'alpha_left'|'alpha_right'|'beta'|'gamma', k: number, i: number, j: number}
  function classifyFace(cx, cy, numFaces) {
    // Determine k from face count: numFaces = 2k² + 2k + 1
    // Solve: k = (-1 + sqrt(2*numFaces - 1)) / 2
    let k = -1;
    for (let testK = 0; testK <= 20; testK++) {
      if (2*testK*testK + 2*testK + 1 === numFaces) {
        k = testK;
        break;
      }
    }

    // Use raw coordinates for classification (may be non-integer)
    const i = Math.round(cx);
    const j = Math.round(cy);
    const absI = Math.abs(cx);
    const absJ = Math.abs(cy);
    const absSumRaw = absI + absJ;
    const absSum = Math.abs(i) + Math.abs(j);

    if (k < 0) return {type: 'unknown', k: -1, i, j};

    // For k=0, only ROOT (single face near origin)
    if (k === 0) {
      return {type: 'ROOT', k: 0, i, j};
    }

    // For k >= 1, classify based on position
    // Alpha: on axes, at distance k from origin (|i|+|j| ≈ k with i≈0 or j≈0)
    const tol = 0.6;
    if (absI < tol && absJ > k - tol) {
      return {type: cy > 0 ? 'alpha_top' : 'alpha_bottom', k, i, j};
    }
    if (absJ < tol && absI > k - tol) {
      return {type: cx > 0 ? 'alpha_right' : 'alpha_left', k, i, j};
    }

    // Beta: diagonal positions, |i|+|j| ≈ k, both i and j non-zero
    if (Math.abs(absSumRaw - k) < tol && absI > tol && absJ > tol) {
      return {type: 'beta', k, i, j};
    }

    // Gamma: inner positions, |i|+|j| < k
    if (absSumRaw < k - tol) {
      return {type: 'gamma', k, i, j};
    }

    // If close to boundary but not matching other types, likely beta
    if (Math.abs(absSumRaw - k) < 1.0) {
      return {type: 'beta', k, i, j};
    }

    return {type: 'unknown', k, i, j};
  }

  // T-embedding from face weights state
  let currentTembLevelData = null;  // Data from getTembeddingLevelJSON
  let tembFromFaceWeightsK = -1;    // Current k level computed

  // Check if face count corresponds to a checkpoint: numFaces = 2k² + 2k + 1
  function faceCountToK(numFaces) {
    for (let k = 0; k <= 20; k++) {
      if (2*k*k + 2*k + 1 === numFaces) return k;
    }
    return -1;  // Not a checkpoint
  }

  // Render T-embedding level from face weights on stepwise canvas
  function renderTembFromFaceWeights() {
    const dpr = window.devicePixelRatio || 1;
    const rect = stepwiseCanvas.getBoundingClientRect();
    stepwiseCanvas.width = rect.width * dpr;
    stepwiseCanvas.height = rect.height * dpr;
    stepwiseCtx.scale(dpr, dpr);

    stepwiseCtx.fillStyle = '#fafafa';
    stepwiseCtx.fillRect(0, 0, rect.width, rect.height);

    if (!currentTembLevelData || !currentTembLevelData.vertices || currentTembLevelData.vertices.length === 0) {
      stepwiseCtx.fillStyle = '#666';
      stepwiseCtx.font = '14px sans-serif';
      stepwiseCtx.textAlign = 'center';
      const msg = tembFromFaceWeightsK >= 0 ?
        `T_${tembFromFaceWeightsK} not yet computed` :
        'Not at a weight checkpoint';
      stepwiseCtx.fillText(msg, rect.width / 2, rect.height / 2);
      return;
    }

    const vertices = currentTembLevelData.vertices;
    const k = currentTembLevelData.k;

    // Find bounds
    let minRe = Infinity, maxRe = -Infinity;
    let minIm = Infinity, maxIm = -Infinity;
    for (const v of vertices) {
      minRe = Math.min(minRe, v.re);
      maxRe = Math.max(maxRe, v.re);
      minIm = Math.min(minIm, v.im);
      maxIm = Math.max(maxIm, v.im);
    }

    const rangeRe = maxRe - minRe || 1;
    const rangeIm = maxIm - minIm || 1;
    const centerRe = (minRe + maxRe) / 2;
    const centerIm = (minIm + maxIm) / 2;

    const padding = 60;
    const scaleX = (rect.width - 2 * padding) / rangeRe;
    const scaleY = (rect.height - 2 * padding) / rangeIm;
    const baseScale = Math.min(scaleX, scaleY);
    const scale = baseScale * stepwiseZoom;

    const cx = rect.width / 2 + stepwisePanX * stepwiseZoom;
    const cy = rect.height / 2 + stepwisePanY * stepwiseZoom;

    stepwiseCtx.save();
    stepwiseCtx.translate(cx, cy);

    // Create vertex map by (i,j)
    const vertexMap = {};
    for (const v of vertices) {
      vertexMap[`${v.i},${v.j}`] = v;
    }

    // Get control values for vertex size and edge thickness
    const tembVertexSizeControl = parseFloat(document.getElementById('temb-vertex-size').value) || 1.5;
    const tembEdgeThicknessControl = parseFloat(document.getElementById('temb-edge-thickness').value) || 1.5;
    const uniformEdgeWidth = Math.max(tembEdgeThicknessControl, scale / 300 * tembEdgeThicknessControl);

    // Draw edges based on T_k structure
    stepwiseCtx.strokeStyle = '#333';
    stepwiseCtx.lineWidth = uniformEdgeWidth;

    function drawTembEdge(i1, j1, i2, j2) {
      const v1 = vertexMap[`${i1},${j1}`];
      const v2 = vertexMap[`${i2},${j2}`];
      if (v1 && v2) {
        stepwiseCtx.beginPath();
        stepwiseCtx.moveTo((v1.re - centerRe) * scale, -(v1.im - centerIm) * scale);
        stepwiseCtx.lineTo((v2.re - centerRe) * scale, -(v2.im - centerIm) * scale);
        stepwiseCtx.stroke();
      }
    }

    // Draw T_k edges - same logic as renderStepwiseTemb
    // Interior lattice edges
    stepwiseCtx.strokeStyle = '#333';
    stepwiseCtx.lineWidth = uniformEdgeWidth;

    for (const v of vertices) {
      const ii = v.i, jj = v.j;
      const absSum = Math.abs(ii) + Math.abs(jj);

      if (vertexMap[`${ii+1},${jj}`]) {
        const nAbsSum = Math.abs(ii+1) + Math.abs(jj);
        if (absSum <= k && nAbsSum <= k) {
          drawTembEdge(ii, jj, ii+1, jj);
        }
      }
      if (vertexMap[`${ii},${jj+1}`]) {
        const nAbsSum = Math.abs(ii) + Math.abs(jj+1);
        if (absSum <= k && nAbsSum <= k) {
          drawTembEdge(ii, jj, ii, jj+1);
        }
      }
    }

    // Boundary rhombus
    stepwiseCtx.strokeStyle = '#333';
    stepwiseCtx.lineWidth = uniformEdgeWidth;
    drawTembEdge(k+1, 0, 0, k+1);
    drawTembEdge(0, k+1, -(k+1), 0);
    drawTembEdge(-(k+1), 0, 0, -(k+1));
    drawTembEdge(0, -(k+1), k+1, 0);

    // External corners to alpha
    stepwiseCtx.strokeStyle = '#333';
    stepwiseCtx.lineWidth = uniformEdgeWidth;
    drawTembEdge(k+1, 0, k, 0);
    drawTembEdge(-(k+1), 0, -k, 0);
    drawTembEdge(0, k+1, 0, k);
    drawTembEdge(0, -(k+1), 0, -k);

    // Diagonal boundary
    stepwiseCtx.strokeStyle = '#333';
    stepwiseCtx.lineWidth = uniformEdgeWidth;
    for (let s = 0; s < k; s++) {
      drawTembEdge(k-s, s, k-s-1, s+1);
      drawTembEdge(-s, k-s, -(s+1), k-s-1);
      drawTembEdge(-(k-s), -s, -(k-s-1), -(s+1));
      drawTembEdge(s, -(k-s), s+1, -(k-s-1));
    }

    // Draw vertices
    const vertexRadius = Math.max(tembVertexSizeControl, scale / 800 * tembVertexSizeControl);
    for (const v of vertices) {
      const x = (v.re - centerRe) * scale;
      const y = -(v.im - centerIm) * scale;  // Flip y for standard math orientation

      stepwiseCtx.beginPath();
      stepwiseCtx.arc(x, y, vertexRadius, 0, Math.PI * 2);
      stepwiseCtx.fillStyle = (v.i === 0 && v.j === 0) ? '#ff0000' : '#000';
      stepwiseCtx.fill();

      // Label vertices
      stepwiseCtx.fillStyle = '#333';
      stepwiseCtx.font = `${Math.max(10, scale / 15)}px sans-serif`;
      stepwiseCtx.textAlign = 'center';
      stepwiseCtx.textBaseline = 'bottom';
      const label = `(${v.i},${v.j})`;
      stepwiseCtx.fillText(label, x, y - vertexRadius - 2);
    }

    stepwiseCtx.restore();

    // Title
    stepwiseCtx.fillStyle = '#333';
    stepwiseCtx.font = '14px sans-serif';
    stepwiseCtx.textAlign = 'left';
    stepwiseCtx.fillText(`T_${k} from face weights`, 10, 20);
  }

  // Update T-embedding display based on current face count
  function updateTembFromFaceWeights() {
    if (!wasmReady || !getTembeddingLevelJSON) {
      currentTembLevelData = null;
      tembFromFaceWeightsK = -1;
      renderTembFromFaceWeights();
      return;
    }

    // Get face count from the current Aztec graph
    let ptr = getAztecFacesJSON();
    let jsonStr = Module.UTF8ToString(ptr);
    freeString(ptr);
    let facesData = JSON.parse(jsonStr);
    const numFaces = facesData.faces ? facesData.faces.length : 0;

    const k = faceCountToK(numFaces);
    tembFromFaceWeightsK = k;

    if (k >= 0) {
      // At a checkpoint - compute T_k
      ptr = getTembeddingLevelJSON(k);
      jsonStr = Module.UTF8ToString(ptr);
      freeString(ptr);
      currentTembLevelData = JSON.parse(jsonStr);
    } else {
      currentTembLevelData = null;
    }

    renderTembFromFaceWeights();
  }

  // T-embedding k level state (for face weights based T_k)
  let currentK = 0;
  let maxK = 0;  // Updated based on stored face weights
  let currentSimulationN = 6;  // Track current simulation dimension for change detection

  // Vertex selection state
  let selectedVertex = null;
  let highlightedDeps = new Set();
  let vertexScreenPositions = [];

  // T-embedding vertex screen positions for click detection
  let tembVertexScreenPositions = [];
  let tembCurrentVertices = [];  // Store current vertices data

  // Canvas pan/zoom for T-embedding (stepwise)
  let stepwiseZoom = 1.0;
  let stepwisePanX = 0, stepwisePanY = 0;
  let stepwiseIsPanning = false;
  let stepwiseLastPanX = 0, stepwiseLastPanY = 0;

  // Canvas pan/zoom for main 2D T-embedding
  let main2DZoom = 1.0;
  let main2DPanX = 0, main2DPanY = 0;
  let main2DIsPanning = false;
  let main2DLastPanX = 0, main2DLastPanY = 0;
  let main2DVertexScreenPositions = [];  // Store vertex positions for click detection
  let main2DSelectedVertex = null;  // Currently selected vertex for display
  let lastDragRenderParams = null;  // Store render params for w₀ dragging

  // ========== AZTEC DIAMOND GRAPH STATE ==========
  let aztecLevel = 3;
  let aztecReductionStep = 0;  // 0=original, 1=gauge, 2=contracted, 3=finalized
  let aztecVertices = [];
  let aztecEdges = [];
  let aztecBlackQuadCenters = [];  // Centers of black quads (for shading at step 8+)
  let aztecZoom = 1.33;
  let aztecPanX = 0, aztecPanY = 0;
  let aztecIsPanning = false;
  let aztecDidPan = false;
  let aztecLastPanX = 0, aztecLastPanY = 0;
  let aztecVertexScreenPositions = [];
  let aztecEdgeScreenPositions = [];
  let aztecFaceScreenPositions = [];
  let selectedAztecVertex = null;
  let selectedAztecEdge = null;
  let selectedAztecFace = null;

  // Initialize Aztec graph (calls C++ via WASM)
  function initAztecGraph(k) {
    if (!wasmReady) return;

    // Generate graph in C++
    generateAztecGraph(k);

    // Get JSON from C++
    let ptr = getAztecGraphJSON();
    let jsonStr = Module.UTF8ToString(ptr);
    freeString(ptr);
    let graphData = JSON.parse(jsonStr);

    aztecLevel = graphData.level;
    aztecReductionStep = graphData.reductionStep || 0;
    aztecVertices = graphData.vertices;
    aztecBlackQuadCenters = graphData.blackQuadCenters || [];

    // Convert edges from index-based to coordinate-based for rendering
    aztecEdges = graphData.edges.map(e => ({
      x1: aztecVertices[e.v1].x,
      y1: aztecVertices[e.v1].y,
      x2: aztecVertices[e.v2].x,
      y2: aztecVertices[e.v2].y,
      weight: e.weight,
      isHorizontal: e.isHorizontal,
      gaugeTransformed: e.gaugeTransformed || false
    }));

    updateAztecUI();
    renderAztecGraph();
  }

  // Update Aztec UI state (button states and step description)
  function updateAztecUI() {
    // Update button states
    if (wasmReady) {
      document.getElementById('aztec-up-btn').disabled = !canAztecStepUp();
      document.getElementById('aztec-down-btn').disabled = !canAztecStepDown();
      document.getElementById('aztec-fast-down-btn').disabled = !canAztecStepDown();
      document.getElementById('aztec-fast-up-btn').disabled = !canAztecStepUp();
    }
  }

  // Get step description text
  function getAztecStepDesc() {
    const stepDescs = {
      0: `Level ${aztecLevel}: Original Aztec diamond graph`,
      1: `Level ${aztecLevel}: Step 1 — Black gauge transform`,
      2: `Level ${aztecLevel}: Step 2 — White gauge transform`,
      3: `Level ${aztecLevel}: Step 3 — Contract boundary vertices`,
      4: `Level ${aztecLevel}: Step 4 — Black contraction (merge diagonal)`,
      5: `Level ${aztecLevel}: Step 5 — White contraction (merge diagonal)`,
      6: `Level ${aztecLevel}: Fold 1 — Shading (mark faces)`,
      7: `Level ${aztecLevel}: Fold 2 — Mark diagonal vertices`,
      8: `Level ${aztecLevel}: Fold 3 — Split green vertices`,
      9: `Level ${aztecLevel}: Fold 3b — Diagonal gauge transform`,
      10: `Level ${aztecLevel}: Fold 4 — Urban renewal`,
      11: `Level ${aztecLevel}: Fold 5 — Combine double edges`
    };
    return stepDescs[aztecReductionStep] || `Level ${aztecLevel}: Step ${aztecReductionStep}`;
  }

  // Refresh Aztec graph state from C++
  function refreshAztecFromCpp() {
    let ptr = getAztecGraphJSON();
    let jsonStr = Module.UTF8ToString(ptr);
    freeString(ptr);
    let graphData = JSON.parse(jsonStr);

    aztecLevel = graphData.level;
    aztecReductionStep = graphData.reductionStep || 0;
    aztecVertices = graphData.vertices;
    aztecBlackQuadCenters = graphData.blackQuadCenters || [];
    aztecEdges = graphData.edges.map(e => ({
      x1: aztecVertices[e.v1].x,
      y1: aztecVertices[e.v1].y,
      x2: aztecVertices[e.v2].x,
      y2: aztecVertices[e.v2].y,
      weight: e.weight,
      isHorizontal: e.isHorizontal,
      gaugeTransformed: e.gaugeTransformed || false
    }));

    updateAztecUI();
    renderAztecGraph();
    updateFaceWeightsOutput();
  }

  // Get the reduced graph after first 5 steps (gauge transforms + contractions)
  // Returns: { level, reductionStep, vertices: [{x, y, isWhite}], edges: [{v1, v2, weight, x1, y1, x2, y2, isHorizontal}] }
  // This is the graph state before the "Fold" steps begin
  function getFirstReduction() {
    if (!wasmReady) return null;
    let ptr = getFirstReductionJSON();
    let jsonStr = Module.UTF8ToString(ptr);
    freeString(ptr);
    return JSON.parse(jsonStr);
  }

  // Expose getFirstReduction globally for console access
  window.getFirstReduction = getFirstReduction;

  // Render Aztec diamond graph
  function renderAztecGraph() {
    const dpr = window.devicePixelRatio || 1;
    const rect = aztecCanvas.getBoundingClientRect();
    aztecCanvas.width = rect.width * dpr;
    aztecCanvas.height = rect.height * dpr;
    aztecCtx.scale(dpr, dpr);

    aztecCtx.fillStyle = '#fafafa';
    aztecCtx.fillRect(0, 0, rect.width, rect.height);

    // Draw step description floating on canvas (upper left corner)
    const stepDesc = getAztecStepDesc();
    aztecCtx.font = '11px sans-serif';
    aztecCtx.fillStyle = 'rgba(100, 100, 100, 0.9)';
    aztecCtx.textAlign = 'left';
    aztecCtx.textBaseline = 'top';
    aztecCtx.fillText(stepDesc, 8, 8);

    if (aztecVertices.length === 0) return;

    const k = aztecLevel;
    const padding = 40;
    const range = 2 * k + 2;
    const baseScale = Math.min(rect.width - 2 * padding, rect.height - 2 * padding) / range;
    const scale = baseScale * aztecZoom;

    const cx = rect.width / 2 + aztecPanX * aztecZoom;
    const cy = rect.height / 2 + aztecPanY * aztecZoom;

    aztecCtx.save();
    aztecCtx.translate(cx, cy);

    const showWeights = document.getElementById('show-aztec-weights-chk').checked;

    // Draw shaded black quads (faces containing purple stars)
    if (aztecReductionStep >= 6) {
      // For each black quad center, find the 4 closest vertices and draw as quad
      for (const center of aztecBlackQuadCenters) {
        // Get all vertices with their distances to center
        const vertsWithDist = aztecVertices.map(v => ({
          x: v.x, y: v.y,
          dist: Math.hypot(v.x - center.x, v.y - center.y)
        }));

        // Sort by distance and take the 4 closest
        vertsWithDist.sort((a, b) => a.dist - b.dist);
        const quadVerts = vertsWithDist.slice(0, 4);

        // Sort by angle around center to get correct winding order
        quadVerts.sort((a, b) => {
          const angleA = Math.atan2(a.y - center.y, a.x - center.x);
          const angleB = Math.atan2(b.y - center.y, b.x - center.x);
          return angleA - angleB;
        });

        // Draw the shaded quad
        aztecCtx.fillStyle = 'rgba(100, 100, 100, 0.35)';
        aztecCtx.beginPath();
        aztecCtx.moveTo(quadVerts[0].x * scale, -quadVerts[0].y * scale);
        for (let i = 1; i < quadVerts.length; i++) {
          aztecCtx.lineTo(quadVerts[i].x * scale, -quadVerts[i].y * scale);
        }
        aztecCtx.closePath();
        aztecCtx.fill();
      }

      // Draw purple stars at black quad centers
      const drawStar = (cx, cy, r, points) => {
        aztecCtx.beginPath();
        for (let i = 0; i < points * 2; i++) {
          const radius = i % 2 === 0 ? r : r * 0.4;
          const angle = (i * Math.PI / points) - Math.PI / 2;
          const x = cx + radius * Math.cos(angle);
          const y = cy + radius * Math.sin(angle);
          if (i === 0) aztecCtx.moveTo(x, y);
          else aztecCtx.lineTo(x, y);
        }
        aztecCtx.closePath();
      };

      for (const center of aztecBlackQuadCenters) {
        const sx = center.x * scale;
        const sy = -center.y * scale;
        aztecCtx.fillStyle = 'rgba(128, 0, 128, 0.8)';
        drawStar(sx, sy, 8, 5);
        aztecCtx.fill();
        aztecCtx.strokeStyle = '#400040';
        aztecCtx.lineWidth = 1;
        aztecCtx.stroke();
      }
    }

    // Draw edges and store positions for click detection
    // Group edges by vertex pair to detect multi-edges
    const edgeGroups = new Map();
    for (let i = 0; i < aztecEdges.length; i++) {
      const e = aztecEdges[i];
      // Create canonical key for the vertex pair
      const key = e.x1 < e.x2 || (e.x1 === e.x2 && e.y1 < e.y2)
        ? `${e.x1},${e.y1}-${e.x2},${e.y2}`
        : `${e.x2},${e.y2}-${e.x1},${e.y1}`;
      if (!edgeGroups.has(key)) edgeGroups.set(key, []);
      edgeGroups.get(key).push({idx: i, edge: e});
    }

    aztecEdgeScreenPositions = [];


    for (const [key, edges] of edgeGroups) {
      const numEdges = edges.length;

      for (let j = 0; j < numEdges; j++) {
        const {idx, edge: e} = edges[j];

        // Highlight gauge-transformed edges
        if (e.gaugeTransformed) {
          aztecCtx.strokeStyle = '#ff6600';
          aztecCtx.lineWidth = Math.max(2, scale / 15);
        } else {
          aztecCtx.strokeStyle = '#333';
          aztecCtx.lineWidth = Math.max(1, scale / 30);
        }

        const x1 = e.x1 * scale, y1 = -e.y1 * scale;
        const x2 = e.x2 * scale, y2 = -e.y2 * scale;

        aztecCtx.beginPath();

        if (numEdges === 1) {
          // Single edge: draw straight line
          aztecCtx.moveTo(x1, y1);
          aztecCtx.lineTo(x2, y2);
        } else {
          // Multi-edge: draw as curved arc
          // Use consistent direction (normalize so "smaller" endpoint is first)
          let ex1 = x1, ey1 = y1, ex2 = x2, ey2 = y2;
          if (x1 > x2 || (x1 === x2 && y1 > y2)) {
            ex1 = x2; ey1 = y2; ex2 = x1; ey2 = y1;
          }
          const dx = ex2 - ex1, dy = ey2 - ey1;
          const len = Math.sqrt(dx * dx + dy * dy);
          if (len < 0.001) {
            // Skip degenerate edges
            aztecCtx.moveTo(x1, y1);
            aztecCtx.lineTo(x2, y2);
          } else {
            const perpX = -dy / len, perpY = dx / len;

            // Distribute curves symmetrically around the straight line
            const curveOffset = (j - (numEdges - 1) / 2) * Math.max(32, scale * 0.8);
            const ctrlX = (ex1 + ex2) / 2 + perpX * curveOffset;
            const ctrlY = (ey1 + ey2) / 2 + perpY * curveOffset;

            // Draw curved edge with distinct color for visibility
            aztecCtx.strokeStyle = ['#ff0000', '#0000ff', '#00ff00', '#ff00ff'][j % 4];
            aztecCtx.lineWidth = 3;

            aztecCtx.moveTo(x1, y1);
            aztecCtx.quadraticCurveTo(ctrlX, ctrlY, x2, y2);
          }
        }
        aztecCtx.stroke();

        // Compute midpoint (on curve for multi-edges)
        let midX, midY;
        if (numEdges === 1) {
          midX = (x1 + x2) / 2;
          midY = (y1 + y2) / 2;
        } else {
          // Use same normalized direction as curve drawing
          let ex1 = x1, ey1 = y1, ex2 = x2, ey2 = y2;
          if (x1 > x2 || (x1 === x2 && y1 > y2)) {
            ex1 = x2; ey1 = y2; ex2 = x1; ey2 = y1;
          }
          const dx = ex2 - ex1, dy = ey2 - ey1;
          const len = Math.sqrt(dx * dx + dy * dy);
          const perpX = -dy / len, perpY = dx / len;
          const curveOffset = (j - (numEdges - 1) / 2) * Math.max(32, scale * 0.8);
          midX = (x1 + x2) / 2 + perpX * curveOffset * 0.5;
          midY = (y1 + y2) / 2 + perpY * curveOffset * 0.5;
        }

        // Store edge midpoint for click detection
        aztecEdgeScreenPositions.push({
          idx: idx,
          screenX: midX + cx,
          screenY: midY + cy,
          edge: e
        });

        // Draw weight label in rectangular bubble
        if (showWeights) {
          const label = e.weight.toFixed(2);

          const fontSize = Math.max(8, Math.min(11, scale / 4));
          aztecCtx.font = `${fontSize}px sans-serif`;
          const textWidth = aztecCtx.measureText(label).width;
          const padX = 3, padY = 2;
          const boxW = textWidth + padX * 2;
          const boxH = fontSize + padY * 2;

          aztecCtx.fillStyle = '#fff';
          aztecCtx.fillRect(midX - boxW / 2, midY - boxH / 2, boxW, boxH);
          aztecCtx.strokeStyle = '#999';
          aztecCtx.lineWidth = 0.5;
          aztecCtx.strokeRect(midX - boxW / 2, midY - boxH / 2, boxW, boxH);

          aztecCtx.fillStyle = '#333';
          aztecCtx.textAlign = 'center';
          aztecCtx.textBaseline = 'middle';
          aztecCtx.fillText(label, midX, midY);
        }
      }
    }

    // Draw face weights
    const showFaceWeights = document.getElementById('show-face-weights-chk').checked;
    aztecFaceScreenPositions = [];  // Reset for click detection
    if (showFaceWeights && wasmReady && getAztecFacesJSON) {
      const ptr = getAztecFacesJSON();
      const jsonStr = Module.UTF8ToString(ptr);
      freeString(ptr);
      const faceWeights = JSON.parse(jsonStr);

      for (let idx = 0; idx < faceWeights.length; idx++) {
        const face = faceWeights[idx];
        const x = face.cx * scale;
        const y = -face.cy * scale;

        // Store screen position for click detection
        aztecFaceScreenPositions.push({
          idx: idx,
          screenX: x + cx,
          screenY: y + cy,
          face: face
        });

        // Check if this face is selected (compare by centroid since structure may differ)
        const isSelected = (selectedAztecFace !== null &&
                           Math.abs(selectedAztecFace.cx - face.cx) < 0.01 &&
                           Math.abs(selectedAztecFace.cy - face.cy) < 0.01);

        const label = face.weight.toFixed(2);
        const fontSize = Math.max(8, Math.min(11, scale / 4));
        aztecCtx.font = `${fontSize}px sans-serif`;
        const textWidth = aztecCtx.measureText(label).width;
        const padX = 3, padY = 2;
        const boxW = textWidth + padX * 2;
        const boxH = fontSize + padY * 2;

        // Light blue background (red if selected) to distinguish from edge weights
        aztecCtx.fillStyle = isSelected ? '#ffcccc' : '#e6f3ff';
        aztecCtx.fillRect(x - boxW / 2, y - boxH / 2, boxW, boxH);
        aztecCtx.strokeStyle = isSelected ? '#cc0000' : '#6699cc';
        aztecCtx.lineWidth = isSelected ? 1.5 : 0.5;
        aztecCtx.strokeRect(x - boxW / 2, y - boxH / 2, boxW, boxH);

        aztecCtx.fillStyle = isSelected ? '#cc0000' : '#003366';
        aztecCtx.textAlign = 'center';
        aztecCtx.textBaseline = 'middle';
        aztecCtx.fillText(label, x, y);
      }
    }

    // Draw vertices
    let vertexRadius = Math.max(4, scale / 8);
    if (aztecReductionStep == 8) vertexRadius /= 3;  // Smaller vertices at split step
    aztecVertexScreenPositions = [];

    for (let i = 0; i < aztecVertices.length; i++) {
      const v = aztecVertices[i];
      const x = v.x * scale;
      const y = -v.y * scale;

      // Store screen position for click detection
      aztecVertexScreenPositions.push({
        idx: i,
        screenX: x + cx,
        screenY: y + cy,
        vertex: v
      });

      const isSelected = (selectedAztecVertex === i);
      const inVgauge = v.inVgauge || false;
      const toContract = v.toContract || false;

      // Determine vertex size
      let radius = vertexRadius;
      if (isSelected) radius *= 1.5;
      if (toContract) radius *= 1.3;

      aztecCtx.beginPath();
      aztecCtx.arc(x, y, radius, 0, Math.PI * 2);

      if (isSelected) {
        // Selected vertex: red highlight
        aztecCtx.fillStyle = '#ff0000';
        aztecCtx.fill();
        aztecCtx.strokeStyle = '#cc0000';
        aztecCtx.lineWidth = 2;
        aztecCtx.stroke();
      } else if (toContract) {
        // Vertex to be contracted: orange fill
        aztecCtx.fillStyle = '#ff6600';
        aztecCtx.fill();
        aztecCtx.strokeStyle = '#cc4400';
        aztecCtx.lineWidth = 2;
        aztecCtx.stroke();
      } else if (inVgauge) {
        // V_gauge vertex: green ring
        aztecCtx.fillStyle = v.isWhite ? '#fff' : '#000';
        aztecCtx.fill();
        aztecCtx.strokeStyle = '#00cc00';
        aztecCtx.lineWidth = 3;
        aztecCtx.stroke();
      } else if (v.isWhite) {
        // White vertex: hollow with black outline
        aztecCtx.fillStyle = '#fff';
        aztecCtx.fill();
        aztecCtx.strokeStyle = '#000';
        aztecCtx.lineWidth = Math.max(1, scale / 30);
        aztecCtx.stroke();
      } else {
        // Black vertex: filled
        aztecCtx.fillStyle = '#000';
        aztecCtx.fill();
      }
    }

    aztecCtx.restore();
  }

  // Aztec graph step down: advance reduction step (slow, single step)
  function aztecTransformDown() {
    if (!wasmReady) return;
    aztecGraphStepDown();
    refreshAztecFromCpp();
  }

  // Aztec graph step up: restore previous state (slow, single step)
  function aztecTransformUp() {
    if (!wasmReady) return;
    aztecGraphStepUp();
    refreshAztecFromCpp();
  }

  // Fast forward: jump to next key state
  // Key states: Original(0) -> Step5 -> Fold5(11) -> next level Fold5 -> ... -> Level2 Fold1(6)
  function aztecFastForward() {
    if (!wasmReady) return;
    if (!canAztecStepDown()) return;

    const currentStep = getAztecReductionStep();

    if (currentStep < 5) {
      // Jump to step 5
      while (getAztecReductionStep() < 5 && canAztecStepDown()) {
        aztecGraphStepDown();
      }
    } else if (currentStep < 11) {
      // Jump to step 11 (Fold 5)
      while (getAztecReductionStep() < 11 && canAztecStepDown()) {
        aztecGraphStepDown();
      }
    } else {
      // At step 11, jump to next level's Fold 5 (or Level 2 Fold 1 if at level 3)
      // Step from 11 takes us to next level step 0, then continue to step 11 (or 6)
      if (canAztecStepDown()) {
        aztecGraphStepDown();  // Now at next level step 0
        // Check current level by refreshing
        refreshAztecFromCpp();
        const targetStep = (aztecLevel === 2) ? 6 : 11;
        while (getAztecReductionStep() < targetStep && canAztecStepDown()) {
          aztecGraphStepDown();
        }
      }
    }
    refreshAztecFromCpp();
  }

  // Fast backward: jump to previous key state
  // Key states: Level2 Fold1 <- ... <- LevelN-1 Fold5 <- LevelN Fold5 <- LevelN Step5 <- Original
  function aztecFastBackward() {
    if (!wasmReady) return;
    if (!canAztecStepUp()) return;

    const currentStep = getAztecReductionStep();
    const originalLevel = maxK + 2;  // The original Aztec diamond level

    if (currentStep === 0) {
      // At step 0 of original level - can't go back further
      // (shouldn't happen since canAztecStepUp would be false)
      return;
    } else if (currentStep <= 5 && aztecLevel === originalLevel) {
      // At original level steps 1-5: go back to step 0
      while (getAztecReductionStep() > 0 && canAztecStepUp()) {
        aztecGraphStepUp();
      }
    } else if (currentStep <= 11 && aztecLevel === originalLevel) {
      // At original level steps 6-11: go back to step 5
      while (getAztecReductionStep() > 5 && canAztecStepUp()) {
        aztecGraphStepUp();
      }
    } else {
      // At a reduced level: go back to previous (higher) level's step 11
      // Keep stepping up until we reach step 11 at a higher level
      const targetLevel = aztecLevel + 1;
      while (canAztecStepUp()) {
        aztecGraphStepUp();
        refreshAztecFromCpp();  // Update aztecLevel
        if (aztecLevel === targetLevel && getAztecReductionStep() === 11) break;
      }
    }
    refreshAztecFromCpp();
  }

  // Randomize all edge weights (JS only - C++ receives weights via applyExternalWeights)
  function randomizeWeights() {
    for (const e of aztecEdges) {
      e.weight = randomWeight();
    }
    renderAztecGraph();
  }

  // Handle click on Aztec graph canvas
  function handleAztecCanvasClick(e) {
    // Ignore click if we just panned
    if (aztecDidPan) {
      aztecDidPan = false;
      return;
    }

    const rect = aztecCanvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const clickX = (e.clientX - rect.left) * dpr;
    const clickY = (e.clientY - rect.top) * dpr;

    const vertexThreshold = 15 * dpr;
    const edgeThreshold = 20 * dpr;
    const faceThreshold = 18 * dpr;
    let closestVertex = null;
    let closestVertexDist = Infinity;
    let closestEdge = null;
    let closestEdgeDist = Infinity;
    let closestFace = null;
    let closestFaceDist = Infinity;

    // Check vertices first (highest priority)
    for (const vp of aztecVertexScreenPositions) {
      const dx = clickX - vp.screenX * dpr;
      const dy = clickY - vp.screenY * dpr;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < vertexThreshold && dist < closestVertexDist) {
        closestVertexDist = dist;
        closestVertex = vp;
      }
    }

    // Check faces if no vertex clicked (medium priority)
    if (!closestVertex) {
      for (const fp of aztecFaceScreenPositions) {
        const dx = clickX - fp.screenX * dpr;
        const dy = clickY - fp.screenY * dpr;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < faceThreshold && dist < closestFaceDist) {
          closestFaceDist = dist;
          closestFace = fp;
        }
      }
    }

    // Check edges if no vertex or face clicked
    if (!closestVertex && !closestFace) {
      for (const ep of aztecEdgeScreenPositions) {
        const dx = clickX - ep.screenX * dpr;
        const dy = clickY - ep.screenY * dpr;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < edgeThreshold && dist < closestEdgeDist) {
          closestEdgeDist = dist;
          closestEdge = ep;
        }
      }
    }

    const infoDiv = document.getElementById('aztec-vertex-info');

    if (closestVertex) {
      selectedAztecVertex = closestVertex.idx;
      selectedAztecEdge = null;
      selectedAztecFace = null;
      const v = closestVertex.vertex;
      // i + j + k parity determines color
      const i = Math.round(v.x - 0.5);
      const j = Math.round(v.y - 0.5);
      const parity = (i + j + aztecLevel) % 2;
      const colorType = v.isWhite ? `white (i+j+k = ${i}+${j}+${aztecLevel} = ${i+j+aztecLevel} even)`
                                  : `black (i+j+k = ${i}+${j}+${aztecLevel} = ${i+j+aztecLevel} odd)`;
      infoDiv.innerHTML = `<strong>V:</strong> (${v.x}, ${v.y}) &nbsp; | &nbsp; <strong>Color:</strong> ${colorType}`;
    } else if (closestFace) {
      selectedAztecFace = closestFace.face;
      selectedAztecVertex = null;
      selectedAztecEdge = null;
      const face = closestFace.face;
      const numFaces = aztecFaceScreenPositions.length;
      const faceClass = classifyFace(face.cx, face.cy, numFaces);
      let typeStr = faceClass.type;
      if (faceClass.type === 'beta' || faceClass.type === 'gamma') {
        typeStr = `${faceClass.type}(${faceClass.i},${faceClass.j})`;
      }
      const genStr = faceClass.k >= 0 ? `k=${faceClass.k}` : '';
      const weightStr = face.weight !== undefined ? face.weight.toFixed(6) : '?';
      infoDiv.innerHTML = `<strong>Type:</strong> ${typeStr} &nbsp; | &nbsp; <strong>Gen:</strong> ${genStr} &nbsp; | &nbsp; <strong>Center:</strong> (${face.cx.toFixed(2)}, ${face.cy.toFixed(2)}) &nbsp; | &nbsp; <strong>Weight:</strong> ${weightStr}`;
    } else if (closestEdge) {
      selectedAztecEdge = closestEdge.idx;
      selectedAztecVertex = null;
      selectedAztecFace = null;
      const edge = closestEdge.edge;
      const preciseWeight = edge.weight.toFixed(10);
      const orient = edge.isHorizontal ? 'horizontal' : 'vertical';
      const status = edge.gaugeTransformed ? ' (gauge transformed)' : '';
      infoDiv.innerHTML = `<strong>E:</strong> (${edge.x1}, ${edge.y1}) — (${edge.x2}, ${edge.y2}) &nbsp; | &nbsp; <strong>Weight:</strong> ${preciseWeight}${status}`;
    } else {
      selectedAztecVertex = null;
      selectedAztecEdge = null;
      selectedAztecFace = null;
      infoDiv.innerHTML = '<em>Click on a vertex, edge, or face weight to see details</em>';
    }

    renderAztecGraph();
  }

  // ========== T-EMBEDDING CODE (unchanged) ==========

  // Initialize geometry module function bindings
  function initGeometryFunctions(mod) {
    setN = mod.cwrap('setN', null, ['number']);
    initCoefficients = mod.cwrap('initCoefficients', null, []);
    computeTembedding = mod.cwrap('computeTembedding', null, []);
    freeString = mod.cwrap('freeString', null, ['number']);

    // Aztec graph functions
    generateAztecGraph = mod.cwrap('generateAztecGraph', null, ['number']);
    getAztecGraphJSON = mod.cwrap('getAztecGraphJSON', 'number', []);
    getFirstReductionJSON = mod.cwrap('getFirstReductionJSON', 'number', []);
    getAztecFacesJSON = mod.cwrap('getAztecFacesJSON', 'number', []);
    getStoredFaceWeightsJSON = mod.cwrap('getStoredFaceWeightsJSON', 'number', []);
    getBetaRatiosJSON = mod.cwrap('getBetaRatiosJSON', 'number', []);
    getTembeddingLevelJSON = mod.cwrap('getTembeddingLevelJSON', 'number', ['number']);
    getOrigamiLevelJSON = mod.cwrap('getOrigamiLevelJSON', 'number', ['number']);
    applyExternalWeights = mod.cwrap('applyExternalWeights', null, ['number', 'number']);
    resetAztecGraphPreservingWeights = mod.cwrap('resetAztecGraphPreservingWeights', null, []);
    setAztecGraphLevel = mod.cwrap('setAztecGraphLevel', null, ['number']);
    aztecGraphStepDown = mod.cwrap('aztecGraphStepDown', null, []);
    aztecGraphStepUp = mod.cwrap('aztecGraphStepUp', null, []);
    getAztecReductionStep = mod.cwrap('getAztecReductionStep', 'number', []);
    getAztecLevel = mod.cwrap('getAztecLevel', 'number', []);
    canAztecStepUp = mod.cwrap('canAztecStepUp', 'number', []);
    canAztecStepDown = mod.cwrap('canAztecStepDown', 'number', []);
    getComputeTimeMs = mod.cwrap('getComputeTimeMs', 'number', []);
    clearTembLevels = mod.cwrap('clearTembLevels', null, []);
    clearStoredWeightsExport = mod.cwrap('clearStoredWeightsExport', null, []);
  }

  // Load both WASM modules in parallel
  async function loadAllWasmModules() {
    loadingMsg.style.display = 'block';
    loadingMsg.innerHTML = '⏳ Loading WASM modules...';

    // Promise for geometry module
    const geometryPromise = new Promise((resolve) => {
      const checkModule = () => {
        if (typeof Module === 'undefined') {
          setTimeout(checkModule, 50);
          return;
        }
        if (Module.calledRun) {
          resolve(Module);
        } else {
          Module.onRuntimeInitialized = () => resolve(Module);
        }
      };
      checkModule();
    });

    // Promise for shuffling module
    const shufflingPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/js/2025-12-11-t-embedding-shuffling.js';
      script.onload = async () => {
        try {
          const mod = await createShufflingModule();
          resolve(mod);
        } catch (e) {
          reject(e);
        }
      };
      script.onerror = () => reject(new Error('Failed to load shuffling module'));
      document.head.appendChild(script);
    });

    try {
      // Load both modules in parallel
      const [geometryModule, shufflingMod] = await Promise.all([geometryPromise, shufflingPromise]);

      // Initialize geometry functions
      initGeometryFunctions(geometryModule);

      // Initialize shuffling functions
      shufflingModule = shufflingMod;
      initShufflingFunctions();

      // Both modules ready
      wasmReady = true;

      // Auto-compute on load with selected preset weights
      const n = parseN();
      currentSimulationN = n;
      setN(n);

      // Update stepwise section visibility based on n
      updateStepwiseSectionForN(n);

      // Auto-compute T-embedding on load
      initAztecGraph(n);
      applyMasterWeightsToGeometry(n);
      computeAndDisplay();

      // Generate initial sample
      generateRandomSample();

      // Hide loading message
      loadingMsg.style.display = 'none';
    } catch (error) {
      loadingMsg.innerHTML = '❌ Error loading WASM: ' + error.message;
      loadingMsg.style.background = '#fee';
      loadingMsg.style.borderColor = '#c00';
      console.error('WASM loading failed:', error);
    }
  }

  // ========== RANDOM SAMPLE SHUFFLING ==========

  // Sample state
  let shufflingModule = null;
  let simulateAztecWithWeightMatrix = null;
  let simulateAztecGammaDirect = null;
  let simulateAztecPeriodicDirect = null;
  let simulateAztecIIDDirect = null;
  let simulateAztecDoubleDimer = null;
  let shufflingFreeString = null;
  let shufflingGetProgress = null;
  let sampleDominoes = [];
  let sampleDominoes2 = [];  // Second configuration for double dimer mode
  let doubleDimerMode = false;
  let sampleDoubleDimerEnvironmentMode = 'quenched';
  let minLoopLength = 2;
  let sampleZoom = 1.0;
  let samplePanX = 0, samplePanY = 0;
  let samplePaletteIndex = 0;  // Default to first palette
  let sample2DRenderer = null;
  let activeRandomSampleRequestId = 0;
  let activeUserVisibleSampleRequestId = 0;
  let sampleProgressInterval = null;
  let sampleProgressLabel = 'Sampling';
  const SAMPLE_MAX_N = 1500;
  const SAMPLE_HEIGHT_FUNCTION_MAX_DOMINOES = 130000;
  const SAMPLE_2D_EXACT_RENDER_LIMIT = 50;
  const SAMPLE_2D_CACHE_MAX_PX = 4096;
  const SAMPLE_2D_CACHE_PADDING = 4;
  const SAMPLE_2D_HIRES_MULTIPLIER = 2;
  const sampleDoubleDimerLoopCache = {
    config1: null,
    config2: null,
    base: null,
    drawableMinLoopLength: null,
    drawableEdges: null
  };
  const sampleDoubleDimerHeightDiffCache = {
    config1: null,
    config2: null,
    diff: null
  };

  // Height function visualization for double dimer
  let heightFunctionScene = null;
  let heightFunctionCamera = null;
  let heightFunctionRenderer = null;
  let heightFunctionControls = null;
  let heightFunctionGroup = null;
  let heightFunctionActive = false;
  let heightFunctionAnimating = false;
  let heightFunctionInitTimer = null;

  function invalidateSampleHeightFunctionCache() {
    sampleDoubleDimerHeightDiffCache.config1 = null;
    sampleDoubleDimerHeightDiffCache.config2 = null;
    sampleDoubleDimerHeightDiffCache.diff = null;
  }

  function updateHeightFunctionModeLabel() {
    const label = document.getElementById('height-function-mode-label');
    if (label) {
      label.textContent = sampleDoubleDimerEnvironmentMode === 'annealed'
        ? '\u2014 annealed'
        : '\u2014 quenched';
    }
  }

  const sampleWeightCache = new Map();
  const SAMPLE_WEIGHT_CACHE_MAX_ENTRIES = 8;
  const SAMPLE_WEIGHT_CACHEABLE_PRESETS = new Set([
    'all-ones',
    'uniform',
    'random-iid',
    'random-layered',
    'random-straight-layered',
    'random-gamma',
    'gamma-periodic-2x2',
    'periodic'
  ]);
  const SAMPLE_RANDOM_ENVIRONMENT_SEED_INPUTS = {
    'random-iid': 'random-seed',
    'random-layered': 'layered-seed',
    'random-straight-layered': 'straight-layered-seed',
    'random-gamma': 'gamma-seed',
    'gamma-periodic-2x2': 'gamma-periodic-seed'
  };

  const TEMB_SHUFFLED_DEFAULT_BENCHMARK_CASES = [
    { n: 100, doubleDimer: false, label: 'N=100 single' },
    { n: 100, doubleDimer: true, label: 'N=100 double dimer' },
    { n: 200, doubleDimer: false, label: 'N=200 single' },
    { n: 200, doubleDimer: true, label: 'N=200 double dimer' },
    { n: 330, doubleDimer: false, label: 'N=330 single' },
    { n: 330, doubleDimer: true, label: 'N=330 double dimer' }
  ];

  let lastShuffledSamplerProfile = null;

  function roundSampleTiming(elapsedMs) {
    return Math.round(elapsedMs * 10) / 10;
  }

  function createShuffledSamplerProfile(options = {}) {
    return {
      source: options.source || 'ui',
      label: options.label || '',
      status: 'running',
      n: null,
      requestedN: null,
      doubleDimer: null,
      resampleEnvironment: !!options.resampleEnvironment,
      annealedDoubleDimer: false,
      environmentSeeds: [],
      dominoCount: 0,
      dominoCount2: 0,
      startedAt: performance.now(),
      totalMs: null,
      timings: {
        controlReadMs: null,
        weightGenerationConversionMs: null,
        heapCopyMs: null,
        wasmShufflingMs: null,
        utf8ConversionMs: null,
        jsonParseMs: null,
        twoDRenderMs: null,
        doubleDimerLoopProcessingMs: null,
        heightFunctionPaneRenderMs: null,
        sample3DRenderMs: null
      },
      weightCacheHit: false,
      weightCacheKey: null,
      error: null
    };
  }

  function setSamplePhaseTiming(profile, key, elapsedMs) {
    if (!profile || !profile.timings || !(key in profile.timings)) return;
    profile.timings[key] = roundSampleTiming(elapsedMs);
  }

  function measureSamplePhase(profile, key, fn) {
    const started = performance.now();
    try {
      return fn();
    } finally {
      setSamplePhaseTiming(profile, key, performance.now() - started);
    }
  }

  async function measureSampleAsyncPhase(profile, key, fn) {
    const started = performance.now();
    try {
      return await fn();
    } finally {
      setSamplePhaseTiming(profile, key, performance.now() - started);
    }
  }

  function setSampleStatus(message) {
    const statusElem = document.getElementById('sample-time');
    if (statusElem) statusElem.textContent = message || '';
  }

  function clearSampleTimingDisplay() {
    const timingDisplay = document.getElementById('sample-timing-display');
    if (timingDisplay) timingDisplay.textContent = '';
  }

  function setSampleTimingDisplay(profile) {
    const timingDisplay = document.getElementById('sample-timing-display');
    if (!timingDisplay || !profile || profile.source === 'benchmark') return;
    if (profile.status === 'ok' && Number.isFinite(profile.totalMs)) {
      timingDisplay.textContent = `(${(profile.totalMs / 1000).toFixed(2)}s)`;
    } else if (profile.status === 'error') {
      timingDisplay.textContent = '';
    }
  }

  function formatSampleElapsed(profile) {
    const startedAt = profile?.startedAt || performance.now();
    return ((performance.now() - startedAt) / 1000).toFixed(2);
  }

  function updateSampleProgressDisplay(profile, progressOverride = null) {
    if (!profile || profile.source === 'benchmark') return;
    let progress = progressOverride;
    if (progress === null) {
      try {
        progress = shufflingGetProgress ? shufflingGetProgress() : 0;
      } catch (_) {
        progress = 0;
      }
    }
    progress = Math.max(0, Math.min(100, Math.round(Number(progress) || 0)));
    setSampleStatus(`${sampleProgressLabel}... (${progress}%)`);
    const timingDisplay = document.getElementById('sample-timing-display');
    if (timingDisplay) timingDisplay.textContent = `(${formatSampleElapsed(profile)}s)`;
  }

  function startSampleProgressPolling(profile, requestId, label = 'Sampling') {
    if (!profile || profile.source === 'benchmark') return;
    stopSampleProgressPolling();
    sampleProgressLabel = label;
    updateSampleProgressDisplay(profile, 0);
    sampleProgressInterval = setInterval(() => {
      if (!isActiveRandomSampleRequest(requestId) || profile.status !== 'running') {
        stopSampleProgressPolling();
        return;
      }
      updateSampleProgressDisplay(profile);
    }, 50);
  }

  function setSampleProgressStage(profile, label, progress = null) {
    if (!profile || profile.source === 'benchmark') return;
    sampleProgressLabel = label;
    updateSampleProgressDisplay(profile, progress);
  }

  function stopSampleProgressPolling() {
    if (sampleProgressInterval) {
      clearInterval(sampleProgressInterval);
      sampleProgressInterval = null;
    }
  }

  function finishShuffledSamplerProfile(profile, status, error = null) {
    if (!profile) return profile;
    profile.status = status;
    profile.totalMs = roundSampleTiming(performance.now() - profile.startedAt);
    profile.error = error ? String(error.message || error) : null;
    lastShuffledSamplerProfile = profile;
    window.tembLastShuffledSamplerProfile = profile;
    setSampleTimingDisplay(profile);
    return profile;
  }

  function finishStaleShuffledSamplerProfile(profile) {
    if (!profile) return profile;
    profile.status = 'stale';
    profile.totalMs = roundSampleTiming(performance.now() - profile.startedAt);
    profile.error = 'Superseded by a newer sample request';
    return profile;
  }

  function nextRandomSampleRequestId() {
    activeRandomSampleRequestId += 1;
    return activeRandomSampleRequestId;
  }

  function isActiveRandomSampleRequest(requestId) {
    return requestId === activeRandomSampleRequestId;
  }

  function setSampleButtonBusy(isBusy) {
    const sampleBtn = document.getElementById('sample-btn');
    const sampleEnvBtn = document.getElementById('sample-env-btn');
    const sampleAnnealedBtn = document.getElementById('sample-annealed-btn');
    const randomEnvironmentAvailable = !!getCurrentSampleEnvironmentSeedInputId();
    if (sampleBtn) sampleBtn.disabled = !!isBusy;
    if (sampleEnvBtn) {
      sampleEnvBtn.disabled = !!isBusy || !randomEnvironmentAvailable;
      sampleEnvBtn.style.opacity = randomEnvironmentAvailable ? '1' : '0.5';
      sampleEnvBtn.style.cursor = randomEnvironmentAvailable ? 'pointer' : 'not-allowed';
      sampleEnvBtn.title = randomEnvironmentAvailable
        ? 'Resample the random weights/environment and then sample a tiling'
        : 'Weight resampling applies only to random weight presets.';
    }
    if (sampleAnnealedBtn) {
      sampleAnnealedBtn.disabled = !!isBusy || !randomEnvironmentAvailable;
      sampleAnnealedBtn.style.opacity = randomEnvironmentAvailable ? '1' : '0.5';
      sampleAnnealedBtn.style.cursor = randomEnvironmentAvailable ? 'pointer' : 'not-allowed';
      sampleAnnealedBtn.title = randomEnvironmentAvailable
        ? 'Sample two independent random environments and tilings, then draw their double dimer and height-function difference'
        : 'Annealed double dimer applies only to random weight presets.';
    }
  }

  function readSampleMinLoopLength() {
    const minLoopInput = document.getElementById('sample-min-loop-length');
    const parsed = parseInt(minLoopInput?.value, 10);
    return Number.isFinite(parsed) ? Math.max(0, parsed) : 2;
  }

  function getCurrentSampleEnvironmentSeedInputId() {
    const preset = document.getElementById('weight-preset-select')?.value || 'all-ones';
    return SAMPLE_RANDOM_ENVIRONMENT_SEED_INPUTS[preset] || null;
  }

  function makeRandomSampleEnvironmentSeed(exclude = []) {
    const excluded = new Set(exclude.filter(Number.isFinite));
    for (let attempt = 0; attempt < 16; attempt++) {
      let raw;
      if (window.crypto?.getRandomValues) {
        const buf = new Uint32Array(1);
        window.crypto.getRandomValues(buf);
        raw = buf[0];
      } else {
        raw = Math.floor((Date.now() + performance.now() + Math.random() * 0xFFFFFFFF) >>> 0);
      }
      const seed = 1 + (raw % 2147483646);
      if (!excluded.has(seed)) return seed;
    }
    return 1 + (Math.floor(Math.random() * 2147483646));
  }

  function setCurrentSampleEnvironmentSeed(seed) {
    const seedInputId = getCurrentSampleEnvironmentSeedInputId();
    if (!seedInputId) return false;
    const input = document.getElementById(seedInputId);
    if (!input) return false;
    input.value = seed;
    return true;
  }

  function prepareSampleEnvironmentResample(controls, options = {}) {
    controls.resampleEnvironment = true;
    controls.environmentSeeds = [];
    controls.annealedDoubleDimer = false;

    if (!getCurrentSampleEnvironmentSeedInputId()) {
      controls.environmentResampleSkipped = true;
      controls.statusMessage = controls.doubleDimer
        ? 'No random environment for this preset; sampling double dimer...'
        : 'No random environment for this preset; sampling tiling...';
      return;
    }

    const seed1 = makeRandomSampleEnvironmentSeed();
    setCurrentSampleEnvironmentSeed(seed1);
    controls.environmentSeeds.push(seed1);

    if (controls.doubleDimer && options.annealedDoubleDimer) {
      const seed2 = makeRandomSampleEnvironmentSeed([seed1]);
      controls.environmentSeeds.push(seed2);
      controls.annealedDoubleDimer = true;
      controls.statusMessage = 'Sampling annealed double dimer (two environments)...';
    } else if (controls.doubleDimer) {
      controls.statusMessage = 'Resampling weights and quenched double dimer...';
    } else {
      controls.statusMessage = 'Resampling weights and tiling...';
    }
  }

  function readRandomSampleControls(options = {}) {
    const input = document.getElementById('sample-N-input');
    const doubleDimerChk = document.getElementById('sample-double-dimer-chk');
    const requestedN = parseInt(input?.value) || 6;
    let N = requestedN;
    let statusMessage = 'Sampling...';

    if (N > SAMPLE_MAX_N) {
      N = SAMPLE_MAX_N;
      if (input) input.value = SAMPLE_MAX_N;
      statusMessage = `Maximum sample size is N = ${SAMPLE_MAX_N}; sampling at that size...`;
    } else if (N > 300) {
      statusMessage = 'Sampling (large N, may be slow)...';
    }

    if (options.forceDoubleDimer) {
      setSampleDoubleDimerControl(true);
    }
    doubleDimerMode = options.forceDoubleDimer ? true : !!doubleDimerChk?.checked;
    minLoopLength = readSampleMinLoopLength();
    const controls = {
      N,
      requestedN,
      doubleDimer: doubleDimerMode,
      minLoopLength,
      statusMessage,
      resampleEnvironment: false,
      environmentSeeds: [],
      environmentResampleSkipped: false,
      annealedDoubleDimer: false
    };
    if (options.resampleEnvironment) {
      prepareSampleEnvironmentResample(controls, options);
    }
    return controls;
  }

  function snapshotSampleBenchmarkControls() {
    return {
      n: document.getElementById('sample-N-input')?.value,
      border: document.getElementById('sample-border-input')?.value,
      minLoopLength: document.getElementById('sample-min-loop-length')?.value,
      doubleDimer: !!document.getElementById('sample-double-dimer-chk')?.checked,
      sampleWas3D: sampleIs3DView,
      heightFunctionWasActive: heightFunctionActive
    };
  }

  function setSampleDoubleDimerControl(enabled) {
    const doubleDimerChk = document.getElementById('sample-double-dimer-chk');
    const doubleDimerOptions = document.getElementById('double-dimer-options');
    if (doubleDimerChk) doubleDimerChk.checked = !!enabled;
    doubleDimerMode = !!enabled;
    if (doubleDimerOptions) {
      doubleDimerOptions.style.display = enabled ? 'inline' : 'none';
    }
  }

  async function restoreSampleBenchmarkControls(snapshot) {
    if (!snapshot) return;
    const nInput = document.getElementById('sample-N-input');
    const borderInput = document.getElementById('sample-border-input');
    const minLoopInput = document.getElementById('sample-min-loop-length');
    if (nInput && snapshot.n !== undefined) nInput.value = snapshot.n;
    if (borderInput && snapshot.border !== undefined) borderInput.value = snapshot.border;
    if (minLoopInput && snapshot.minLoopLength !== undefined) minLoopInput.value = snapshot.minLoopLength;
    setSampleDoubleDimerControl(snapshot.doubleDimer);
    minLoopLength = readSampleMinLoopLength();
    invalidateSampleDoubleDimerLoopFilter();

    if (snapshot.heightFunctionWasActive) {
      showHeightFunctionPane();
    } else {
      hideHeightFunctionPane();
    }

    if (snapshot.sampleWas3D !== sampleIs3DView) {
      setSampleViewMode(snapshot.sampleWas3D);
    } else if (sampleIs3DView) {
      updateSample3DView();
    }

    await generateRandomSample({
      source: 'benchmark',
      label: 'Restoring sampler',
      throwOnError: false
    });
  }

  function nextSampleBenchmarkFrame() {
    return new Promise(resolve => requestAnimationFrame(() => resolve()));
  }

  async function runTembShuffledSamplerBenchmark(options = {}) {
    const cases = Array.isArray(options.cases) ? options.cases : TEMB_SHUFFLED_DEFAULT_BENCHMARK_CASES;
    const stopOnError = options.stopOnError === true;
    const shouldRestore = options.restore !== false;
    const snapshot = snapshotSampleBenchmarkControls();
    const results = [];

    try {
      if (!options.include3D && sampleIs3DView) {
        setSampleViewMode(false);
        await new Promise(resolve => setTimeout(resolve, 60));
      }
      if (!options.includeHeightFunction && heightFunctionActive) {
        hideHeightFunctionPane();
      }

      for (let i = 0; i < cases.length; i++) {
        const benchmarkCase = cases[i];
        const nInput = document.getElementById('sample-N-input');
        if (nInput) nInput.value = benchmarkCase.n;
        setSampleDoubleDimerControl(!!benchmarkCase.doubleDimer);
        setSampleStatus(`Benchmark ${i + 1}/${cases.length}: ${benchmarkCase.label || `N=${benchmarkCase.n}`}`);
        clearSampleTimingDisplay();
        await nextSampleBenchmarkFrame();

        const profile = await generateRandomSample({
          source: 'benchmark',
          label: benchmarkCase.label || `N=${benchmarkCase.n}`,
          throwOnError: false
        });
        results.push({
          case: benchmarkCase,
          status: profile.status,
          n: profile.n,
          doubleDimer: profile.doubleDimer,
          dominoCount: profile.dominoCount,
          dominoCount2: profile.dominoCount2,
          weightCacheHit: profile.weightCacheHit,
          timings: { ...profile.timings, totalMs: profile.totalMs },
          error: profile.error
        });

        if (profile.status === 'error' && stopOnError) {
          throw new Error(profile.error || `Benchmark case failed: ${benchmarkCase.label}`);
        }
      }
    } finally {
      if (shouldRestore) {
        await restoreSampleBenchmarkControls(snapshot);
        clearSampleTimingDisplay();
        setSampleStatus('');
      }
    }

    const summary = {
      generatedAt: new Date().toISOString(),
      cases: results
    };
    return summary;
  }

  window.tembShuffledSamplerBenchmark = runTembShuffledSamplerBenchmark;

  // 8-tone grayscale helper functions (for gas phase visualization)
  // Each color gets 2 shades based on coordinate parity (8 total shades)
  function grayHex(brightness) {
    let hex = Math.round(brightness).toString(16);
    if (hex.length < 2) hex = "0" + hex;
    return "#" + hex + hex + hex;
  }

  // Grayscale values: 2 shades per color (p0 and p1)
  const grayscaleValues = {
    blue: { p0: 100, p1: 253 },
    green: { p0: 243, p1: 80 },
    red: { p0: 150, p1: 10 },
    yellow: { p0: 20, p1: 170 }
  };

  function getGrayscaleColor(colorName, d) {
    const isHorizontal = d.w > d.h;

    // Horizontal dominoes (blue/green): use y coordinate parity
    // Vertical dominoes (red/yellow): use x coordinate parity
    if (isHorizontal) {
      const yParity = Math.floor(d.y) % 4 === 0 ? 0 : 1;
      if (grayscaleValues[colorName]) {
        return grayHex(grayscaleValues[colorName]["p" + yParity]);
      }
    } else {
      const xParity = Math.floor(d.x) % 4 === 0 ? 0 : 1;
      if (grayscaleValues[colorName]) {
        return grayHex(grayscaleValues[colorName]["p" + xParity]);
      }
    }
    // Fallback: return a mid-gray
    return grayHex(128);
  }

  // T-embedding double dimer state
  let tembDoubleDimerConfig1 = [];
  let tembDoubleDimerConfig2 = [];
  let tembDoubleDimerActive = false;

  // Sample 3D view state
  let sampleIs3DView = false;
  let sampleRenderer3D = null;
  const sample3DContainer = document.getElementById('sample-3d-container');

  // 3D Vertex heights per domino type (4 types x 6 vertices)
  const vertexHeights = {
    0: [1, 2, 1, 0, -1, 0],    // Horiz type 0
    1: [0, -1, 0, 1, 2, 1],    // Horiz type 1
    2: [-1, -2, -1, 0, 1, 0],  // Vert type 2
    3: [0, 1, 0, -1, -2, -1]   // Vert type 3
  };

  // 3D Visual Presets for sample domino view (Three.js format, from ultimate-domino.md)
  const SAMPLE_3D_PRESETS = [
    {
      name: 'Default', icon: '☀️',
      background: 0xffffff,
      ambient: { intensity: 0.4 },
      hemisphere: { sky: 0xffffff, ground: 0x444444, intensity: 0.3 },
      directional: { intensity: 0.6, position: [10, 10, 15] },
      fill: { intensity: 0.25, position: [-10, -5, -10] },
      material: { type: 'standard', roughness: 0.5, metalness: 0.15, flatShading: true },
      edges: { color: 0x000000, opacity: 0.5 }
    },
    {
      name: 'Clean', icon: '✨',
      background: 0xfafafa,
      ambient: { intensity: 0.5 },
      hemisphere: { sky: 0xffffff, ground: 0xeeeeee, intensity: 0.2 },
      directional: { intensity: 0.7, position: [5, 15, 10] },
      fill: { intensity: 0.3, position: [-8, 5, -8] },
      material: { type: 'phong', shininess: 60, flatShading: true },
      edges: { color: 0x333333, opacity: 0.3 }
    },
    {
      name: 'Mathematical', icon: '📐',
      background: 0xffffff,
      ambient: { intensity: 0.6 },
      hemisphere: { sky: 0xffffff, ground: 0xffffff, intensity: 0.2 },
      directional: { intensity: 0.4, position: [0, 20, 0] },
      fill: { intensity: 0.2, position: [0, -10, 0] },
      material: { type: 'lambert', flatShading: true },
      edges: { color: 0x000000, opacity: 1.0 }
    },
    {
      name: 'Dramatic', icon: '🎭',
      background: 0x1a1a2e,
      ambient: { intensity: 0.35 },
      hemisphere: { sky: 0x6666aa, ground: 0x222244, intensity: 0.25 },
      directional: { intensity: 1.2, position: [15, 20, 5] },
      fill: { intensity: 0.3, position: [-10, 5, -5] },
      material: { type: 'standard', roughness: 0.3, metalness: 0.5, flatShading: true },
      edges: { color: 0x222222, opacity: 0.6 }
    },
    {
      name: 'Playful', icon: '🎨',
      background: 0xf0f8ff,
      ambient: { intensity: 0.5 },
      hemisphere: { sky: 0xaaddff, ground: 0xffddaa, intensity: 0.4 },
      directional: { intensity: 0.5, position: [10, 15, 10] },
      fill: { intensity: 0.35, position: [-10, 10, -5] },
      material: { type: 'phong', shininess: 100, flatShading: false },
      edges: { color: 0x444444, opacity: 0.2 }
    }
  ];

  // Simple 3D renderer for sample dominoes (based on domino.md approach)
  let sample3DScene, sample3DCamera, sample3DRenderer, sample3DControls, sample3DDominoGroup;
  let sample3DMesh = null;
  let sample3DMaterial = null;
  let sample3DMaterialPresetIndex = null;
  let sample3DRenderedDominoes = null;
  let sample3DRenderedPaletteIndex = null;
  let sample3DRenderedGrayscale = null;
  let sample3DAnimating = false;
  let sample3DInitTimer = null;
  let sample3DAutoRotate = false;
  let sample3DPresetIndex = 0;
  let sample3DAmbientLight, sample3DHemisphereLight, sample3DDirectionalLight, sample3DFillLight;
  let sample3DPerspective = false;  // false = orthographic, true = perspective
  let sample3DOrthoCamera, sample3DPerspCamera;  // Both camera types

  function disposeSample3DGeometry() {
    if (sample3DMesh) {
      if (sample3DDominoGroup) sample3DDominoGroup.remove(sample3DMesh);
      if (sample3DMesh.geometry) sample3DMesh.geometry.dispose();
      sample3DMesh = null;
    }
    sample3DRenderedDominoes = null;
    sample3DRenderedPaletteIndex = null;
    sample3DRenderedGrayscale = null;
  }

  function disposeSample3DMaterial() {
    if (sample3DMaterial) {
      sample3DMaterial.dispose();
      sample3DMaterial = null;
      sample3DMaterialPresetIndex = null;
    }
  }

  function createSample3DSharedMaterial() {
    const preset = SAMPLE_3D_PRESETS[sample3DPresetIndex] || SAMPLE_3D_PRESETS[0];
    const materialConfig = preset.material || {};
    const params = {
      vertexColors: true,
      side: THREE.DoubleSide,
      flatShading: materialConfig.flatShading !== false
    };

    if (materialConfig.type === 'phong') {
      return new THREE.MeshPhongMaterial({
        ...params,
        shininess: materialConfig.shininess ?? 60
      });
    }
    if (materialConfig.type === 'lambert') {
      return new THREE.MeshLambertMaterial(params);
    }
    return new THREE.MeshStandardMaterial({
      ...params,
      roughness: materialConfig.roughness ?? 0.5,
      metalness: materialConfig.metalness ?? 0.15
    });
  }

  function ensureSample3DSharedMaterial() {
    if (sample3DMaterial && sample3DMaterialPresetIndex === sample3DPresetIndex) {
      return sample3DMaterial;
    }

    const oldMaterial = sample3DMaterial;
    sample3DMaterial = createSample3DSharedMaterial();
    sample3DMaterialPresetIndex = sample3DPresetIndex;
    if (sample3DMesh) sample3DMesh.material = sample3DMaterial;
    if (oldMaterial) oldMaterial.dispose();
    return sample3DMaterial;
  }

  function startSample3DAnimation() {
    if (sample3DAnimating) return;
    sample3DAnimating = true;
    requestAnimationFrame(animateSample3D);
  }

  function stopSample3DAnimation() {
    sample3DAnimating = false;
  }

  function applySample3DPreset(presetIndex) {
    if (!sample3DScene) return;
    const preset = SAMPLE_3D_PRESETS[presetIndex];
    sample3DScene.background = new THREE.Color(preset.background);
    if (sample3DAmbientLight) sample3DAmbientLight.intensity = preset.ambient.intensity;
    if (sample3DHemisphereLight) {
      sample3DHemisphereLight.color.setHex(preset.hemisphere.sky);
      sample3DHemisphereLight.groundColor.setHex(preset.hemisphere.ground);
      sample3DHemisphereLight.intensity = preset.hemisphere.intensity;
    }
    if (sample3DDirectionalLight) {
      sample3DDirectionalLight.intensity = preset.directional.intensity;
      sample3DDirectionalLight.position.set(...preset.directional.position);
    }
    if (sample3DFillLight) {
      sample3DFillLight.intensity = preset.fill.intensity;
      sample3DFillLight.position.set(...preset.fill.position);
    }
    ensureSample3DSharedMaterial();
  }

  function initSample3D(container) {
    sample3DScene = new THREE.Scene();

    const w = container.clientWidth || 800;
    const h = container.clientHeight || 400;
    const frustum = 100, aspect = w / h;

    // Create orthographic camera
    sample3DOrthoCamera = new THREE.OrthographicCamera(
      -frustum * aspect / 2, frustum * aspect / 2,
      frustum / 2, -frustum / 2, 1, 1000
    );
    sample3DOrthoCamera.position.set(0, 130, 0);
    sample3DOrthoCamera.lookAt(0, 0, 0);

    // Create perspective camera
    sample3DPerspCamera = new THREE.PerspectiveCamera(45, aspect, 1, 2000);
    sample3DPerspCamera.position.set(0, 130, 130);
    sample3DPerspCamera.lookAt(0, 0, 0);

    // Set active camera
    sample3DCamera = sample3DPerspective ? sample3DPerspCamera : sample3DOrthoCamera;

    sample3DRenderer = new THREE.WebGLRenderer({ antialias: true });
    sample3DRenderer.setSize(w, h);
    sample3DRenderer.setPixelRatio(window.devicePixelRatio);
    sample3DRenderer.getContext().getExtension('OES_element_index_uint');
    container.appendChild(sample3DRenderer.domElement);

    // Create lights (configured by preset)
    sample3DAmbientLight = new THREE.AmbientLight(0xffffff, 0.5);
    sample3DScene.add(sample3DAmbientLight);
    sample3DHemisphereLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.3);
    sample3DScene.add(sample3DHemisphereLight);
    sample3DDirectionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    sample3DScene.add(sample3DDirectionalLight);
    sample3DFillLight = new THREE.DirectionalLight(0xffffff, 0.3);
    sample3DScene.add(sample3DFillLight);

    // Apply initial preset
    applySample3DPreset(sample3DPresetIndex);

    sample3DControls = new THREE.OrbitControls(sample3DCamera, sample3DRenderer.domElement);
    sample3DControls.enableDamping = true;
    sample3DControls.dampingFactor = 0.25;
    sample3DControls.touches = { ONE: THREE.TOUCH.ROTATE };

    sample3DDominoGroup = new THREE.Group();
    sample3DScene.add(sample3DDominoGroup);

    startSample3DAnimation();
  }

  function animateSample3D() {
    if (!sample3DAnimating) return;
    requestAnimationFrame(animateSample3D);
    if (!isSample3DPaneVisible()) return;
    if (sample3DControls) sample3DControls.update();
    if (sample3DAutoRotate && sample3DDominoGroup) {
      sample3DDominoGroup.rotation.y += 0.005;
    }
    if (sample3DRenderer && sample3DScene && sample3DCamera) {
      sample3DRenderer.render(sample3DScene, sample3DCamera);
    }
  }

  function sample3DHandleResize() {
    const container = document.getElementById('sample-3d-container');
    if (!container || !sample3DRenderer) return;
    const w = container.clientWidth, h = container.clientHeight;
    if (w <= 0 || h <= 0) return;
    const frustum = 100, aspect = w / h;
    // Update orthographic camera
    if (sample3DOrthoCamera) {
      sample3DOrthoCamera.left = -frustum * aspect / 2;
      sample3DOrthoCamera.right = frustum * aspect / 2;
      sample3DOrthoCamera.top = frustum / 2;
      sample3DOrthoCamera.bottom = -frustum / 2;
      sample3DOrthoCamera.updateProjectionMatrix();
    }
    // Update perspective camera
    if (sample3DPerspCamera) {
      sample3DPerspCamera.aspect = aspect;
      sample3DPerspCamera.updateProjectionMatrix();
    }
    sample3DRenderer.setSize(w, h);
  }

  // Height function calculation (from domino.md)
  function calculateSampleHeightFunction(dominoes) {
    if (!dominoes || dominoes.length === 0) return new Map();

    let minSidePx = Infinity;
    for (const d of dominoes) {
      minSidePx = Math.min(minSidePx, d.w, d.h);
    }
    const unit = minSidePx / 2;
    if (!Number.isFinite(unit) || unit <= 0) return new Map();

    const adj = new Map();
    function addEdge(v1, v2, dh) {
      const v1Key = `${v1[0]},${v1[1]}`;
      const v2Key = `${v2[0]},${v2[1]}`;
      if (!adj.has(v1Key)) adj.set(v1Key, []);
      if (!adj.has(v2Key)) adj.set(v2Key, []);
      adj.get(v1Key).push([v2Key, dh]);
      adj.get(v2Key).push([v1Key, -dh]);
    }

    for (const d of dominoes) {
      const horiz = d.w > d.h;
      const o = horiz ? 0 : 1;
      const s = horiz
        ? (d.color === "green" ? -1 : 1)
        : (d.color === "yellow" ? -1 : 1);
      const x = Math.round(d.x / unit);
      const y = Math.round(d.y / unit);
      if (o === 0) {
        const TL = [x, y+2], TM = [x+2, y+2], TR = [x+4, y+2];
        const BL = [x, y], BM = [x+2, y], BR = [x+4, y];
        addEdge(TL, TM, -s); addEdge(TM, TR, s);
        addEdge(BL, BM, s); addEdge(BM, BR, -s);
        addEdge(TL, BL, s); addEdge(TM, BM, 3*s);
        addEdge(TR, BR, s);
      } else {
        const TL = [x, y+4], TR = [x+2, y+4];
        const ML = [x, y+2], MR = [x+2, y+2];
        const BL = [x, y], BR = [x+2, y];
        addEdge(TL, TR, -s); addEdge(ML, MR, -3*s); addEdge(BL, BR, -s);
        addEdge(TL, ML, s); addEdge(ML, BL, -s);
        addEdge(TR, MR, -s); addEdge(MR, BR, s);
      }
    }

    const verts = Array.from(adj.keys()).map(k => {
      const [gx, gy] = k.split(',').map(Number);
      return { k, gx, gy };
    });
    if (verts.length === 0) return new Map();

    const root = verts.reduce((a, b) =>
      (a.gy < b.gy) || (a.gy === b.gy && a.gx <= b.gx) ? a : b
    ).k;

    const heights = new Map([[root, 0]]);
    const queue = [root];
    let queueHead = 0;
    while (queueHead < queue.length) {
      const v = queue[queueHead++];
      for (const [w, dh] of adj.get(v) || []) {
        if (!heights.has(w)) {
          heights.set(w, heights.get(v) + dh);
          queue.push(w);
        }
      }
    }
    return heights;
  }

  function canRenderSampleHeightFunction(config1 = sampleDominoes, config2 = sampleDominoes2) {
    return Math.max(config1?.length || 0, config2?.length || 0) <= SAMPLE_HEIGHT_FUNCTION_MAX_DOMINOES;
  }

  // Compute height function difference for double dimer
  function computeDoubleDimerHeightDifference(config1, config2) {
    const h1 = calculateSampleHeightFunction(config1);
    const h2 = calculateSampleHeightFunction(config2);
    const diff = new Map();

    for (const [key, v1] of h1) {
      diff.set(key, v1 - (h2.get(key) || 0));
    }
    for (const [key, v2] of h2) {
      if (!h1.has(key)) diff.set(key, -v2);
    }

    return diff;
  }

  function getCachedDoubleDimerHeightDifference(config1, config2) {
    if (sampleDoubleDimerHeightDiffCache.config1 === config1 &&
        sampleDoubleDimerHeightDiffCache.config2 === config2 &&
        sampleDoubleDimerHeightDiffCache.diff) {
      return sampleDoubleDimerHeightDiffCache.diff;
    }

    const diff = computeDoubleDimerHeightDifference(config1, config2);
    sampleDoubleDimerHeightDiffCache.config1 = config1;
    sampleDoubleDimerHeightDiffCache.config2 = config2;
    sampleDoubleDimerHeightDiffCache.diff = diff;
    return diff;
  }

  // Initialize height function 3D visualization
  function initHeightFunction3D(container) {
    if (!container || heightFunctionRenderer) return;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 400;

    heightFunctionScene = new THREE.Scene();
    heightFunctionScene.background = new THREE.Color(0xfafafa);

    // Orthographic camera for top-down view
    const aspect = width / height;
    const frustumSize = 100;
    heightFunctionCamera = new THREE.OrthographicCamera(
      -frustumSize * aspect / 2, frustumSize * aspect / 2,
      frustumSize / 2, -frustumSize / 2,
      0.1, 2000
    );
    heightFunctionCamera.position.set(50, 150, 50);
    heightFunctionCamera.lookAt(0, 0, 0);

    heightFunctionRenderer = new THREE.WebGLRenderer({ antialias: true });
    heightFunctionRenderer.setSize(width, height);
    heightFunctionRenderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(heightFunctionRenderer.domElement);

    // Orbit controls
    heightFunctionControls = new THREE.OrbitControls(heightFunctionCamera, heightFunctionRenderer.domElement);
    heightFunctionControls.enableDamping = true;
    heightFunctionControls.dampingFactor = 0.1;
    heightFunctionControls.addEventListener('change', () => {
      if (heightFunctionRenderer && heightFunctionScene && heightFunctionCamera) {
        heightFunctionRenderer.render(heightFunctionScene, heightFunctionCamera);
      }
    });

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    heightFunctionScene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(50, 100, 50);
    heightFunctionScene.add(directionalLight);

    // Group for height function mesh
    heightFunctionGroup = new THREE.Group();
    heightFunctionScene.add(heightFunctionGroup);

    // Start animation loop
    if (!heightFunctionAnimating) {
      heightFunctionAnimating = true;
      animateHeightFunction();
    }

    // Handle resize
    const resizeObserver = new ResizeObserver(() => {
      if (!heightFunctionRenderer || !container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      heightFunctionRenderer.setSize(w, h);
      const newAspect = w / h;
      heightFunctionCamera.left = -frustumSize * newAspect / 2;
      heightFunctionCamera.right = frustumSize * newAspect / 2;
      heightFunctionCamera.updateProjectionMatrix();
      heightFunctionRenderer.render(heightFunctionScene, heightFunctionCamera);
    });
    resizeObserver.observe(container);
  }

  function animateHeightFunction() {
    if (!heightFunctionAnimating) return;
    if (!isHeightFunctionPaneVisible()) {
      heightFunctionAnimating = false;
      return;
    }
    requestAnimationFrame(animateHeightFunction);
    if (heightFunctionControls) heightFunctionControls.update();
    if (heightFunctionRenderer && heightFunctionScene && heightFunctionCamera) {
      heightFunctionRenderer.render(heightFunctionScene, heightFunctionCamera);
    }
  }

  // Get color for height value (diverging colormap: blue -> gray -> red)
  function getHeightColor(h, maxAbsH) {
    const t = maxAbsH > 0 ? Math.tanh(h / (maxAbsH * 0.5)) : 0;
    const gray = 0.75;
    let r, g, b;
    if (t < 0) {
      const s = -t;
      r = gray * (1 - s);
      g = gray * (1 - s);
      b = gray + s * (1 - gray);
    } else {
      const s = t;
      r = gray + s * (1 - gray);
      g = gray * (1 - s);
      b = gray * (1 - s);
    }
    return new THREE.Color(r, g, b);
  }

  // Render height function difference as 3D surface
  function renderHeightFunctionSurface(heightDiff) {
    if (!heightFunctionGroup) return;

    // Clear existing meshes
    while (heightFunctionGroup.children.length > 0) {
      const m = heightFunctionGroup.children[0];
      heightFunctionGroup.remove(m);
      if (m.geometry) m.geometry.dispose();
      if (m.material) m.material.dispose();
    }

    if (!heightDiff || heightDiff.size === 0) return;

    // Parse vertex keys and find bounds
    const vertices = [];
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let maxAbsH = 0;

    for (const [key, h] of heightDiff) {
      const [gx, gy] = key.split(',').map(Number);
      vertices.push({ gx, gy, h });
      minX = Math.min(minX, gx);
      maxX = Math.max(maxX, gx);
      minY = Math.min(minY, gy);
      maxY = Math.max(maxY, gy);
      maxAbsH = Math.max(maxAbsH, Math.abs(h));
    }

    // Create a map for quick lookup
    const heightMap = new Map();
    for (const v of vertices) {
      heightMap.set(`${v.gx},${v.gy}`, v.h);
    }

    // Determine grid step by looking at actual vertex positions
    const xCoords = [...new Set(vertices.map(v => v.gx))].sort((a, b) => a - b);
    const yCoords = [...new Set(vertices.map(v => v.gy))].sort((a, b) => a - b);

    // Find minimum step size (usually 2 for domino tilings)
    let stepX = 2, stepY = 2;
    if (xCoords.length > 1) {
      for (let i = 1; i < xCoords.length; i++) {
        const diff = xCoords[i] - xCoords[i-1];
        if (diff > 0) stepX = Math.min(stepX, diff);
      }
    }
    if (yCoords.length > 1) {
      for (let i = 1; i < yCoords.length; i++) {
        const diff = yCoords[i] - yCoords[i-1];
        if (diff > 0) stepY = Math.min(stepY, diff);
      }
    }

    // Create triangulated surface
    const positions = [];
    const colors = [];
    const indices = [];

    const scale = 60 / Math.max(maxX - minX, maxY - minY, 1);
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const heightScale = 3; // Scale factor for height visualization

    // Build triangles for each grid cell using the detected step size
    for (let gx = minX; gx < maxX; gx += stepX) {
      for (let gy = minY; gy < maxY; gy += stepY) {
        const k00 = `${gx},${gy}`;
        const k10 = `${gx+stepX},${gy}`;
        const k01 = `${gx},${gy+stepY}`;
        const k11 = `${gx+stepX},${gy+stepY}`;

        // Check if all 4 corners exist
        if (heightMap.has(k00) && heightMap.has(k10) &&
            heightMap.has(k01) && heightMap.has(k11)) {
          const h00 = heightMap.get(k00);
          const h10 = heightMap.get(k10);
          const h01 = heightMap.get(k01);
          const h11 = heightMap.get(k11);

          const idx = positions.length / 3;

          // Add 4 vertices
          const x0 = (gx - centerX) * scale;
          const x1 = (gx + stepX - centerX) * scale;
          const y0 = (gy - centerY) * scale;
          const y1 = (gy + stepY - centerY) * scale;

          positions.push(x0, h00 * heightScale, y0);
          positions.push(x1, h10 * heightScale, y0);
          positions.push(x0, h01 * heightScale, y1);
          positions.push(x1, h11 * heightScale, y1);

          // Colors based on height
          const c00 = getHeightColor(h00, maxAbsH);
          const c10 = getHeightColor(h10, maxAbsH);
          const c01 = getHeightColor(h01, maxAbsH);
          const c11 = getHeightColor(h11, maxAbsH);

          colors.push(c00.r, c00.g, c00.b);
          colors.push(c10.r, c10.g, c10.b);
          colors.push(c01.r, c01.g, c01.b);
          colors.push(c11.r, c11.g, c11.b);

          // Two triangles per quad
          indices.push(idx, idx+1, idx+2);
          indices.push(idx+1, idx+3, idx+2);
        }
      }
    }

    if (positions.length === 0) return;

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      flatShading: true
    });

    const mesh = new THREE.Mesh(geometry, material);
    heightFunctionGroup.add(mesh);

    if (heightFunctionRenderer && heightFunctionScene && heightFunctionCamera) {
      heightFunctionRenderer.render(heightFunctionScene, heightFunctionCamera);
    }
  }

  // Show height function pane
  function showHeightFunctionPane() {
    const container = document.getElementById('height-function-container');
    const threeContainer = document.getElementById('height-function-3d-container');
    if (!container || !threeContainer) return;

    updateHeightFunctionModeLabel();
    container.style.display = 'block';
    heightFunctionActive = true;

    // Wait for layout to be computed before initializing Three.js
    if (heightFunctionInitTimer) clearTimeout(heightFunctionInitTimer);
    heightFunctionInitTimer = setTimeout(() => {
      heightFunctionInitTimer = null;
      if (!isHeightFunctionPaneVisible()) return;
      // Initialize Three.js if needed
      if (!heightFunctionRenderer) {
        initHeightFunction3D(threeContainer);
      } else if (!heightFunctionAnimating) {
        heightFunctionAnimating = true;
        animateHeightFunction();
      }

      // Compute and render height function difference
      if (sampleDominoes.length > 0 && sampleDominoes2.length > 0) {
        try {
          if (!canRenderSampleHeightFunction()) {
            throw new Error(`sample too large for browser height-function rendering (>${SAMPLE_HEIGHT_FUNCTION_MAX_DOMINOES} dominoes per configuration)`);
          }
          const heightDiff = getCachedDoubleDimerHeightDifference(sampleDominoes, sampleDominoes2);
          renderHeightFunctionSurface(heightDiff);
        } catch (error) {
          console.warn('Height function rendering skipped:', error);
          setSampleStatus('Sample ready; height function skipped for this large N.');
          hideHeightFunctionPane();
        }
      }
    }, 50);
  }

  // Hide height function pane
  function hideHeightFunctionPane() {
    if (heightFunctionInitTimer) {
      clearTimeout(heightFunctionInitTimer);
      heightFunctionInitTimer = null;
    }
    const container = document.getElementById('height-function-container');
    if (container) {
      container.style.display = 'none';
    }
    heightFunctionActive = false;
    heightFunctionAnimating = false;
  }

  // Update height function button visibility
  function updateHeightFunctionButtonVisibility() {
    const btn = document.getElementById('height-function-btn');
    if (!btn) return;

    // Show button only when double dimer mode is active and we have both configs
    if (doubleDimerMode && sampleDominoes.length > 0 && sampleDominoes2.length > 0 && canRenderSampleHeightFunction()) {
      btn.style.display = 'inline-block';
    } else {
      btn.style.display = 'none';
      hideHeightFunctionPane();
    }
  }

  // Create domino face (from domino.md)
  function createSampleDominoFace(domino, heightMap) {
    const isHorizontal = domino.w > domino.h;
    const minSidePx = Math.min(domino.w, domino.h);
    const unit = minSidePx / 2;

    let pts;
    if (isHorizontal) {
      const w = 4, h = 2;
      const x = domino.x, y = domino.y;
      pts = [
        [x, y+h], [x+w, y+h], [x+w, y], [x, y], [x+w/2, y+h], [x+w/2, y]
      ];
    } else {
      const w = 2, h = 4;
      const x = domino.x, y = domino.y;
      pts = [
        [x, y], [x, y+h], [x+w, y+h], [x+w, y], [x, y+h/2], [x+w, y+h/2]
      ];
    }

    const vertices = [];
    for (const [px, py] of pts) {
      const gridX = Math.round(px / unit);
      const gridY = Math.round(py / unit);
      const key = `${gridX},${gridY}`;
      let z = heightMap.has(key) ? heightMap.get(key) : 0;
      vertices.push([px / 2.0, z, py / 2.0]);
    }

    return { color: domino.color, vertices };
  }

  function sample3DHexToRgb(hex) {
    const normalized = (hex || '#808080').replace('#', '');
    const full = normalized.length === 3
      ? normalized.split('').map(ch => ch + ch).join('')
      : normalized.padEnd(6, '0').slice(0, 6);
    const value = parseInt(full, 16);
    if (!Number.isFinite(value)) return [0.5, 0.5, 0.5];
    return [
      ((value >> 16) & 255) / 255,
      ((value >> 8) & 255) / 255,
      (value & 255) / 255
    ];
  }

  function getSample3DColorContext() {
    const palettes = window.ColorSchemes || [{ colors: ['#FFCD00', '#228B22', '#0057B7', '#DC143C'] }];
    const paletteColors = palettes[samplePaletteIndex] ? palettes[samplePaletteIndex].colors : palettes[0].colors;
    return {
      colorMap: {
        yellow: paletteColors[0],
        green: paletteColors[1],
        blue: paletteColors[2],
        red: paletteColors[3]
      },
      colorCache: new Map(),
      useGrayscale: document.getElementById('sample-grayscale-checkbox')?.checked || false
    };
  }

  function getSample3DDominoRgb(domino, colorContext) {
    const hex = colorContext.useGrayscale
      ? getGrayscaleColor(domino.color, domino)
      : (colorContext.colorMap[domino.color] || '#808080');
    if (!colorContext.colorCache.has(hex)) {
      colorContext.colorCache.set(hex, sample3DHexToRgb(hex));
    }
    return colorContext.colorCache.get(hex);
  }

  function fillSample3DColorAttribute(dominoes, colorAttribute) {
    if (!colorAttribute || !dominoes) return false;
    const colors = colorAttribute.array;
    const colorContext = getSample3DColorContext();
    let offset = 0;
    for (const domino of dominoes) {
      const rgb = getSample3DDominoRgb(domino, colorContext);
      for (let i = 0; i < 6; i++) {
        colors[offset++] = rgb[0];
        colors[offset++] = rgb[1];
        colors[offset++] = rgb[2];
      }
    }
    colorAttribute.needsUpdate = true;
    sample3DRenderedPaletteIndex = samplePaletteIndex;
    sample3DRenderedGrayscale = colorContext.useGrayscale;
    return true;
  }

  function buildSample3DMergedGeometry(dominoes) {
    const heightMap = calculateSampleHeightFunction(dominoes);
    const colorContext = getSample3DColorContext();
    let maxCoord = 0;
    for (const d of dominoes) {
      maxCoord = Math.max(maxCoord, Math.abs(d.x + d.w), Math.abs(d.y + d.h));
    }
    const scale = 60 / Math.max(maxCoord, 1);
    const verticesPerDomino = 6;
    const indicesPerDomino = 12;
    const vertexCount = dominoes.length * verticesPerDomino;
    const positions = new Float32Array(vertexCount * 3);
    const colors = new Float32Array(vertexCount * 3);
    const IndexArray = vertexCount > 65535 ? Uint32Array : Uint16Array;
    const indices = new IndexArray(dominoes.length * indicesPerDomino);
    const localIndices = [0, 1, 3, 3, 2, 1, 0, 1, 4, 3, 2, 5];
    let vertexOffset = 0;
    let indexOffset = 0;

    for (const domino of dominoes) {
      const faceData = createSampleDominoFace(domino, heightMap);
      if (!faceData || !faceData.vertices) continue;

      const baseVertex = vertexOffset / 3;
      const rgb = getSample3DDominoRgb(domino, colorContext);
      for (const v of faceData.vertices) {
        positions[vertexOffset] = v[0] * scale;
        colors[vertexOffset++] = rgb[0];
        positions[vertexOffset] = v[1] * scale;
        colors[vertexOffset++] = rgb[1];
        positions[vertexOffset] = v[2] * scale;
        colors[vertexOffset++] = rgb[2];
      }
      for (const localIndex of localIndices) {
        indices[indexOffset++] = baseVertex + localIndex;
      }
    }

    if (vertexOffset === 0 || indexOffset === 0) return null;

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions.subarray(0, vertexOffset), 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors.subarray(0, vertexOffset), 3));
    geometry.setIndex(new THREE.BufferAttribute(indices.subarray(0, indexOffset), 1));
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    return geometry;
  }

  function renderSample3DDominoes(dominoes) {
    if (!sample3DDominoGroup) return;
    if (!dominoes || dominoes.length === 0) {
      disposeSample3DGeometry();
      return;
    }

    ensureSample3DSharedMaterial();
    const useGrayscale = document.getElementById('sample-grayscale-checkbox')?.checked || false;
    if (sample3DMesh && sample3DRenderedDominoes === dominoes) {
      if (sample3DRenderedPaletteIndex !== samplePaletteIndex || sample3DRenderedGrayscale !== useGrayscale) {
        fillSample3DColorAttribute(dominoes, sample3DMesh.geometry.getAttribute('color'));
      }
      return;
    }

    disposeSample3DGeometry();

    try {
      const geometry = buildSample3DMergedGeometry(dominoes);
      if (!geometry) return;

      sample3DMesh = new THREE.Mesh(geometry, sample3DMaterial);
      sample3DDominoGroup.add(sample3DMesh);
      sample3DRenderedDominoes = dominoes;
      sample3DRenderedPaletteIndex = samplePaletteIndex;
      sample3DRenderedGrayscale = useGrayscale;

      if (geometry.boundingBox) {
        const center = geometry.boundingBox.getCenter(new THREE.Vector3());
        sample3DDominoGroup.position.set(-center.x, -center.y, -center.z);
      } else {
        sample3DDominoGroup.position.set(0, 0, 0);
      }
    } catch (e) {
      console.error('Error creating merged 3D domino geometry:', e);
      disposeSample3DGeometry();
    }
  }

  // Wrapper class for compatibility with existing event handlers
  class SampleDomino3DRenderer {
    constructor(container) {
      initSample3D(container);
      window.addEventListener('resize', sample3DHandleResize);
      window.tembSample3DRenderer = this;
    }
    handleResize() { sample3DHandleResize(); }
    zoomIn() {
      const factor = 0.8;
      if (sample3DPerspective && sample3DPerspCamera) {
        // For perspective, move camera closer
        sample3DPerspCamera.position.multiplyScalar(factor);
      } else if (sample3DOrthoCamera) {
        // For orthographic, shrink frustum
        sample3DOrthoCamera.left *= factor;
        sample3DOrthoCamera.right *= factor;
        sample3DOrthoCamera.top *= factor;
        sample3DOrthoCamera.bottom *= factor;
        sample3DOrthoCamera.updateProjectionMatrix();
      }
    }
    zoomOut() {
      const factor = 1.25;
      if (sample3DPerspective && sample3DPerspCamera) {
        // For perspective, move camera further
        sample3DPerspCamera.position.multiplyScalar(factor);
      } else if (sample3DOrthoCamera) {
        // For orthographic, expand frustum
        sample3DOrthoCamera.left *= factor;
        sample3DOrthoCamera.right *= factor;
        sample3DOrthoCamera.top *= factor;
        sample3DOrthoCamera.bottom *= factor;
        sample3DOrthoCamera.updateProjectionMatrix();
      }
    }
    resetView() {
      if (sample3DDominoGroup) sample3DDominoGroup.rotation.set(0, 0, 0);
      // Reset camera positions
      if (sample3DOrthoCamera) sample3DOrthoCamera.position.set(0, 130, 0);
      if (sample3DPerspCamera) sample3DPerspCamera.position.set(0, 130, 130);
      sample3DHandleResize();
      if (sample3DControls) sample3DControls.target.set(0, 0, 0);
    }
    togglePerspective() {
      sample3DPerspective = !sample3DPerspective;
      const newCamera = sample3DPerspective ? sample3DPerspCamera : sample3DOrthoCamera;
      if (newCamera && sample3DControls && sample3DRenderer) {
        sample3DCamera = newCamera;
        sample3DControls.object = newCamera;
        sample3DControls.update();
      }
      return sample3DPerspective;
    }
    cyclePreset() {
      sample3DPresetIndex = (sample3DPresetIndex + 1) % SAMPLE_3D_PRESETS.length;
      applySample3DPreset(sample3DPresetIndex);
      return SAMPLE_3D_PRESETS[sample3DPresetIndex];
    }
    set autoRotate(val) { sample3DAutoRotate = val; }
    get autoRotate() { return sample3DAutoRotate; }
    renderDominoes(dominoes) { renderSample3DDominoes(dominoes); }
    debugState() {
      const geometry = sample3DMesh?.geometry || null;
      const positionAttribute = geometry?.getAttribute('position') || null;
      const colorAttribute = geometry?.getAttribute('color') || null;
      return {
        initialized: !!sample3DRenderer,
        visible: isSample3DPaneVisible(),
        animating: sample3DAnimating,
        childCount: sample3DDominoGroup?.children.length || 0,
        hasMergedMesh: !!sample3DMesh,
        materialType: sample3DMaterial?.type || null,
        materialUsesVertexColors: !!sample3DMaterial?.vertexColors,
        vertexCount: positionAttribute?.count || 0,
        colorCount: colorAttribute?.count || 0,
        indexCount: geometry?.index?.count || 0,
        renderedDominoCount: sample3DRenderedDominoes?.length || 0,
        paletteIndex: sample3DRenderedPaletteIndex,
        grayscale: sample3DRenderedGrayscale
      };
    }
  }

  window.tembSample3DDebugState = () => sampleRenderer3D
    ? sampleRenderer3D.debugState()
    : { initialized: false, visible: false, animating: sample3DAnimating };

  window.tembSampleHeightFunctionDebugState = () => {
    if (!sampleDominoes.length || !sampleDominoes2.length) {
      return { hasDoubleDimerSample: false, diffSize: 0, sameReference: true, cacheMatchesSamples: false };
    }
    const first = getCachedDoubleDimerHeightDifference(sampleDominoes, sampleDominoes2);
    const second = getCachedDoubleDimerHeightDifference(sampleDominoes, sampleDominoes2);
    return {
      hasDoubleDimerSample: true,
      diffSize: first?.size || 0,
      sameReference: first === second,
      cacheMatchesSamples: sampleDoubleDimerHeightDiffCache.config1 === sampleDominoes &&
        sampleDoubleDimerHeightDiffCache.config2 === sampleDominoes2
    };
  };

  // 3D View Management Functions
  function setSampleViewMode(use3D) {
    if (sample3DInitTimer) {
      clearTimeout(sample3DInitTimer);
      sample3DInitTimer = null;
    }
    sampleIs3DView = use3D;
    const canvas2D = document.getElementById('sample-canvas');
    const container3D = document.getElementById('sample-3d-container');
    const toggle3DBtn = document.getElementById('sample-toggle-3d-btn');
    const perspectiveBtn = document.getElementById('sample-perspective-btn');
    const presetBtn = document.getElementById('sample-preset-btn');
    const rotateBtn = document.getElementById('sample-rotate-btn');

    if (use3D) {
      canvas2D.style.display = 'none';
      container3D.style.display = 'block';
      toggle3DBtn.textContent = '2D';
      toggle3DBtn.title = 'Switch to 2D view';
      perspectiveBtn.style.display = 'inline-block';
      presetBtn.style.display = 'inline-block';
      rotateBtn.style.display = 'inline-block';

      // Create 3D renderer if not exists, with slight delay to ensure container has dimensions
      sample3DInitTimer = setTimeout(() => {
        sample3DInitTimer = null;
        if (!sampleIs3DView || !container3D || container3D.style.display === 'none') return;
        if (!sampleRenderer3D) {
          sampleRenderer3D = new SampleDomino3DRenderer(container3D);
          window.tembSample3DRenderer = sampleRenderer3D;
        } else {
          sampleRenderer3D.handleResize();
          startSample3DAnimation();
        }
        updateSample3DView();
      }, 50);
    } else {
      stopSample3DAnimation();
      canvas2D.style.display = 'block';
      container3D.style.display = 'none';
      toggle3DBtn.textContent = '3D';
      toggle3DBtn.title = 'Switch to 3D view';
      perspectiveBtn.style.display = 'none';
      presetBtn.style.display = 'none';
      rotateBtn.style.display = 'none';
      resetSampleView();
      renderSample();
    }
  }

  function updateSample3DView() {
    if (!sampleIs3DView || !sampleRenderer3D) return;
    if (!sampleDominoes || sampleDominoes.length === 0) return;

    // Pass dominoes directly - renderer uses {x, y, w, h, color} format
    sampleRenderer3D.renderDominoes(sampleDominoes);
  }

  // Sample canvas and palette
  const sampleCanvas = document.getElementById('sample-canvas');
  const samplePaletteSelect = document.getElementById('sample-palette-select');

  // Initialize palette dropdown
  function initSamplePalette() {
    const palettes = window.ColorSchemes || [];
    samplePaletteSelect.innerHTML = '';
    // Find 'Domino Default' index
    let defaultIdx = palettes.findIndex(p => p.name === 'Domino Default');
    if (defaultIdx === -1) defaultIdx = 0;
    samplePaletteIndex = defaultIdx;

    palettes.forEach((p, i) => {
      const opt = document.createElement('option');
      opt.value = i;
      opt.textContent = p.name;
      if (i === defaultIdx) opt.selected = true;
      samplePaletteSelect.appendChild(opt);
    });
  }

  // Initialize palette on load
  if (samplePaletteSelect) {
    initSamplePalette();
    samplePaletteSelect.addEventListener('change', () => {
      samplePaletteIndex = parseInt(samplePaletteSelect.value);
      renderSample();
      updateSample3DView();
    });
  }

  // Grayscale checkbox listener
  const grayscaleCheckbox = document.getElementById('sample-grayscale-checkbox');
  if (grayscaleCheckbox) {
    grayscaleCheckbox.addEventListener('change', () => {
      renderSample();
      updateSample3DView();
    });
  }

  // Initialize shuffling module function bindings (called from loadAllWasmModules)
  function initShufflingFunctions() {
    simulateAztecWithWeightMatrix = shufflingModule.cwrap('simulateAztecWithWeightMatrix', 'number',
      ['number', 'number'], {async: true});
    simulateAztecGammaDirect = shufflingModule.cwrap('simulateAztecGammaDirect', 'number',
      ['number', 'number', 'number'], {async: true});
    simulateAztecPeriodicDirect = shufflingModule.cwrap('simulateAztecPeriodicDirect', 'number',
      ['number', 'number', 'number', 'number', 'number', 'number'], {async: true});
    simulateAztecIIDDirect = shufflingModule.cwrap('simulateAztecIIDDirect', 'number',
      ['number', 'number'], {async: true});
    simulateAztecDoubleDimer = shufflingModule.cwrap('simulateAztecDoubleDimer', 'number',
      ['number', 'number'], {async: true});
    shufflingFreeString = shufflingModule.cwrap('freeString', null, ['number']);
    shufflingGetProgress = shufflingModule.cwrap('getProgress', 'number', []);
  }

  // Get periodic edge weights from UI (alpha, beta, gamma tables)
  function getPeriodicEdgeWeightsFromUI(k, l) {
    const alpha = [], beta = [], gamma = [];
    for (let j = 0; j < k; j++) {
      alpha[j] = new Float64Array(l).fill(1.0);
      beta[j] = new Float64Array(l).fill(1.0);
      gamma[j] = new Float64Array(l).fill(1.0);
    }
    // Get from the editor inputs
    const inputs = document.querySelectorAll('#weights-tables input');
    inputs.forEach(input => {
      const type = parseInt(input.dataset.type);  // 0=alpha, 1=beta, 2=gamma
      const jIdx = parseInt(input.dataset.j);
      const iIdx = parseInt(input.dataset.i);
      if (jIdx < k && iIdx < l) {
        const val = parseFloat(input.value) || 1.0;
        if (type === 0) alpha[jIdx][iIdx] = val;
        else if (type === 1) beta[jIdx][iIdx] = val;
        else if (type === 2) gamma[jIdx][iIdx] = val;
      }
    });
    return { alpha, beta, gamma };
  }

  function getPeriodicWeightsFromUI(k, l) {
    // Extract periodic weights from the UI editor
    const weights = [];
    for (let j = 0; j < k; j++) {
      weights[j] = [];
      for (let i = 0; i < l; i++) {
        // Default to 1.0 if not found
        weights[j][i] = 1.0;
      }
    }
    // Try to get from the editor inputs
    const inputs = document.querySelectorAll('#weights-tables input[data-type="2"]');  // gamma weights
    inputs.forEach(input => {
      const jIdx = parseInt(input.dataset.j);
      const iIdx = parseInt(input.dataset.i);
      if (jIdx < k && iIdx < l) {
        weights[jIdx][iIdx] = parseFloat(input.value) || 1.0;
      }
    });
    return weights;
  }

  function getSampleSeed() {
    const preset = document.getElementById('weight-preset-select').value;
    if (preset === 'random-iid') {
      return parseInt(document.getElementById('random-seed').value) || 42;
    } else if (preset === 'random-layered') {
      return parseInt(document.getElementById('layered-seed').value) || 42;
    } else if (preset === 'random-gamma') {
      return parseInt(document.getElementById('gamma-seed').value) || 42;
    } else if (preset === 'gamma-periodic-2x2') {
      return parseInt(document.getElementById('gamma-periodic-seed').value) || 42;
    }
    return 42;
  }

  function getLayeredRegime() {
    const selected = document.querySelector('input[name="layered-regime"]:checked');
    return selected ? parseInt(selected.value) : 3;
  }

  // Simple seeded PRNG (xorshift)
  function createSeededRNG(seed) {
    let state = seed >>> 0;
    if (state === 0) state = 1;
    return function() {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return (state >>> 0) / 4294967296;
    };
  }

  function getNumericControlValue(id, fallback) {
    const value = parseFloat(document.getElementById(id)?.value);
    return Number.isFinite(value) ? value : fallback;
  }

  function getParamNumber(params, key, fallback) {
    const value = params && Number(params[key]);
    return Number.isFinite(value) ? value : fallback;
  }

  function generateIIDWeight(distType, rng, params = {}) {
    if (distType === 'uniform') {
      const a = getParamNumber(params, 'min', getNumericControlValue('iid-min', 0.5));
      const b = getParamNumber(params, 'max', getNumericControlValue('iid-max', 2.0));
      return a + rng() * (b - a);
    } else if (distType === 'bernoulli') {
      const p = getParamNumber(params, 'bernoulliP', getNumericControlValue('iid-bernoulli-p', 0.5));
      const v1 = getParamNumber(params, 'bernoulliV1', getNumericControlValue('iid-bernoulli-v1', 0.5));
      const v2 = getParamNumber(params, 'bernoulliV2', getNumericControlValue('iid-bernoulli-v2', 2.0));
      return rng() < p ? v1 : v2;
    } else if (distType === 'exponential') {
      return -Math.log(1 - rng());
    } else if (distType === 'pareto') {
      const alpha = getParamNumber(params, 'paretoAlpha', getNumericControlValue('iid-pareto-alpha', 2.0));
      const xmin = getParamNumber(params, 'paretoXmin', getNumericControlValue('iid-pareto-xmin', 1.0));
      return xmin / Math.pow(1 - rng(), 1 / alpha);
    } else if (distType === 'geometric') {
      const p = getParamNumber(params, 'geometricP', getNumericControlValue('iid-geom-p', 0.5));
      return Math.floor(Math.log(1 - rng()) / Math.log(1 - p)) + 1;
    }
    return 1.0;
  }

  function generateLayeredWeight(regime, diag, N, rng) {
    const sqrtN = Math.sqrt(N);
    switch (regime) {
      case 1: {
        const val1 = parseFloat(document.getElementById('layered1-val1').value) || 1;
        const val2 = parseFloat(document.getElementById('layered1-val2').value) || 1;
        const p1 = parseFloat(document.getElementById('layered1-prob1').value) || 0.5;
        return rng() < p1 ? val1 + 2/sqrtN : val2 - 1/sqrtN;
      }
      case 2: {
        const val1 = parseFloat(document.getElementById('layered2-val1').value) || 2;
        const val2 = parseFloat(document.getElementById('layered2-val2').value) || 1;
        return rng() < 1/sqrtN ? val1 : val2;
      }
      case 3: {
        const val1 = parseFloat(document.getElementById('layered3-val1').value) || 2;
        const val2 = parseFloat(document.getElementById('layered3-val2').value) || 0.5;
        const p1 = parseFloat(document.getElementById('layered3-prob1').value) || 0.5;
        return rng() < p1 ? val1 : val2;
      }
      case 4: {
        const w1 = parseFloat(document.getElementById('layered4-w1').value) || 2;
        const w2 = parseFloat(document.getElementById('layered4-w2').value) || 0.5;
        // diagIndex is always odd (since only edges on black faces are weighted, and black has faceX+faceY odd)
        // Use floor(diag/2) & 1 to alternate between consecutive odd diagonals
        return (Math.floor(diag / 2) & 1) === 0 ? w1 : w2;
      }
      case 5: {
        const a = parseFloat(document.getElementById('layered5-min').value) || 0.5;
        const b = parseFloat(document.getElementById('layered5-max').value) || 2.0;
        return a + rng() * (b - a);
      }
      case 6: {
        const alphaRaw = parseFloat(document.getElementById('layered6-alpha').value) || 0.5;
        const alpha = Math.max(0.01, alphaRaw);
        const xmin = Math.max(0.01, parseFloat(document.getElementById('layered6-xmin').value) || 1.0);
        return xmin / Math.pow(1 - rng(), 1 / alpha);
      }
    }
    return 1.0;
  }

  // Generate weight for straight-layered mode (horizontal layers, indexed by faceY)
  function generateStraightLayeredWeight(regime, row, N, rng) {
    const sqrtN = Math.sqrt(N);
    switch (regime) {
      case 1: {
        const val1 = parseFloat(document.getElementById('straight-layered1-val1').value) || 1;
        const val2 = parseFloat(document.getElementById('straight-layered1-val2').value) || 1;
        const p1 = parseFloat(document.getElementById('straight-layered1-prob1').value) || 0.5;
        return rng() < p1 ? val1 + 2/sqrtN : val2 - 1/sqrtN;
      }
      case 2: {
        const val1 = parseFloat(document.getElementById('straight-layered2-val1').value) || 2;
        const val2 = parseFloat(document.getElementById('straight-layered2-val2').value) || 1;
        return rng() < 1/sqrtN ? val1 : val2;
      }
      case 3: {
        const val1 = parseFloat(document.getElementById('straight-layered3-val1').value) || 2;
        const val2 = parseFloat(document.getElementById('straight-layered3-val2').value) || 0.5;
        const p1 = parseFloat(document.getElementById('straight-layered3-prob1').value) || 0.5;
        return rng() < p1 ? val1 : val2;
      }
      case 4: {
        const w1 = parseFloat(document.getElementById('straight-layered4-w1').value) || 2;
        const w2 = parseFloat(document.getElementById('straight-layered4-w2').value) || 0.5;
        return row % 2 === 0 ? w1 : w2;
      }
      case 5: {
        const a = parseFloat(document.getElementById('straight-layered5-min').value) || 0.5;
        const b = parseFloat(document.getElementById('straight-layered5-max').value) || 2.0;
        return a + rng() * (b - a);
      }
      case 6: {
        const alphaRaw = parseFloat(document.getElementById('straight-layered6-alpha').value) || 0.5;
        const alpha = Math.max(0.01, alphaRaw);
        const xmin = Math.max(0.01, parseFloat(document.getElementById('straight-layered6-xmin').value) || 1.0);
        return xmin / Math.pow(1 - rng(), 1 / alpha);
      }
    }
    return 1.0;
  }

  // Gamma random using Marsaglia and Tsang's method
  function gammaRandom(shape, scale, rng) {
    if (shape < 1) {
      return gammaRandom(shape + 1, scale, rng) * Math.pow(rng(), 1 / shape);
    }
    const d = shape - 1/3;
    const c = 1 / Math.sqrt(9 * d);
    while (true) {
      let x, v;
      do {
        x = normalRandom(rng);
        v = 1 + c * x;
      } while (v <= 0);
      v = v * v * v;
      const u = rng();
      if (u < 1 - 0.0331 * x * x * x * x) return d * v * scale;
      if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v * scale;
    }
  }

  function normalRandom(rng) {
    let u, v, s;
    do {
      u = rng() * 2 - 1;
      v = rng() * 2 - 1;
      s = u * u + v * v;
    } while (s >= 1 || s === 0);
    return u * Math.sqrt(-2 * Math.log(s) / s);
  }

  // =============================================================================
  // EDGE WEIGHTS - SINGLE SOURCE OF TRUTH
  // =============================================================================
  //
  // Architecture:
  //   generateEdgeWeights(N, mode, params)  →  edge array (geometric)
  //                       ↓
  //       ┌───────────────┴───────────────┐
  //       ▼                               ▼
  //   toMasterMatrix()              toEKLPMatrix()
  //   4N×4N for C++                 2N×2N for shuffling
  //
  // =============================================================================

  // Generate ALL edges for Aztec diamond of size N with weights
  // Returns: Array of {x1, y1, x2, y2, weight, isHorizontal}
  function generateEdgeWeights(N, mode, params = {}) {
    const edges = [];
    const seed = params.seed || 42;
    const rng = createSeededRNG(seed);

    // Pre-generate diagonal weights for layered mode
    let diagWeights = null;
    if (mode === 'layered') {
      const regime = params.regime || 3;
      diagWeights = {};
      for (let d = -2 * N; d <= 2 * N; d++) {
        diagWeights[d] = generateLayeredWeight(regime, d, N, rng);
      }
    }

    // Pre-generate row weights for straight-layered mode (horizontal layers)
    let rowWeights = null;
    if (mode === 'straight-layered') {
      const regime = params.regime || 3;
      rowWeights = {};
      for (let r = -N; r <= N; r++) {
        rowWeights[r] = generateStraightLayeredWeight(regime, r, N, rng);
      }
    }

    // Generate vertices: at (i + 0.5, j + 0.5) where |i+0.5| + |j+0.5| <= N + 0.5
    // Simplified: i, j in [-N, N], constraint |i| + |j| <= N
    const vertexSet = new Set();
    for (let i = -N; i <= N; i++) {
      for (let j = -N; j <= N; j++) {
        const x = i + 0.5;
        const y = j + 0.5;
        if (Math.abs(x) + Math.abs(y) <= N + 0.5) {
          vertexSet.add(`${x},${y}`);
        }
      }
    }

    // Generate edges between adjacent vertices
    for (let i = -N; i <= N; i++) {
      for (let j = -N; j <= N; j++) {
        const x = i + 0.5;
        const y = j + 0.5;
        if (!vertexSet.has(`${x},${y}`)) continue;

        // Right neighbor (horizontal edge)
        const rightKey = `${x + 1},${y}`;
        if (vertexSet.has(rightKey)) {
          const weight = computeEdgeWeight(x, y, x + 1, y, true, mode, params, rng, diagWeights, rowWeights, N);
          edges.push({ x1: x, y1: y, x2: x + 1, y2: y, weight, isHorizontal: true });
        }

        // Top neighbor (vertical edge)
        const topKey = `${x},${y + 1}`;
        if (vertexSet.has(topKey)) {
          const weight = computeEdgeWeight(x, y, x, y + 1, false, mode, params, rng, diagWeights, rowWeights, N);
          edges.push({ x1: x, y1: y, x2: x, y2: y + 1, weight, isHorizontal: false });
        }
      }
    }

    return edges;
  }

  // Compute weight for a single edge based on mode
  function computeEdgeWeight(x1, y1, x2, y2, isHorizontal, mode, params, rng, diagWeights, rowWeights, N) {
    if (mode === 'uniform') {
      return 1.0;
    }

    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;

    if (mode === 'iid') {
      const distType = params.distType || 'uniform';
      return generateIIDWeight(distType, rng, params);
    }

    if (mode === 'layered') {
      // Only vertical edges on RIGHT of black face get layered weight
      if (!isHorizontal) {
        const faceX = Math.floor(midX);  // Face to left
        const faceY = Math.round(midY);
        const isBlackLeft = ((faceX + faceY) % 2) !== 0;
        const isInterior = Math.abs(faceX) + Math.abs(faceY) < N;
        if (isBlackLeft && isInterior) {
          const diagIndex = faceX - faceY;
          return diagWeights[diagIndex] || 1.0;
        }
      }
      return 1.0;
    }

    if (mode === 'gamma') {
      const alpha = params.alpha || 0.2;
      const beta = params.beta || 0.25;

      if (isHorizontal) {
        // α edge = TOP of black face → black face is BELOW the edge
        const faceX = Math.round(midX);
        const faceY = Math.floor(midY);  // Face BELOW the horizontal edge
        const isBlack = ((faceX + faceY) % 2) !== 0;
        const isInterior = Math.abs(faceX) + Math.abs(faceY) < N;
        if (isBlack && isInterior) {
          return gammaRandom(alpha, 1.0, rng);
        }
      } else {
        // β edge = right of black face → black face is to LEFT of edge
        const faceX = Math.floor(midX);
        const faceY = Math.round(midY);
        const isBlack = ((faceX + faceY) % 2) !== 0;
        const isInterior = Math.abs(faceX) + Math.abs(faceY) < N;
        if (isBlack && isInterior) {
          return gammaRandom(beta, 1.0, rng);
        }
      }
      return 1.0;
    }

    if (mode === 'gamma-periodic-2x2') {
      const k = params.k || 2;
      const l = params.l || 2;
      const alphaShapes = params.alphaShapes || [[0.20, 0.60], [1.20, 0.35]];
      const betaShapes = params.betaShapes || [[0.25, 1.00], [0.50, 1.50]];

      const periodicShape = (matrix, faceX, faceY) => {
        const d1 = faceX + faceY;
        const d2 = faceX - faceY;
        const pi = ((Math.floor(d1 / 2) % k) + k) % k;
        const pj = ((Math.floor(d2 / 2) % l) + l) % l;
        const rawShape = matrix[pi] && matrix[pi][pj];
        const shape = Number.isFinite(rawShape) ? rawShape : (parseFloat(rawShape) || 1.0);
        return Math.max(0.01, shape);
      };

      if (isHorizontal) {
        // α edge = TOP of black face → black face is BELOW the edge
        const faceX = Math.round(midX);
        const faceY = Math.floor(midY);
        const isBlack = ((faceX + faceY) % 2) !== 0;
        const isInterior = Math.abs(faceX) + Math.abs(faceY) < N;
        if (isBlack && isInterior) {
          return gammaRandom(periodicShape(alphaShapes, faceX, faceY), 1.0, rng);
        }
      } else {
        // β edge = right of black face → black face is to LEFT of edge
        const faceX = Math.floor(midX);
        const faceY = Math.round(midY);
        const isBlack = ((faceX + faceY) % 2) !== 0;
        const isInterior = Math.abs(faceX) + Math.abs(faceY) < N;
        if (isBlack && isInterior) {
          return gammaRandom(periodicShape(betaShapes, faceX, faceY), 1.0, rng);
        }
      }
      return 1.0;
    }

    if (mode === 'periodic') {
      const k = params.k || 2;
      const l = params.l || 2;
      const alphaW = params.alphaWeights || [[1, 1], [1, 1]];
      const betaW = params.betaWeights || [[1, 1], [1, 1]];
      const gammaW = params.gammaWeights || [[1, 1], [1, 1]];

      if (isHorizontal) {
        // Alpha edge (TOP of black face) → black face is BELOW the edge
        const faceX = Math.round(midX);
        const faceY = Math.floor(midY);  // Face BELOW the horizontal edge
        const isBlack = ((faceX + faceY) % 2) !== 0;
        const isInterior = Math.abs(faceX) + Math.abs(faceY) < N;
        if (isBlack && isInterior) {
          // Diagonal periodicity: k along (x+y), l along (x-y)
          const d1 = faceX + faceY;  // odd for black faces
          const d2 = faceX - faceY;  // odd for black faces
          const pi = ((Math.floor(d1 / 2) % k) + k) % k;
          const pj = ((Math.floor(d2 / 2) % l) + l) % l;
          return alphaW[pi][pj];
        }
      } else {
        // Vertical edge: check both adjacent faces
        const faceRightX = Math.ceil(midX);
        const faceRightY = Math.round(midY);
        const rightIsBlack = ((faceRightX + faceRightY) % 2) !== 0;
        const rightIsInterior = Math.abs(faceRightX) + Math.abs(faceRightY) < N;

        const faceLeftX = Math.floor(midX);
        const faceLeftY = Math.round(midY);
        const leftIsBlack = ((faceLeftX + faceLeftY) % 2) !== 0;
        const leftIsInterior = Math.abs(faceLeftX) + Math.abs(faceLeftY) < N;

        // gamma = left edge of black → face to right is black
        if (rightIsBlack && rightIsInterior) {
          const d1 = faceRightX + faceRightY;
          const d2 = faceRightX - faceRightY;
          const pi = ((Math.floor(d1 / 2) % k) + k) % k;
          const pj = ((Math.floor(d2 / 2) % l) + l) % l;
          return gammaW[pi][pj];
        }
        // beta = right edge of black → face to left is black
        if (leftIsBlack && leftIsInterior) {
          const d1 = faceLeftX + faceLeftY;
          const d2 = faceLeftX - faceLeftY;
          const pi = ((Math.floor(d1 / 2) % k) + k) % k;
          const pj = ((Math.floor(d2 / 2) % l) + l) % l;
          return betaW[pi][pj];
        }
      }
      return 1.0;
    }

    if (mode === 'straight-layered') {
      // Only vertical edges on RIGHT of black face get straight-layered weight
      // Layer index is faceY (horizontal layers)
      if (!isHorizontal) {
        const faceX = Math.floor(midX);  // Face to left
        const faceY = Math.round(midY);
        const isBlackLeft = ((faceX + faceY) % 2) !== 0;
        const isInterior = Math.abs(faceX) + Math.abs(faceY) < N;
        if (isBlackLeft && isInterior) {
          return rowWeights[faceY] || 1.0;
        }
      }
      return 1.0;
    }

    return 1.0;
  }

  // Convert edge array to 4N×4N master matrix (for C++ T-embedding)
  function toMasterMatrix(edges, N) {
    const dim = 4 * N;
    const weights = new Float64Array(dim * dim);
    weights.fill(1.0);

    for (const edge of edges) {
      const midX = (edge.x1 + edge.x2) / 2;
      const midY = (edge.y1 + edge.y2) / 2;
      const i = Math.floor(2 * (midY + N));
      const j = Math.floor(2 * (midX + N));
      if (i >= 0 && i < dim && j >= 0 && j < dim) {
        weights[i * dim + j] = edge.weight;
      }
    }

    return weights;
  }

  // Convert edge array to 2N×2N EKLP matrix (for shuffling)
  function toEKLPMatrix(edges, N) {
    const dim = 2 * N;
    const weights = new Float64Array(dim * dim);
    weights.fill(1.0);

    for (const edge of edges) {
      const midX = (edge.x1 + edge.x2) / 2;
      const midY = (edge.y1 + edge.y2) / 2;

      // Determine edge type and associated black face
      let edgeType, faceX, faceY;

      if (edge.isHorizontal) {
        // Horizontal: check faces above/below
        const faceBelowY = Math.floor(midY);
        const faceAboveY = Math.ceil(midY);
        const faceXCoord = Math.round(midX);

        const isBlackBelow = ((faceXCoord + faceBelowY) % 2) !== 0;
        const isBlackAbove = ((faceXCoord + faceAboveY) % 2) !== 0;

        if (isBlackBelow) {
          edgeType = 'alpha';  // Top of black
          faceX = faceXCoord;
          faceY = faceBelowY;
        } else if (isBlackAbove) {
          edgeType = 'delta';  // Bottom of black
          faceX = faceXCoord;
          faceY = faceAboveY;
        } else {
          continue;
        }
      } else {
        // Vertical: check faces left/right
        const faceLeftX = Math.floor(midX);
        const faceRightX = Math.ceil(midX);
        const faceYCoord = Math.round(midY);

        const isBlackLeft = ((faceLeftX + faceYCoord) % 2) !== 0;
        const isBlackRight = ((faceRightX + faceYCoord) % 2) !== 0;

        if (isBlackLeft) {
          edgeType = 'beta';  // Right of black
          faceX = faceLeftX;
          faceY = faceYCoord;
        } else if (isBlackRight) {
          edgeType = 'gamma';  // Left of black
          faceX = faceRightX;
          faceY = faceYCoord;
        } else {
          continue;
        }
      }

      // Map black face to EKLP cell using antidiagonal coords
      const diagI = Math.floor((faceX + faceY + N) / 2);
      const diagJ = Math.floor((faceX - faceY + N) / 2);

      if (diagI < 0 || diagI >= N || diagJ < 0 || diagJ >= N) continue;

      // Map edge type to position within 2×2 cell
      let i2, j2;
      switch (edgeType) {
        case 'alpha': i2 = 2 * diagI; j2 = 2 * diagJ + 1; break;
        case 'beta':  i2 = 2 * diagI; j2 = 2 * diagJ; break;
        case 'gamma': i2 = 2 * diagI + 1; j2 = 2 * diagJ; break;
        case 'delta': i2 = 2 * diagI + 1; j2 = 2 * diagJ + 1; break;
        default: continue;
      }

      if (i2 >= 0 && i2 < dim && j2 >= 0 && j2 < dim) {
        weights[i2 * dim + j2] = edge.weight;
      }
    }

    return weights;
  }

  // Helper: Read the 2×2 Gamma shape matrices from the UI
  function getGammaPeriodicShapeMatrix(prefix) {
    const matrix = [];
    for (let j = 0; j < 2; j++) {
      matrix[j] = [];
      for (let i = 0; i < 2; i++) {
        const el = document.getElementById(`gamma-periodic-${prefix}-${j}-${i}`);
        const value = el ? parseFloat(el.value) : 1.0;
        matrix[j][i] = Number.isFinite(value) && value > 0 ? value : 1.0;
      }
    }
    return matrix;
  }

  // Helper: Get current weight mode and params from UI
  function getCurrentWeightParams() {
    const preset = document.getElementById('weight-preset-select').value;

    if (preset === 'uniform') {
      return { mode: 'uniform', params: {} };

    } else if (preset === 'random-iid') {
      const seed = parseInt(document.getElementById('random-seed')?.value) || 42;
      const distType = document.getElementById('iid-distribution-select')?.value || 'uniform';
      return {
        mode: 'iid',
        params: {
          seed,
          distType,
          min: getNumericControlValue('iid-min', 0.5),
          max: getNumericControlValue('iid-max', 2.0),
          bernoulliP: getNumericControlValue('iid-bernoulli-p', 0.5),
          bernoulliV1: getNumericControlValue('iid-bernoulli-v1', 0.5),
          bernoulliV2: getNumericControlValue('iid-bernoulli-v2', 2.0),
          paretoAlpha: getNumericControlValue('iid-pareto-alpha', 2.0),
          paretoXmin: getNumericControlValue('iid-pareto-xmin', 1.0),
          geometricP: getNumericControlValue('iid-geom-p', 0.5)
        }
      };

    } else if (preset === 'random-layered') {
      const seed = parseInt(document.getElementById('layered-seed')?.value) || 42;
      const lp = typeof getLayeredParams === 'function' ? getLayeredParams() : { regime: 3 };
      return { mode: 'layered', params: { seed, ...lp } };

    } else if (preset === 'random-gamma') {
      const seed = parseInt(document.getElementById('gamma-seed')?.value) || 42;
      const alpha = parseFloat(document.getElementById('gamma-alpha')?.value) || 0.2;
      const beta = parseFloat(document.getElementById('gamma-beta')?.value) || 0.25;
      return { mode: 'gamma', params: { seed, alpha, beta } };

    } else if (preset === 'gamma-periodic-2x2') {
      const seed = parseInt(document.getElementById('gamma-periodic-seed')?.value) || 42;
      const alphaShapes = getGammaPeriodicShapeMatrix('alpha');
      const betaShapes = getGammaPeriodicShapeMatrix('beta');
      return { mode: 'gamma-periodic-2x2', params: { seed, k: 2, l: 2, alphaShapes, betaShapes } };

    } else if (preset === 'periodic') {
      const k = parseInt(document.getElementById('periodic-k')?.value) || 2;
      const l = parseInt(document.getElementById('periodic-l')?.value) || 2;
      // Use getPeriodicEdgeWeightsFromUI if available, else fall back
      let alphaWeights, betaWeights, gammaWeights;
      if (typeof getPeriodicEdgeWeightsFromUI === 'function') {
        const pw = getPeriodicEdgeWeightsFromUI(k, l);
        alphaWeights = pw.alpha;
        betaWeights = pw.beta;
        gammaWeights = pw.gamma;
      } else {
        alphaWeights = getPeriodicWeightsArray('alpha', k, l);
        betaWeights = getPeriodicWeightsArray('beta', k, l);
        gammaWeights = getPeriodicWeightsArray('gamma', k, l);
      }
      return { mode: 'periodic', params: { k, l, alphaWeights, betaWeights, gammaWeights } };

    } else if (preset === 'random-straight-layered') {
      const seed = parseInt(document.getElementById('straight-layered-seed')?.value) || 42;
      const slp = typeof getStraightLayeredParams === 'function' ? getStraightLayeredParams() : { regime: 3 };
      return { mode: 'straight-layered', params: { seed, ...slp } };
    }

    return { mode: 'uniform', params: {} };
  }

  // Helper: Extract periodic weights from UI into 2D array
  function getPeriodicWeightsArray(type, k, l) {
    const arr = [];
    for (let i = 0; i < k; i++) {
      arr[i] = [];
      for (let j = 0; j < l; j++) {
        const el = document.getElementById(`periodic-${type}-${i}-${j}`);
        arr[i][j] = el ? parseFloat(el.value) || 1.0 : 1.0;
      }
    }
    return arr;
  }

  function normalizeSampleWeightCacheValue(value) {
    if (ArrayBuffer.isView(value)) {
      return Array.from(value, normalizeSampleWeightCacheValue);
    }
    if (Array.isArray(value)) {
      return value.map(normalizeSampleWeightCacheValue);
    }
    if (value && typeof value === 'object') {
      return Object.keys(value).sort().reduce((acc, key) => {
        acc[key] = normalizeSampleWeightCacheValue(value[key]);
        return acc;
      }, {});
    }
    return value;
  }

  function createSampleWeightRequest(N, options = {}) {
    const preset = document.getElementById('weight-preset-select')?.value || 'all-ones';
    const { mode, params } = getCurrentWeightParams();
    const requestParams = (options.seedOverride !== undefined && getCurrentSampleEnvironmentSeedInputId())
      ? { ...params, seed: options.seedOverride }
      : params;
    return {
      N,
      preset,
      mode,
      params: requestParams
    };
  }

  function getSampleWeightCacheKey(request) {
    return JSON.stringify(normalizeSampleWeightCacheValue(request));
  }

  function getCachedSampleWeights(cacheKey) {
    if (!sampleWeightCache.has(cacheKey)) return null;
    const cached = sampleWeightCache.get(cacheKey);
    sampleWeightCache.delete(cacheKey);
    sampleWeightCache.set(cacheKey, cached);
    return cached;
  }

  function cacheSampleWeights(cacheKey, weights) {
    sampleWeightCache.set(cacheKey, weights);
    while (sampleWeightCache.size > SAMPLE_WEIGHT_CACHE_MAX_ENTRIES) {
      const oldestKey = sampleWeightCache.keys().next().value;
      sampleWeightCache.delete(oldestKey);
    }
  }

  function getOrGenerateSampleWeights(controls, profile = null, options = {}) {
    return measureSamplePhase(profile, 'weightGenerationConversionMs', () => {
      const request = createSampleWeightRequest(controls.N, options);
      const cacheable = SAMPLE_WEIGHT_CACHEABLE_PRESETS.has(request.preset);
      const cacheKey = cacheable ? getSampleWeightCacheKey(request) : null;

      if (profile) {
        profile.weightCacheKey = cacheKey;
        profile.weightCacheHit = false;
      }

      if (cacheable && !options.forceRegenerate) {
        const cached = getCachedSampleWeights(cacheKey);
        if (cached) {
          if (profile) profile.weightCacheHit = true;
          return cached;
        }
      }

      const edges = generateEdgeWeights(controls.N, request.mode, request.params);
      const weights = toEKLPMatrix(edges, controls.N);
      if (cacheable) {
        cacheSampleWeights(cacheKey, weights);
      }
      return weights;
    });
  }

  function copyWeightsToShufflingHeap(weightsPtr, eklpWeights) {
    if (eklpWeights instanceof Float64Array) {
      shufflingModule.HEAPF64.set(eklpWeights, weightsPtr >> 3);
      return;
    }

    const heapOffset = weightsPtr >> 3;
    if (Array.isArray(eklpWeights)) {
      for (let i = 0; i < eklpWeights.length; i++) {
        shufflingModule.HEAPF64[heapOffset + i] = Number(eklpWeights[i]);
      }
      return;
    }

    if (ArrayBuffer.isView(eklpWeights)) {
      shufflingModule.HEAPF64.set(Float64Array.from(eklpWeights), heapOffset);
      return;
    }

    throw new Error('Invalid EKLP weights buffer');
  }

  function parseShufflingJsonResponse(jsonStr) {
    let result;
    try {
      result = JSON.parse(jsonStr);
    } catch (error) {
      throw new Error(`Could not parse shuffling WASM response: ${error.message || error}`);
    }
    if (result && typeof result === 'object' && result.error) {
      throw new Error(result.error);
    }
    return result;
  }

  function decodeAndFreeShufflingResult(resultPtr, profile = null) {
    if (!resultPtr) {
      throw new Error('Shuffling WASM returned no result pointer.');
    }

    let jsonStr = '';
    try {
      jsonStr = measureSamplePhase(profile, 'utf8ConversionMs', () => (
        shufflingModule.UTF8ToString(resultPtr)
      ));
    } finally {
      shufflingFreeString(resultPtr);
    }

    return measureSamplePhase(profile, 'jsonParseMs', () => parseShufflingJsonResponse(jsonStr));
  }

  // Helper: Send weights to shuffling WASM and run simulation
  // Returns resultPtr (caller must free with shufflingFreeString)
  async function runShufflingWithWeights(N, eklpWeights, doubleDimer = true, profile = null) {
    const numWeights = eklpWeights.length;
    const weightsPtr = shufflingModule._malloc(numWeights * 8);
    try {
      if (!weightsPtr) {
        throw new Error('Could not allocate WASM heap space for EKLP weights.');
      }
      measureSamplePhase(profile, 'heapCopyMs', () => {
        copyWeightsToShufflingHeap(weightsPtr, eklpWeights);
      });
      return await measureSampleAsyncPhase(profile, 'wasmShufflingMs', async () => (
        doubleDimer
          ? await simulateAztecDoubleDimer(N, weightsPtr)
          : await simulateAztecIIDDirect(N, weightsPtr)
      ));
    } finally {
      shufflingModule._free(weightsPtr);
    }
  }

  // Helper: Apply master weights to geometry engine (Engine A)
  // Uses generateEdgeWeights() → toMasterMatrix() as single source of truth
  function applyMasterWeightsToGeometry(N) {
    if (!wasmReady) return;

    const { mode, params } = getCurrentWeightParams();
    const edges = generateEdgeWeights(N, mode, params);
    const masterWeights = toMasterMatrix(edges, N);

    // Allocate memory in geometry engine WASM heap
    const numWeights = masterWeights.length;
    const ptr = Module._malloc(numWeights * 8);

    try {
      if (!ptr) throw new Error('Could not allocate WASM heap space for T-embedding weights.');
      // Bulk copy is much faster and creates less pressure on mobile Safari than
      // calling Module.setValue once per entry.
      (Module.HEAPF64 || HEAPF64).set(masterWeights, ptr >> 3);

      // Apply to geometry engine
      applyExternalWeights(ptr, numWeights);
    } finally {
      Module._free(ptr);
    }
  }

  // Sample double dimer configuration for T-embedding visualization
  // Note: This visualization covers only interior quadrilateral faces (boundary excluded for visualization purposes)
  async function sampleTembDoubleDimer() {
    if (!wasmReady) {
      alert('WASM modules not ready. Please wait a moment and try again.');
      return;
    }

    // Get N from n (where n is T-embedding order)
    // T_{k} where k = n-2 has faces that correspond to Aztec diamond of size N = n-3
    const n = currentSimulationN;
    if (!n || n < 4) {
      alert('Please compute a T-embedding with n >= 4 first.');
      return;
    }

    const N = n - 3;
    if (N < 1) return;

    try {
      // Generate EKLP weights using single source of truth
      const { mode, params } = getCurrentWeightParams();
      const edges = generateEdgeWeights(N, mode, params);
      const eklpWeights = toEKLPMatrix(edges, N);
      const resultPtr = await runShufflingWithWeights(N, eklpWeights, true);

      // Parse result
      const result = decodeAndFreeShufflingResult(resultPtr);

      if (result.config1) {
        tembDoubleDimerConfig1 = result.config1;
        tembDoubleDimerConfig2 = result.config2;

        // Only set default width on first activation (preserve user settings on re-sample)
        const controlsEl = document.getElementById('dd-thickness-control');
        if (!tembDoubleDimerActive) {
          const edgeThickness = parseFloat(document.getElementById('main-2d-edge-thickness').value) || 2;
          document.getElementById('dd-edge-thickness').value = (6 * edgeThickness).toFixed(1);
        }

        tembDoubleDimerActive = true;
        controlsEl.style.display = 'flex';

        // Show min loop control if in double mode
        const viewMode = document.getElementById('dd-view-mode').value;
        const minLoopLabel = document.getElementById('dd-min-loop-label');
        if (minLoopLabel) {
          minLoopLabel.style.display = (viewMode === 'double') ? 'flex' : 'none';
        }

        // Disable origami overlay when showing dimer covering
        const origamiChk = document.getElementById('show-origami-chk');
        if (origamiChk) origamiChk.checked = false;

        // Re-render T-embedding with double dimer loops
        renderMain2DTemb();
      }

    } catch (e) {
      console.error('T-embedding double dimer sampling error:', e);
    }
  }

  function readRandomSampleControlPhase(profile, options = {}) {
    const controls = measureSamplePhase(profile, 'controlReadMs', () => readRandomSampleControls(options));
    profile.n = controls.N;
    profile.requestedN = controls.requestedN;
    profile.doubleDimer = controls.doubleDimer;
    return controls;
  }

  function updateRandomSampleState(result, controls, profile) {
    if (controls.doubleDimer && result.config1) {
      sampleDominoes = result.config1;
      sampleDominoes2 = result.config2 || [];
      sampleDoubleDimerEnvironmentMode = controls.annealedDoubleDimer ? 'annealed' : 'quenched';
    } else {
      sampleDominoes = Array.isArray(result) ? result : [];
      sampleDominoes2 = [];
      sampleDoubleDimerEnvironmentMode = 'quenched';
    }
    updateHeightFunctionModeLabel();
    if (profile) {
      profile.annealedDoubleDimer = !!controls.annealedDoubleDimer;
      profile.environmentSeeds = controls.environmentSeeds ? [...controls.environmentSeeds] : [];
    }
    invalidateSampleDoubleDimerLoopCache();
    invalidateSampleHeightFunctionCache();
    if (sample3DRenderedDominoes && sample3DRenderedDominoes !== sampleDominoes) {
      disposeSample3DGeometry();
    }
    sample2DRenderer?.invalidateCache();
    profile.dominoCount = sampleDominoes.length;
    profile.dominoCount2 = sampleDominoes2.length;
  }

  function isSample3DPaneVisible() {
    return !!(sampleIs3DView && sample3DContainer && sample3DContainer.style.display !== 'none');
  }

  function isHeightFunctionPaneVisible() {
    const container = document.getElementById('height-function-container');
    return !!(heightFunctionActive && container && container.style.display !== 'none');
  }

  function renderVisibleSampleViews(controls, profile) {
    // Preserve the current 2D pan/zoom when re-sampling, so a user can keep
    // inspecting the same local window.  The first sample still fits to view
    // because the renderer has no viewport yet; the explicit reset button calls
    // resetSampleView().
    measureSamplePhase(profile, 'twoDRenderMs', () => renderSample(profile));

    if (isSample3DPaneVisible()) {
      measureSamplePhase(profile, 'sample3DRenderMs', updateSample3DView);
    }

    updateHeightFunctionButtonVisibility();

    if (isHeightFunctionPaneVisible() && controls.doubleDimer && sampleDominoes2.length > 0) {
      try {
        if (!canRenderSampleHeightFunction()) {
          throw new Error(`sample too large for browser height-function rendering (>${SAMPLE_HEIGHT_FUNCTION_MAX_DOMINOES} dominoes per configuration)`);
        }
        measureSamplePhase(profile, 'heightFunctionPaneRenderMs', () => {
          const heightDiff = getCachedDoubleDimerHeightDifference(sampleDominoes, sampleDominoes2);
          renderHeightFunctionSurface(heightDiff);
        });
      } catch (error) {
        console.warn('Height function rendering skipped:', error);
        hideHeightFunctionPane();
      }
    }
  }

  async function runAnnealedDoubleDimerSample(controls, profile, requestId) {
    if (!controls.environmentSeeds || controls.environmentSeeds.length < 2) {
      throw new Error('Annealed double dimer needs two independent random environments.');
    }

    const runOne = async (index) => {
      setSampleProgressStage(profile, `Annealed dimer ${index + 1}/2`, index === 0 ? 0 : 50);
      const weights = getOrGenerateSampleWeights(controls, profile, {
        seedOverride: controls.environmentSeeds[index],
        forceRegenerate: true
      });
      const resultPtr = await runShufflingWithWeights(controls.N, weights, false, profile);
      const config = decodeAndFreeShufflingResult(resultPtr, profile);
      if (!Array.isArray(config)) {
        throw new Error(`Annealed dimer ${index + 1} did not return a single tiling.`);
      }
      return config;
    };

    const config1 = await runOne(0);
    if (!isActiveRandomSampleRequest(requestId)) return null;
    const config2 = await runOne(1);
    if (!isActiveRandomSampleRequest(requestId)) return null;
    return { config1, config2 };
  }

  async function generateRandomSample(options = {}) {
    const requestId = nextRandomSampleRequestId();
    const profile = createShuffledSamplerProfile(options);
    const isUserVisibleRequest = profile.source !== 'benchmark';

    clearSampleTimingDisplay();
    if (!wasmReady) {
      const error = new Error('WASM modules not ready');
      finishShuffledSamplerProfile(profile, 'error', error);
      setSampleStatus('Sampling failed: ' + error.message);
      if (options.throwOnError) throw error;
      return profile;
    }

    if (isUserVisibleRequest) {
      activeUserVisibleSampleRequestId = requestId;
      setSampleButtonBusy(true);
    }

    try {
      const controls = readRandomSampleControlPhase(profile, options);
      setSampleStatus(options.source === 'benchmark'
        ? `${options.label || 'Benchmark'}: sampling...`
        : controls.statusMessage);

      if (isUserVisibleRequest) {
        const progressLabel = controls.annealedDoubleDimer
          ? 'Sampling annealed double dimer'
          : (controls.doubleDimer ? 'Sampling double dimer' : 'Sampling');
        startSampleProgressPolling(profile, requestId, progressLabel);
      }

      let result;
      if (controls.annealedDoubleDimer) {
        result = await runAnnealedDoubleDimerSample(controls, profile, requestId);
        if (!result) {
          stopSampleProgressPolling();
          return finishStaleShuffledSamplerProfile(profile);
        }
        setSampleProgressStage(profile, 'Decoding', 100);
      } else {
        const sampleWeights = getOrGenerateSampleWeights(controls, profile, {
          forceRegenerate: controls.resampleEnvironment
        });
        const resultPtr = await runShufflingWithWeights(controls.N, sampleWeights, controls.doubleDimer, profile);
        setSampleProgressStage(profile, 'Decoding', 100);
        result = decodeAndFreeShufflingResult(resultPtr, profile);

        if (!isActiveRandomSampleRequest(requestId)) {
          stopSampleProgressPolling();
          return finishStaleShuffledSamplerProfile(profile);
        }
      }

      updateRandomSampleState(result, controls, profile);
      setSampleProgressStage(profile, 'Rendering', 100);
      renderVisibleSampleViews(controls, profile);

      finishShuffledSamplerProfile(profile, 'ok');
      stopSampleProgressPolling();
      if (profile.source !== 'benchmark') {
        setSampleStatus('');
      }
      return profile;

    } catch (e) {
      if (!isActiveRandomSampleRequest(requestId)) {
        stopSampleProgressPolling();
        return finishStaleShuffledSamplerProfile(profile);
      }
      console.error('Shuffling error:', e);
      stopSampleProgressPolling();
      finishShuffledSamplerProfile(profile, 'error', e);
      clearSampleTimingDisplay();
      setSampleStatus('Sampling failed: ' + (e.message || e));
      if (options.throwOnError) throw e;
      return profile;
    } finally {
      if (isUserVisibleRequest && activeUserVisibleSampleRequestId === requestId) {
        activeUserVisibleSampleRequestId = 0;
        stopSampleProgressPolling();
        setSampleButtonBusy(false);
      }
    }
  }

  function resetSampleView() {
    const renderer = getSample2DRenderer();
    if (renderer) {
      renderer.setSampleData(sampleDominoes, sampleDominoes2, {
        doubleDimer: doubleDimerMode,
        resetView: true
      });
      return;
    }

    if (sampleDominoes.length === 0) {
      sampleZoom = 1.0;
      samplePanX = 0;
      samplePanY = 0;
      return;
    }

    // Find bounds
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const d of sampleDominoes) {
      minX = Math.min(minX, d.x);
      maxX = Math.max(maxX, d.x + d.w);
      minY = Math.min(minY, d.y);
      maxY = Math.max(maxY, d.y + d.h);
    }

    const rect = sampleCanvas.getBoundingClientRect();
    const regionW = maxX - minX;
    const regionH = maxY - minY;
    const padding = 0.9;

    const zoomX = (rect.width * padding) / regionW;
    const zoomY = (rect.height * padding) / regionH;
    sampleZoom = Math.min(zoomX, zoomY, 50);

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    samplePanX = -centerX;
    samplePanY = -centerY;
  }

  function computeSampleDominoBounds(...dominoSets) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const dominoes of dominoSets) {
      if (!Array.isArray(dominoes)) continue;
      for (const d of dominoes) {
        minX = Math.min(minX, d.x);
        maxX = Math.max(maxX, d.x + d.w);
        minY = Math.min(minY, d.y);
        maxY = Math.max(maxY, d.y + d.h);
      }
    }
    if (!isFinite(minX) || !isFinite(maxX) || !isFinite(minY) || !isFinite(maxY)) return null;
    return {
      minX,
      maxX,
      minY,
      maxY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY)
    };
  }

  function createSampleCanvasSurface(width, height) {
    const safeWidth = Math.max(1, Math.ceil(width));
    const safeHeight = Math.max(1, Math.ceil(height));
    if (typeof OffscreenCanvas !== 'undefined') {
      return new OffscreenCanvas(safeWidth, safeHeight);
    }
    const canvas = document.createElement('canvas');
    canvas.width = safeWidth;
    canvas.height = safeHeight;
    return canvas;
  }

  function getSample2DDisplaySettings() {
    const palettes = window.ColorSchemes || [{ name: 'Domino Default', colors: ['#FFCD00', '#228B22', '#0057B7', '#DC143C'] }];
    const colors = palettes[samplePaletteIndex] ? palettes[samplePaletteIndex].colors : palettes[0].colors;
    const borderWidthVal = parseFloat(document.getElementById('sample-border-input')?.value);
    return {
      n: parseInt(document.getElementById('sample-N-input')?.value, 10) || 6,
      borderWidth: Number.isFinite(borderWidthVal) ? Math.max(0, borderWidthVal) : 1,
      useGrayscale: document.getElementById('sample-grayscale-checkbox')?.checked || false,
      minLoopLength,
      colorMap: {
        yellow: colors[0],
        green: colors[1],
        blue: colors[2],
        red: colors[3]
      }
    };
  }

  function getSampleDominoFillColor(d, settings) {
    return settings.useGrayscale ? getGrayscaleColor(d.color, d) : (settings.colorMap[d.color] || '#888');
  }

  function invalidateSampleDoubleDimerLoopCache() {
    sampleDoubleDimerLoopCache.config1 = null;
    sampleDoubleDimerLoopCache.config2 = null;
    sampleDoubleDimerLoopCache.base = null;
    sampleDoubleDimerLoopCache.drawableMinLoopLength = null;
    sampleDoubleDimerLoopCache.drawableEdges = null;
  }

  function invalidateSampleDoubleDimerLoopFilter() {
    sampleDoubleDimerLoopCache.drawableMinLoopLength = null;
    sampleDoubleDimerLoopCache.drawableEdges = null;
  }

  function getSampleDimerEdgeGeometry(d) {
    const cx = d.x + d.w / 2;
    const cy = d.y + d.h / 2;
    const horiz = d.w > d.h;
    let x1, y1, x2, y2;
    if (horiz) {
      x1 = cx - d.w / 4;
      x2 = cx + d.w / 4;
      y1 = y2 = cy;
    } else {
      x1 = x2 = cx;
      y1 = cy - d.h / 4;
      y2 = cy + d.h / 4;
    }
    const q = v => Math.round(v * 1000);
    const v1Key = `${q(x1)},${q(y1)}`;
    const v2Key = `${q(x2)},${q(y2)}`;
    const key = `${Math.min(q(x1), q(x2))},${Math.min(q(y1), q(y2))}-${Math.max(q(x1), q(x2))},${Math.max(q(y1), q(y2))}`;
    return { x1, y1, x2, y2, v1Key, v2Key, key };
  }

  function buildSampleDoubleDimerLoopData(config1, config2) {
    const edgeMap = new Map();
    const addEdges = (list, typeBit) => {
      for (const d of list || []) {
        const geom = getSampleDimerEdgeGeometry(d);
        if (!edgeMap.has(geom.key)) {
          edgeMap.set(geom.key, { ...geom, typeMask: 0, loopId: -1 });
        }
        edgeMap.get(geom.key).typeMask |= typeBit;
      }
    };

    addEdges(config1, 1);
    addEdges(config2, 2);

    const vertexToEdges = new Map();
    const allEdges = [];
    edgeMap.forEach(edge => {
      allEdges.push(edge);
      if (!vertexToEdges.has(edge.v1Key)) vertexToEdges.set(edge.v1Key, []);
      if (!vertexToEdges.has(edge.v2Key)) vertexToEdges.set(edge.v2Key, []);
      vertexToEdges.get(edge.v1Key).push(edge);
      vertexToEdges.get(edge.v2Key).push(edge);
    });

    let loopId = 0;
    const loopSizes = new Map();

    for (const edge of allEdges) {
      if (edge.loopId >= 0) continue;
      if (edge.typeMask === 3) {
        edge.loopId = -2;
        continue;
      }

      const queue = [edge];
      const visited = new Set([edge.key]);
      edge.loopId = loopId;
      let loopSize = 1;

      for (let head = 0; head < queue.length; head++) {
        const curr = queue[head];
        for (const vKey of [curr.v1Key, curr.v2Key]) {
          for (const neighbor of (vertexToEdges.get(vKey) || [])) {
            if (visited.has(neighbor.key) || neighbor.typeMask === 3) continue;
            visited.add(neighbor.key);
            neighbor.loopId = loopId;
            loopSize++;
            queue.push(neighbor);
          }
        }
      }

      loopSizes.set(loopId, loopSize);
      loopId++;
    }

    return { allEdges, loopSizes };
  }

  function getSampleDoubleDimerLoopData(profile = null) {
    if (sampleDoubleDimerLoopCache.config1 === sampleDominoes &&
        sampleDoubleDimerLoopCache.config2 === sampleDominoes2 &&
        sampleDoubleDimerLoopCache.base) {
      setSamplePhaseTiming(profile, 'doubleDimerLoopProcessingMs', 0);
      return sampleDoubleDimerLoopCache.base;
    }

    const started = performance.now();
    const base = buildSampleDoubleDimerLoopData(sampleDominoes, sampleDominoes2);
    sampleDoubleDimerLoopCache.config1 = sampleDominoes;
    sampleDoubleDimerLoopCache.config2 = sampleDominoes2;
    sampleDoubleDimerLoopCache.base = base;
    sampleDoubleDimerLoopCache.drawableMinLoopLength = null;
    sampleDoubleDimerLoopCache.drawableEdges = null;
    setSamplePhaseTiming(profile, 'doubleDimerLoopProcessingMs', performance.now() - started);
    return base;
  }

  function getSampleDoubleDimerDrawableEdges(profile = null) {
    const loopData = getSampleDoubleDimerLoopData(profile);
    if (sampleDoubleDimerLoopCache.drawableEdges &&
        sampleDoubleDimerLoopCache.drawableMinLoopLength === minLoopLength) {
      return sampleDoubleDimerLoopCache.drawableEdges;
    }

    const drawableEdges = [];
    for (const edge of loopData.allEdges) {
      const isDouble = edge.typeMask === 3;
      if (isDouble && minLoopLength > 2) continue;
      if (!isDouble && edge.loopId >= 0) {
        const loopSize = loopData.loopSizes.get(edge.loopId) || 0;
        if (loopSize < minLoopLength) continue;
      }

      let color, opacity;
      if (isDouble) {
        color = 'purple';
        opacity = 1.0;
      } else if (edge.typeMask & 1) {
        color = 'black';
        opacity = 1.0;
      } else {
        color = 'red';
        opacity = 0.8;
      }
      drawableEdges.push({ ...edge, color, opacity, isDouble });
    }

    sampleDoubleDimerLoopCache.drawableMinLoopLength = minLoopLength;
    sampleDoubleDimerLoopCache.drawableEdges = drawableEdges;
    return drawableEdges;
  }

  function drawSampleStandardDominoes(ctx, dominoes, settings, options = {}) {
    const batches = new Map();
    const seamPad = options.seamPad ? 0.03 : 0;
    for (const d of dominoes) {
      const fill = getSampleDominoFillColor(d, settings);
      if (!batches.has(fill)) batches.set(fill, []);
      batches.get(fill).push(d);
    }

    ctx.imageSmoothingEnabled = false;
    for (const [fill, group] of batches) {
      ctx.fillStyle = fill;
      for (const d of group) {
        ctx.fillRect(
          d.x - seamPad,
          d.y - seamPad,
          d.w + 2 * seamPad,
          d.h + 2 * seamPad
        );
      }
    }

    if (settings.borderWidth > 0) {
      ctx.save();
      ctx.strokeStyle = '#000';
      ctx.lineWidth = options.borderModelWidth ?? settings.borderWidth;
      ctx.beginPath();
      for (const d of dominoes) {
        ctx.rect(d.x, d.y, d.w, d.h);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawSampleDoubleDimerEdges(ctx, drawableEdges, settings, options = {}) {
    const screenLineWidth = Math.max(1.5, 3.5 * (options.zoom || 1) / 10) * Math.max(0.5, settings.borderWidth);
    const lineWidth = options.lineWidthModel ?? (screenLineWidth / Math.max(options.zoom || 1, 0.001));
    const circleRadius = options.circleRadiusModel ?? lineWidth;
    const batches = new Map();

    for (const edge of drawableEdges) {
      const key = `${edge.color}|${edge.opacity}`;
      if (!batches.has(key)) batches.set(key, []);
      batches.get(key).push(edge);
    }

    ctx.save();
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    for (const [key, edges] of batches) {
      const [color, opacityText] = key.split('|');
      ctx.globalAlpha = parseFloat(opacityText);
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const edge of edges) {
        ctx.moveTo(edge.x1, edge.y1);
        ctx.lineTo(edge.x2, edge.y2);
      }
      ctx.stroke();

      ctx.beginPath();
      for (const edge of edges) {
        ctx.moveTo(edge.x1 + circleRadius, edge.y1);
        ctx.arc(edge.x1, edge.y1, circleRadius, 0, Math.PI * 2);
        ctx.moveTo(edge.x2 + circleRadius, edge.y2);
        ctx.arc(edge.x2, edge.y2, circleRadius, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.restore();
  }

  class SampleDomino2DCanvasRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.dominoes = [];
      this.dominoes2 = [];
      this.doubleDimer = false;
      this.modelBounds = null;
      this.viewport = { zoom: 1, panX: 0, panY: 0 };
      this.hasViewport = false;
      this.cssWidth = 1;
      this.cssHeight = 1;
      this.dpr = 1;
      this.cache = null;
      this.cacheValid = false;
      this.cacheVersion = 0;
      this.cacheKey = '';
      this.framePending = false;
      this.dragStart = null;
      this.activePointers = new Map();
      this.primaryPointerId = null;
      this.pinchStart = null;
      // CSS also sets this, but keeping the property here helps iOS Safari when
      // the canvas is recreated or inline styles win.
      this.canvas.style.touchAction = 'none';
      this.bindEvents();
      this.resize(false);
    }

    bindEvents() {
      const pointerPoint = event => {
        const rect = this.canvas.getBoundingClientRect();
        return {
          clientX: event.clientX,
          clientY: event.clientY,
          canvasX: event.clientX - rect.left,
          canvasY: event.clientY - rect.top
        };
      };

      const twoPointerGesture = () => {
        const points = Array.from(this.activePointers.values()).slice(0, 2);
        if (points.length < 2) return null;
        const dx = points[1].clientX - points[0].clientX;
        const dy = points[1].clientY - points[0].clientY;
        const rect = this.canvas.getBoundingClientRect();
        return {
          distance: Math.max(1, Math.hypot(dx, dy)),
          midpointX: (points[0].clientX + points[1].clientX) / 2 - rect.left,
          midpointY: (points[0].clientY + points[1].clientY) / 2 - rect.top
        };
      };

      const beginPinch = () => {
        const gesture = twoPointerGesture();
        if (!gesture) return;
        const centerX = this.cssWidth / 2;
        const centerY = this.cssHeight / 2;
        this.pinchStart = {
          distance: gesture.distance,
          zoom: this.viewport.zoom,
          // Model point under the initial midpoint.  During pinch we keep this
          // point under the moving midpoint, so two fingers can pan and zoom at
          // once just like a native image viewer.
          modelX: (gesture.midpointX - centerX) / this.viewport.zoom - this.viewport.panX,
          modelY: (centerY - gesture.midpointY) / this.viewport.zoom - this.viewport.panY
        };
      };

      const beginSinglePointerPan = (pointerId, point) => {
        this.primaryPointerId = pointerId;
        this.pinchStart = null;
        this.dragStart = {
          x: point.clientX,
          y: point.clientY,
          panX: this.viewport.panX,
          panY: this.viewport.panY
        };
      };

      const finishPointer = event => {
        this.activePointers.delete(event.pointerId);
        this.canvas.releasePointerCapture?.(event.pointerId);

        if (this.activePointers.size === 0) {
          this.dragStart = null;
          this.pinchStart = null;
          this.primaryPointerId = null;
          this.canvas.classList.remove('dragging');
          return;
        }

        if (this.activePointers.size === 1) {
          const [pointerId, point] = this.activePointers.entries().next().value;
          beginSinglePointerPan(pointerId, point);
        } else {
          this.dragStart = null;
          this.primaryPointerId = null;
          beginPinch();
        }
      };

      this.canvas.addEventListener('pointerdown', event => {
        if (!this.dominoes.length) return;
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        event.preventDefault();
        const point = pointerPoint(event);
        this.activePointers.set(event.pointerId, point);
        this.canvas.classList.add('dragging');
        this.canvas.setPointerCapture?.(event.pointerId);

        if (this.activePointers.size === 1) {
          beginSinglePointerPan(event.pointerId, point);
        } else {
          this.dragStart = null;
          this.primaryPointerId = null;
          beginPinch();
        }
      });

      this.canvas.addEventListener('pointermove', event => {
        if (!this.activePointers.has(event.pointerId)) return;
        event.preventDefault();
        const point = pointerPoint(event);
        this.activePointers.set(event.pointerId, point);

        if (this.activePointers.size >= 2) {
          const gesture = twoPointerGesture();
          if (!gesture) return;
          if (!this.pinchStart) beginPinch();
          const zoom = Math.max(0.02, Math.min(200, this.pinchStart.zoom * gesture.distance / this.pinchStart.distance));
          const centerX = this.cssWidth / 2;
          const centerY = this.cssHeight / 2;
          this.viewport.zoom = zoom;
          this.viewport.panX = (gesture.midpointX - centerX) / zoom - this.pinchStart.modelX;
          this.viewport.panY = (centerY - gesture.midpointY) / zoom - this.pinchStart.modelY;
        } else if (this.dragStart && event.pointerId === this.primaryPointerId) {
          const dx = point.clientX - this.dragStart.x;
          const dy = point.clientY - this.dragStart.y;
          this.viewport.panX = this.dragStart.panX + dx / this.viewport.zoom;
          this.viewport.panY = this.dragStart.panY - dy / this.viewport.zoom;
        }

        this.publishViewport();
        this.scheduleDraw();
      });

      this.canvas.addEventListener('pointerup', finishPointer);
      this.canvas.addEventListener('pointercancel', finishPointer);

      this.canvas.addEventListener('wheel', event => {
        if (!this.dominoes.length) return;
        event.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const factor = event.deltaY > 0 ? 0.9 : 1.1;
        this.zoomBy(factor, event.clientX - rect.left, event.clientY - rect.top);
      }, { passive: false });

      this.canvas.addEventListener('dblclick', () => this.resetView());

      // Legacy iOS Safari emits gesture events for pinch.  Prevent the browser
      // page zoom so the gesture stays inside the tiling canvas.
      ['gesturestart', 'gesturechange', 'gestureend'].forEach(name => {
        this.canvas.addEventListener(name, event => event.preventDefault(), { passive: false });
      });
    }

    publishViewport() {
      sampleZoom = this.viewport.zoom;
      samplePanX = this.viewport.panX;
      samplePanY = this.viewport.panY;
    }

    setSampleData(dominoes, dominoes2, options = {}) {
      const nextDominoes = Array.isArray(dominoes) ? dominoes : [];
      const nextDominoes2 = Array.isArray(dominoes2) ? dominoes2 : [];
      const nextDoubleDimer = !!options.doubleDimer && nextDominoes2.length > 0;
      const changed = this.dominoes !== nextDominoes ||
        this.dominoes2 !== nextDominoes2 ||
        this.doubleDimer !== nextDoubleDimer;

      if (changed) {
        this.dominoes = nextDominoes;
        this.dominoes2 = nextDominoes2;
        this.doubleDimer = nextDoubleDimer;
        this.modelBounds = this.doubleDimer
          ? computeSampleDominoBounds(nextDominoes, nextDominoes2)
          : computeSampleDominoBounds(nextDominoes);
        this.invalidateCache();
      }

      if (options.resetView || !this.hasViewport || (changed && !this.modelBounds)) {
        this.fitToView();
      }
    }

    invalidateCache() {
      this.cache = null;
      this.cacheValid = false;
      this.cacheVersion++;
    }

    invalidateStyle() {
      this.invalidateCache();
      this.scheduleDraw();
    }

    resize(schedule = true) {
      const rect = this.canvas.getBoundingClientRect();
      this.cssWidth = Math.max(1, Math.round(rect.width || 1));
      this.cssHeight = Math.max(1, Math.round(rect.height || 1));
      this.dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 3));
      const pixelWidth = Math.max(1, Math.round(this.cssWidth * this.dpr));
      const pixelHeight = Math.max(1, Math.round(this.cssHeight * this.dpr));

      if (this.canvas.width !== pixelWidth || this.canvas.height !== pixelHeight) {
        this.canvas.width = pixelWidth;
        this.canvas.height = pixelHeight;
      }

      if (!this.hasViewport && this.modelBounds) this.fitToView();
      if (schedule) this.scheduleDraw();
    }

    fitToView() {
      if (!this.modelBounds) {
        this.viewport.zoom = 1;
        this.viewport.panX = 0;
        this.viewport.panY = 0;
        this.hasViewport = false;
        this.publishViewport();
        return;
      }

      const padding = 0.9;
      const zoomX = (this.cssWidth * padding) / this.modelBounds.width;
      const zoomY = (this.cssHeight * padding) / this.modelBounds.height;
      this.viewport.zoom = Math.min(zoomX, zoomY, 50);
      this.viewport.panX = -(this.modelBounds.minX + this.modelBounds.maxX) / 2;
      this.viewport.panY = -(this.modelBounds.minY + this.modelBounds.maxY) / 2;
      this.hasViewport = true;
      this.publishViewport();
    }

    resetView() {
      this.fitToView();
      this.scheduleDraw();
    }

    zoomBy(factor, anchorX = this.cssWidth / 2, anchorY = this.cssHeight / 2) {
      const oldZoom = this.viewport.zoom || 1;
      const newZoom = Math.max(0.02, Math.min(200, oldZoom * factor));
      const centerX = this.cssWidth / 2;
      const centerY = this.cssHeight / 2;
      const modelX = (anchorX - centerX) / oldZoom - this.viewport.panX;
      const modelY = (centerY - anchorY) / oldZoom - this.viewport.panY;
      this.viewport.zoom = newZoom;
      this.viewport.panX = (anchorX - centerX) / newZoom - modelX;
      this.viewport.panY = (centerY - anchorY) / newZoom - modelY;
      this.publishViewport();
      this.scheduleDraw();
    }

    scheduleDraw() {
      if (this.framePending) return;
      this.framePending = true;
      requestAnimationFrame(() => {
        this.framePending = false;
        this.drawFrame();
      });
    }

    renderNow(profile = null) {
      this.resize(false);
      this.framePending = false;
      this.drawFrame(profile);
    }

    getCacheBounds(settings) {
      const linePadding = this.doubleDimer
        ? Math.max(1, settings.borderWidth * 2)
        : Math.max(0.25, settings.borderWidth);
      const pad = SAMPLE_2D_CACHE_PADDING + linePadding;
      return {
        minX: this.modelBounds.minX - pad,
        maxX: this.modelBounds.maxX + pad,
        minY: this.modelBounds.minY - pad,
        maxY: this.modelBounds.maxY + pad,
        width: this.modelBounds.width + 2 * pad,
        height: this.modelBounds.height + 2 * pad
      };
    }

    makeCacheKey(settings) {
      return [
        this.cacheVersion,
        this.doubleDimer ? 'double' : 'single',
        settings.n,
        settings.borderWidth,
        settings.useGrayscale ? 1 : 0,
        settings.minLoopLength,
        settings.colorMap.yellow,
        settings.colorMap.green,
        settings.colorMap.blue,
        settings.colorMap.red
      ].join('|');
    }

    buildCache(settings, multiplier, profile = null) {
      const bounds = this.getCacheBounds(settings);
      const maxDim = Math.max(bounds.width, bounds.height, 1);
      const cacheScale = Math.max(0.5, Math.min(this.dpr * multiplier, SAMPLE_2D_CACHE_MAX_PX / maxDim));
      const surface = createSampleCanvasSurface(bounds.width * cacheScale, bounds.height * cacheScale);
      const ctx = surface.getContext('2d');
      ctx.save();
      ctx.scale(cacheScale, cacheScale);
      ctx.translate(-bounds.minX, -bounds.minY);
      ctx.clearRect(bounds.minX, bounds.minY, bounds.width, bounds.height);
      if (this.doubleDimer) {
        const drawableEdges = getSampleDoubleDimerDrawableEdges(profile);
        const screenLineWidth = Math.max(1.5, 3.5 * this.viewport.zoom / 10) * Math.max(0.5, settings.borderWidth);
        const modelLineWidth = Math.max(0.05, screenLineWidth / Math.max(this.viewport.zoom || 1, 0.001));
        drawSampleDoubleDimerEdges(ctx, drawableEdges, settings, {
          zoom: this.viewport.zoom,
          lineWidthModel: modelLineWidth,
          circleRadiusModel: modelLineWidth
        });
      } else {
        drawSampleStandardDominoes(ctx, this.dominoes, settings, {
          seamPad: true,
          borderModelWidth: Math.max(0.01, settings.borderWidth / Math.max(cacheScale, 1))
        });
      }
      ctx.restore();
      return { canvas: surface, bounds, scale: cacheScale };
    }

    ensureCache(settings, profile = null) {
      const key = this.makeCacheKey(settings);
      if (this.cacheValid && this.cache && this.cacheKey === key) return;

      const version = this.cacheVersion;
      this.cache = this.buildCache(settings, 1, profile);
      this.cacheKey = key;
      this.cacheValid = true;

      const hiResMultiplier = this.dpr > 1 ? SAMPLE_2D_HIRES_MULTIPLIER : 1.5;
      if (hiResMultiplier <= 1) return;
      setTimeout(() => {
        if (this.cacheVersion !== version || this.cacheKey !== key || !this.modelBounds) return;
        const latestSettings = getSample2DDisplaySettings();
        if (this.makeCacheKey(latestSettings) !== key) return;
        this.cache = this.buildCache(latestSettings, hiResMultiplier);
        this.scheduleDraw();
      }, 0);
    }

    drawExactFrame(ctx, settings, profile = null) {
      ctx.save();
      ctx.translate(
        this.cssWidth / 2 + this.viewport.panX * this.viewport.zoom,
        this.cssHeight / 2 - this.viewport.panY * this.viewport.zoom
      );
      ctx.scale(this.viewport.zoom, -this.viewport.zoom);

      if (this.doubleDimer) {
        const drawableEdges = getSampleDoubleDimerDrawableEdges(profile);
        drawSampleDoubleDimerEdges(ctx, drawableEdges, settings, { zoom: this.viewport.zoom });
      } else {
        drawSampleStandardDominoes(ctx, this.dominoes, settings, {
          borderModelWidth: settings.borderWidth / Math.max(this.viewport.zoom, 0.001)
        });
      }
      ctx.restore();
    }

    drawCachedFrame(ctx, settings, profile = null) {
      this.ensureCache(settings, profile);
      if (!this.cache) return;

      ctx.save();
      ctx.translate(
        this.cssWidth / 2 + this.viewport.panX * this.viewport.zoom,
        this.cssHeight / 2 - this.viewport.panY * this.viewport.zoom
      );
      ctx.scale(this.viewport.zoom, -this.viewport.zoom);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        this.cache.canvas,
        this.cache.bounds.minX,
        this.cache.bounds.minY,
        this.cache.bounds.width,
        this.cache.bounds.height
      );
      ctx.restore();
    }

    drawFrame(profile = null) {
      const ctx = this.ctx;
      if (!ctx) return;

      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.cssWidth, this.cssHeight);
      ctx.fillStyle = '#fafafa';
      ctx.fillRect(0, 0, this.cssWidth, this.cssHeight);
      ctx.imageSmoothingEnabled = false;

      if (this.dominoes.length > 0 && this.modelBounds) {
        const settings = getSample2DDisplaySettings();
        const exactRender = settings.n <= SAMPLE_2D_EXACT_RENDER_LIMIT;
        if (exactRender) {
          this.drawExactFrame(ctx, settings, profile);
        } else {
          this.drawCachedFrame(ctx, settings, profile);
        }
      }

      ctx.restore();
    }
  }

  function getSample2DRenderer() {
    if (!sample2DRenderer && sampleCanvas) {
      sample2DRenderer = new SampleDomino2DCanvasRenderer(sampleCanvas);
      window.tembSample2DRenderer = sample2DRenderer;
    }
    return sample2DRenderer;
  }

  function renderSample(profile = null) {
    const renderer = getSample2DRenderer();
    if (!renderer) return;
    renderer.setSampleData(sampleDominoes, sampleDominoes2, { doubleDimer: doubleDimerMode });
    renderer.renderNow(profile);
  }

  // Render double dimer loops on T-graph using FACE shading
  // T-graph faces correspond to Aztec diamond vertices
  // A domino covers 2 adjacent vertices → 2 adjacent faces

  // ============================================================
  // Circle Pattern Construction via Reflection
  // Given T-embedding, construct circle pattern C where:
  //   C(face) = position of dual graph vertex for that face
  // Algorithm: Pick starting face, set C = centroid, then propagate
  // by reflecting across shared T-embedding edges (BFS)
  // ============================================================

  function reflectAcrossLine(p, a, b) {
    // Reflect point p across line through a and b
    // Formula: P' = 2*Q - P where Q is the projection of P onto the line
    const dx = b.re - a.re;
    const dy = b.im - a.im;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-24) return p;  // Degenerate edge

    // Vector from a to p
    const px = p.re - a.re;
    const py = p.im - a.im;

    // Parameter t for projection Q = a + t*(b-a)
    const t = (px * dx + py * dy) / lenSq;

    // Q = projection of P onto line
    const qx = a.re + t * dx;
    const qy = a.im + t * dy;

    // Reflection: P' = 2Q - P
    return {
      re: 2 * qx - p.re,
      im: 2 * qy - p.im
    };
  }

  function buildCirclePattern(vertexMap, k) {
    // Returns Map: faceKey -> {re, im, type} for circle pattern vertex C
    // Uses CIRCUMCENTERS (equidistant from all vertices), not centroids
    const circlePattern = new Map();

    // Circumcenter of triangle with vertices (x1,y1), (x2,y2), (x3,y3)
    function triangleCircumcenter(v0, v1, v2) {
      const x1 = v0.re, y1 = v0.im;
      const x2 = v1.re, y2 = v1.im;
      const x3 = v2.re, y3 = v2.im;
      const D = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2));
      if (Math.abs(D) < 1e-12) return null; // Collinear points
      const sq1 = x1 * x1 + y1 * y1;
      const sq2 = x2 * x2 + y2 * y2;
      const sq3 = x3 * x3 + y3 * y3;
      return {
        re: (sq1 * (y2 - y3) + sq2 * (y3 - y1) + sq3 * (y1 - y2)) / D,
        im: (sq1 * (x3 - x2) + sq2 * (x1 - x3) + sq3 * (x2 - x1)) / D
      };
    }

    // Collect all quad faces (those with all 4 corners present)
    // For cyclic quads, use any 3 vertices to compute circumcenter
    for (const [key, v] of vertexMap) {
      const [i, j] = key.split(',').map(Number);
      const c0 = vertexMap.get(`${i},${j}`);
      const c1 = vertexMap.get(`${i+1},${j}`);
      const c2 = vertexMap.get(`${i+1},${j+1}`);
      const c3 = vertexMap.get(`${i},${j+1}`);
      if (c0 && c1 && c2 && c3) {
        // Use first 3 vertices for circumcenter (for cyclic quad, all give same result)
        const cc = triangleCircumcenter(c0, c1, c2);
        if (cc) {
          circlePattern.set(`q:${i},${j}`, {
            re: cc.re,
            im: cc.im,
            type: 'quad',
            i, j
          });
        }
      }
    }

    // Get all vertices and find the boundary
    const vertices = Array.from(vertexMap.values());
    if (vertices.length === 0) return circlePattern;

    // Find k from the vertex range (vertices go from -k-1 to k+1 on axes)
    let maxCoord = 0;
    for (const [key, v] of vertexMap) {
      const [i, j] = key.split(',').map(Number);
      maxCoord = Math.max(maxCoord, Math.abs(i), Math.abs(j));
    }
    const kVal = k !== undefined ? k : maxCoord - 1;

    // Add ALL triangular faces by iterating through face positions
    // A face at (fi, fj) has corners (fi,fj), (fi+1,fj), (fi+1,fj+1), (fi,fj+1)
    // If exactly 3 corners exist, it's a triangle
    for (let fi = -kVal - 1; fi <= kVal; fi++) {
      for (let fj = -kVal - 1; fj <= kVal; fj++) {
        // Skip if already a quad
        if (circlePattern.has(`q:${fi},${fj}`)) continue;

        const corners = [
          vertexMap.get(`${fi},${fj}`),
          vertexMap.get(`${fi+1},${fj}`),
          vertexMap.get(`${fi+1},${fj+1}`),
          vertexMap.get(`${fi},${fj+1}`)
        ];
        const existing = corners.filter(c => c);

        if (existing.length === 3) {
          // Triangle face - compute circumcenter
          const cc = triangleCircumcenter(existing[0], existing[1], existing[2]);
          if (cc) {
            circlePattern.set(`t:${fi},${fj}`, {
              re: cc.re,
              im: cc.im,
              type: 'tri',
              corners: existing,
              fi, fj
            });
          }
        }
      }
    }

    // 4 large boundary polygon faces (NE, NW, SW, SE)
    // For cyclic polygons, use first 3 non-collinear vertices for circumcenter
    function addPolygonCircumcenter(key, verts) {
      const valid = verts.filter(v => v);
      if (valid.length < 3) return;
      // Use first 3 vertices for circumcenter
      const cc = triangleCircumcenter(valid[0], valid[1], valid[2]);
      if (cc) {
        circlePattern.set(key, {
          re: cc.re,
          im: cc.im,
          type: 'boundary'
        });
      }
    }

    // Get the 4 tip vertices (alpha vertices at distance k+1 from origin)
    const rightTip = vertexMap.get(`${kVal+1},0`);
    const topTip = vertexMap.get(`0,${kVal+1}`);
    const leftTip = vertexMap.get(`${-(kVal+1)},0`);
    const bottomTip = vertexMap.get(`0,${-(kVal+1)}`);

    // NE face: right tip -> top tip -> interior chain back
    const neVerts = [rightTip, topTip];
    for (let s = 0; s <= kVal; s++) {
      neVerts.push(vertexMap.get(`${s},${kVal-s}`));
    }
    addPolygonCentroid('b:NE', neVerts);

    // NW face: top tip -> left tip -> interior chain back
    const nwVerts = [topTip, leftTip];
    for (let s = 0; s <= kVal; s++) {
      nwVerts.push(vertexMap.get(`${-kVal+s},${s}`));
    }
    addPolygonCentroid('b:NW', nwVerts);

    // SW face: left tip -> bottom tip -> interior chain back
    const swVerts = [leftTip, bottomTip];
    for (let s = 0; s <= kVal; s++) {
      swVerts.push(vertexMap.get(`${-s},${-kVal+s}`));
    }
    addPolygonCentroid('b:SW', swVerts);

    // SE face: bottom tip -> right tip -> interior chain back
    const seVerts = [bottomTip, rightTip];
    for (let s = 0; s <= kVal; s++) {
      seVerts.push(vertexMap.get(`${kVal-s},${-s}`));
    }
    addPolygonCentroid('b:SE', seVerts);

    return circlePattern;
  }

  // Compute simple incenter-based dual embedding (approximate incenters for each face)
  function computeIncenterEmbedding(vertexMap, k) {
    const embedding = new Map();

    // Helper: compute incenter of a triangle (weighted by opposite edge lengths)
    function triangleIncenter(v0, v1, v2) {
      const a = Math.sqrt((v1.re - v2.re) ** 2 + (v1.im - v2.im) ** 2); // opposite v0
      const b = Math.sqrt((v0.re - v2.re) ** 2 + (v0.im - v2.im) ** 2); // opposite v1
      const c = Math.sqrt((v0.re - v1.re) ** 2 + (v0.im - v1.im) ** 2); // opposite v2
      const sum = a + b + c;
      if (sum < 1e-12) return { re: (v0.re + v1.re + v2.re) / 3, im: (v0.im + v1.im + v2.im) / 3 };
      return {
        re: (a * v0.re + b * v1.re + c * v2.re) / sum,
        im: (a * v0.im + b * v1.im + c * v2.im) / sum
      };
    }

    // Helper: compute approximate incenter of a quadrilateral (weighted by diagonal edge lengths)
    function quadIncenter(v0, v1, v2, v3) {
      // Weight each vertex by length of opposite diagonal
      const d02 = Math.sqrt((v0.re - v2.re) ** 2 + (v0.im - v2.im) ** 2);
      const d13 = Math.sqrt((v1.re - v3.re) ** 2 + (v1.im - v3.im) ** 2);
      // v0 and v2 get weight from d13, v1 and v3 get weight from d02
      const sum = 2 * (d02 + d13);
      if (sum < 1e-12) return { re: (v0.re + v1.re + v2.re + v3.re) / 4, im: (v0.im + v1.im + v2.im + v3.im) / 4 };
      return {
        re: (d13 * v0.re + d02 * v1.re + d13 * v2.re + d02 * v3.re) / sum,
        im: (d13 * v0.im + d02 * v1.im + d13 * v2.im + d02 * v3.im) / sum
      };
    }

    // Helper: polygon incenter approximation
    function polygonIncenter(verts) {
      const valid = verts.filter(v => v);
      if (valid.length < 3) return null;
      if (valid.length === 3) return triangleIncenter(valid[0], valid[1], valid[2]);
      // For larger polygons, use edge-length weighted average
      let sumRe = 0, sumIm = 0, totalWeight = 0;
      for (let i = 0; i < valid.length; i++) {
        const prev = valid[(i - 1 + valid.length) % valid.length];
        const curr = valid[i];
        const next = valid[(i + 1) % valid.length];
        const w1 = Math.sqrt((curr.re - prev.re) ** 2 + (curr.im - prev.im) ** 2);
        const w2 = Math.sqrt((curr.re - next.re) ** 2 + (curr.im - next.im) ** 2);
        const weight = w1 + w2;
        sumRe += weight * curr.re;
        sumIm += weight * curr.im;
        totalWeight += weight;
      }
      if (totalWeight < 1e-12) {
        sumRe = valid.reduce((s, v) => s + v.re, 0) / valid.length;
        sumIm = valid.reduce((s, v) => s + v.im, 0) / valid.length;
        return { re: sumRe, im: sumIm };
      }
      return { re: sumRe / totalWeight, im: sumIm / totalWeight };
    }

    // Quad faces
    for (const [key, v] of vertexMap) {
      const [i, j] = key.split(',').map(Number);
      const c0 = vertexMap.get(`${i},${j}`);
      const c1 = vertexMap.get(`${i+1},${j}`);
      const c2 = vertexMap.get(`${i+1},${j+1}`);
      const c3 = vertexMap.get(`${i},${j+1}`);
      if (c0 && c1 && c2 && c3) {
        embedding.set(`q:${i},${j}`, quadIncenter(c0, c1, c2, c3));
      }
    }

    // Triangle faces
    for (let fi = -k - 1; fi <= k; fi++) {
      for (let fj = -k - 1; fj <= k; fj++) {
        if (embedding.has(`q:${fi},${fj}`)) continue;
        const corners = [
          vertexMap.get(`${fi},${fj}`),
          vertexMap.get(`${fi+1},${fj}`),
          vertexMap.get(`${fi+1},${fj+1}`),
          vertexMap.get(`${fi},${fj+1}`)
        ];
        const existing = corners.filter(c => c);
        if (existing.length === 3) {
          embedding.set(`t:${fi},${fj}`, triangleIncenter(existing[0], existing[1], existing[2]));
        }
      }
    }

    // Boundary polygon faces
    const kVal = k;
    const rightTip = vertexMap.get(`${kVal+1},0`);
    const topTip = vertexMap.get(`0,${kVal+1}`);
    const leftTip = vertexMap.get(`${-(kVal+1)},0`);
    const bottomTip = vertexMap.get(`0,${-(kVal+1)}`);

    const neVerts = [rightTip, topTip];
    for (let s = 0; s <= kVal; s++) neVerts.push(vertexMap.get(`${s},${kVal-s}`));
    const neInc = polygonIncenter(neVerts);
    if (neInc) embedding.set('b:NE', neInc);

    const nwVerts = [topTip, leftTip];
    for (let s = 0; s <= kVal; s++) nwVerts.push(vertexMap.get(`${-s},${kVal-s}`));
    const nwInc = polygonIncenter(nwVerts);
    if (nwInc) embedding.set('b:NW', nwInc);

    const swVerts = [leftTip, bottomTip];
    for (let s = 0; s <= kVal; s++) swVerts.push(vertexMap.get(`${-kVal+s},${-s}`));
    const swInc = polygonIncenter(swVerts);
    if (swInc) embedding.set('b:SW', swInc);

    const seVerts = [bottomTip, rightTip];
    for (let s = 0; s <= kVal; s++) seVerts.push(vertexMap.get(`${kVal-s},${-s}`));
    const seInc = polygonIncenter(seVerts);
    if (seInc) embedding.set('b:SE', seInc);

    return embedding;
  }

  // Compute dual graph embedding C(w) via reflection algorithm (Lemma 2.3)
  // C(b) and C(w) are symmetric with respect to the T-embedding edge separating them
  function computeDualEmbedding(vertexMap, k, startRe, startIm) {
    // First build face structure (like buildCirclePattern but we'll compute positions differently)
    const faces = new Map();  // faceKey -> { type }

    // Collect all faces
    for (const [key, v] of vertexMap) {
      const [i, j] = key.split(',').map(Number);
      const c0 = vertexMap.get(`${i},${j}`);
      const c1 = vertexMap.get(`${i+1},${j}`);
      const c2 = vertexMap.get(`${i+1},${j+1}`);
      const c3 = vertexMap.get(`${i},${j+1}`);
      if (c0 && c1 && c2 && c3) {
        faces.set(`q:${i},${j}`, { type: 'quad', i, j });
      }
    }

    // Add triangular boundary faces
    for (let fi = -k - 1; fi <= k; fi++) {
      for (let fj = -k - 1; fj <= k; fj++) {
        if (faces.has(`q:${fi},${fj}`)) continue;
        const corners = [
          vertexMap.has(`${fi},${fj}`),
          vertexMap.has(`${fi+1},${fj}`),
          vertexMap.has(`${fi+1},${fj+1}`),
          vertexMap.has(`${fi},${fj+1}`)
        ];
        const count = corners.filter(c => c).length;
        if (count === 3) {
          faces.set(`t:${fi},${fj}`, { type: 'tri', fi, fj });
        }
      }
    }

    // Add 4 boundary polygon faces
    faces.set('b:NE', { type: 'boundary' });
    faces.set('b:NW', { type: 'boundary' });
    faces.set('b:SW', { type: 'boundary' });
    faces.set('b:SE', { type: 'boundary' });

    // Build adjacency: for each T-embedding edge, which faces share it
    const edgeToFaces = new Map();
    const addFaceToEdge = (i1, j1, i2, j2, faceKey) => {
      const v1 = `${i1},${j1}`, v2 = `${i2},${j2}`;
      const edgeKey = v1 < v2 ? `${v1}|${v2}` : `${v2}|${v1}`;
      if (!edgeToFaces.has(edgeKey)) edgeToFaces.set(edgeKey, []);
      edgeToFaces.get(edgeKey).push(faceKey);
    };

    // Register faces with their T-embedding edges
    for (const [faceKey, faceData] of faces) {
      if (faceKey.startsWith('q:')) {
        const { i, j } = faceData;
        addFaceToEdge(i, j, i+1, j, faceKey);
        addFaceToEdge(i+1, j, i+1, j+1, faceKey);
        addFaceToEdge(i+1, j+1, i, j+1, faceKey);
        addFaceToEdge(i, j+1, i, j, faceKey);
      } else if (faceKey.startsWith('t:')) {
        const { fi, fj } = faceData;
        const c00 = vertexMap.has(`${fi},${fj}`);
        const c10 = vertexMap.has(`${fi+1},${fj}`);
        const c11 = vertexMap.has(`${fi+1},${fj+1}`);
        const c01 = vertexMap.has(`${fi},${fj+1}`);
        if (c00 && c10) addFaceToEdge(fi, fj, fi+1, fj, faceKey);
        if (c10 && c11) addFaceToEdge(fi+1, fj, fi+1, fj+1, faceKey);
        if (c11 && c01) addFaceToEdge(fi+1, fj+1, fi, fj+1, faceKey);
        if (c01 && c00) addFaceToEdge(fi, fj+1, fi, fj, faceKey);
        // Diagonal edges (needed for dual graph connectivity to boundary polygons)
        if (c10 && c01 && (c00 !== c11)) addFaceToEdge(fi+1, fj, fi, fj+1, faceKey);
        if (c00 && c11 && (c10 !== c01)) addFaceToEdge(fi, fj, fi+1, fj+1, faceKey);
      } else if (faceKey === 'b:NE') {
        // Diagonal chain: (k,0) -> (k-1,1) -> ... -> (0,k)
        for (let s = 0; s < k; s++) addFaceToEdge(k-s, s, k-s-1, s+1, faceKey);
        // Spoke edges to tips
        addFaceToEdge(k+1, 0, k, 0, faceKey);
        addFaceToEdge(0, k+1, 0, k, faceKey);
      } else if (faceKey === 'b:NW') {
        // Diagonal chain: (0,k) -> (-1,k-1) -> ... -> (-k,0)
        for (let s = 0; s < k; s++) addFaceToEdge(-s, k-s, -s-1, k-s-1, faceKey);
        // Spoke edges to tips
        addFaceToEdge(0, k+1, 0, k, faceKey);
        addFaceToEdge(-(k+1), 0, -k, 0, faceKey);
      } else if (faceKey === 'b:SW') {
        // Diagonal chain: (-k,0) -> (-k+1,-1) -> ... -> (0,-k)
        for (let s = 0; s < k; s++) addFaceToEdge(-k+s, -s, -k+s+1, -s-1, faceKey);
        // Spoke edges to tips
        addFaceToEdge(-(k+1), 0, -k, 0, faceKey);
        addFaceToEdge(0, -(k+1), 0, -k, faceKey);
      } else if (faceKey === 'b:SE') {
        // Diagonal chain: (0,-k) -> (1,-k+1) -> ... -> (k,0)
        for (let s = 0; s < k; s++) addFaceToEdge(s, -k+s, s+1, -k+s+1, faceKey);
        // Spoke edges to tips
        addFaceToEdge(0, -(k+1), 0, -k, faceKey);
        addFaceToEdge(k+1, 0, k, 0, faceKey);
      }
    }

    // Build face adjacency from edge info
    const faceNeighbors = new Map();  // faceKey -> [{neighbor, edge: [v1, v2]}]
    for (const [faceKey] of faces) {
      faceNeighbors.set(faceKey, []);
    }
    for (const [edgeKey, facesOnEdge] of edgeToFaces) {
      if (facesOnEdge.length === 2) {
        const [f1, f2] = facesOnEdge;
        const [v1str, v2str] = edgeKey.split('|');
        const [i1, j1] = v1str.split(',').map(Number);
        const [i2, j2] = v2str.split(',').map(Number);
        faceNeighbors.get(f1).push({ neighbor: f2, v1: {i: i1, j: j1}, v2: {i: i2, j: j2} });
        faceNeighbors.get(f2).push({ neighbor: f1, v1: {i: i1, j: j1}, v2: {i: i2, j: j2} });
      }
    }

    // Reflection function: reflect point z across line through T-embedding edge
    function reflectAcrossEdge(z, v1coords, v2coords) {
      const p1 = vertexMap.get(`${v1coords.i},${v1coords.j}`);
      const p2 = vertexMap.get(`${v2coords.i},${v2coords.j}`);
      if (!p1 || !p2) return z;  // Fallback if vertex not found

      // Line direction d = p2 - p1
      const dRe = p2.re - p1.re;
      const dIm = p2.im - p1.im;
      const dNormSq = dRe * dRe + dIm * dIm;
      if (dNormSq < 1e-12) return z;  // Degenerate edge

      // d² in complex: (dRe + i*dIm)² = dRe² - dIm² + 2i*dRe*dIm
      const d2Re = dRe * dRe - dIm * dIm;
      const d2Im = 2 * dRe * dIm;

      // conj(z - p1)
      const diffRe = z.re - p1.re;
      const diffIm = z.im - p1.im;
      const conjDiffRe = diffRe;
      const conjDiffIm = -diffIm;

      // d² / |d|² * conj(z - p1)
      const scaledRe = (d2Re * conjDiffRe - d2Im * conjDiffIm) / dNormSq;
      const scaledIm = (d2Re * conjDiffIm + d2Im * conjDiffRe) / dNormSq;

      // Result = p1 + scaled
      return {
        re: p1.re + scaledRe,
        im: p1.im + scaledIm
      };
    }

    // BFS to compute embedding starting from boundary face b:NE
    const embedding = new Map();
    const startFace = 'b:NE';

    embedding.set(startFace, { re: startRe, im: startIm });

    const queue = [embedding.keys().next().value];
    const visited = new Set(queue);

    while (queue.length > 0) {
      const current = queue.shift();
      const currentPos = embedding.get(current);
      const neighbors = faceNeighbors.get(current) || [];

      for (const { neighbor, v1, v2 } of neighbors) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          // Reflect current position across the shared edge
          const neighborPos = reflectAcrossEdge(currentPos, v1, v2);
          embedding.set(neighbor, neighborPos);
          queue.push(neighbor);
        }
      }
    }

    return embedding;
  }

  // Compute circumcircles at T-embedding vertices for circle pattern visualization
  // For each T-embedding vertex v, all adjacent dual vertices C(face) lie on a circumcircle
  // This is the circle pattern property from Lemma 2.3 of CLR paper
  function computeCirclePatterns(vertexMap, dualEmbedding, k) {
    const circles = new Map();  // vertexKey -> { center, radius, vertexPos }

    // Circumcircle through 3 points
    function circumcircle(p1, p2, p3) {
      const ax = p1.re, ay = p1.im;
      const bx = p2.re, by = p2.im;
      const cx = p3.re, cy = p3.im;
      const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
      if (Math.abs(d) < 1e-12) return null;  // Collinear points
      const sq1 = ax * ax + ay * ay;
      const sq2 = bx * bx + by * by;
      const sq3 = cx * cx + cy * cy;
      const ux = (sq1 * (by - cy) + sq2 * (cy - ay) + sq3 * (ay - by)) / d;
      const uy = (sq1 * (cx - bx) + sq2 * (ax - cx) + sq3 * (bx - ax)) / d;
      const r = Math.sqrt((ax - ux) ** 2 + (ay - uy) ** 2);
      return { center: { re: ux, im: uy }, radius: r };
    }

    // For each T-embedding vertex, find adjacent dual faces
    for (const [vertexKey, vertexPos] of vertexMap) {
      const [i, j] = vertexKey.split(',').map(Number);

      // Adjacent faces to vertex (i,j):
      // - Quad faces: q:i,j (upper-right), q:i-1,j (upper-left), q:i-1,j-1 (lower-left), q:i,j-1 (lower-right)
      // - Triangle faces at same positions if quad doesn't exist
      const adjacentFaceKeys = [];

      // Check each of the 4 potential adjacent faces
      const potentialFaces = [
        { qi: i, qj: j },       // upper-right
        { qi: i - 1, qj: j },   // upper-left
        { qi: i - 1, qj: j - 1 }, // lower-left
        { qi: i, qj: j - 1 }    // lower-right
      ];

      for (const { qi, qj } of potentialFaces) {
        const quadKey = `q:${qi},${qj}`;
        const triKey = `t:${qi},${qj}`;
        if (dualEmbedding.has(quadKey)) {
          adjacentFaceKeys.push(quadKey);
        } else if (dualEmbedding.has(triKey)) {
          adjacentFaceKeys.push(triKey);
        }
      }

      // Check boundary faces for vertices on the boundary
      // NE boundary: vertices with i + j = k
      if (i + j === k && i >= 0 && j >= 0 && dualEmbedding.has('b:NE')) {
        adjacentFaceKeys.push('b:NE');
      }
      // NW boundary: vertices with -i + j = k
      if (-i + j === k && i <= 0 && j >= 0 && dualEmbedding.has('b:NW')) {
        adjacentFaceKeys.push('b:NW');
      }
      // SW boundary: vertices with -i - j = k
      if (-i - j === k && i <= 0 && j <= 0 && dualEmbedding.has('b:SW')) {
        adjacentFaceKeys.push('b:SW');
      }
      // SE boundary: vertices with i - j = k
      if (i - j === k && i >= 0 && j <= 0 && dualEmbedding.has('b:SE')) {
        adjacentFaceKeys.push('b:SE');
      }

      // Need at least 3 points for a circumcircle
      if (adjacentFaceKeys.length < 3) continue;

      // Get positions of adjacent dual vertices
      const points = adjacentFaceKeys
        .map(key => dualEmbedding.get(key))
        .filter(p => p);

      if (points.length < 3) continue;

      // Compute circumcircle using first 3 points
      const circle = circumcircle(points[0], points[1], points[2]);
      if (circle) {
        circles.set(vertexKey, {
          center: circle.center,
          radius: circle.radius,
          vertexPos: vertexPos
        });
      }
    }

    return circles;
  }

  // Render circle patterns (circumcircles at T-embedding vertices)
  function renderCirclePatterns(ctx, circlePatterns, scale, centerX, centerY, centerRe, centerIm) {
    if (!circlePatterns || circlePatterns.size === 0) return;

    const circleWidth = parseFloat(document.getElementById('circle-line-width').value) || 1.5;
    ctx.strokeStyle = '#DAA520';  // Goldenrod color
    ctx.lineWidth = Math.max(circleWidth, scale / 300 * circleWidth);
    ctx.globalAlpha = 0.7;

    for (const [vertexKey, circleData] of circlePatterns) {
      const { center, radius } = circleData;

      // Transform to canvas coordinates
      const canvasX = centerX + (center.re - centerRe) * scale;
      const canvasY = centerY - (center.im - centerIm) * scale;
      const canvasRadius = radius * scale;

      // Skip tiny or huge circles
      if (canvasRadius < 1 || canvasRadius > 2000) continue;

      ctx.beginPath();
      ctx.arc(canvasX, canvasY, canvasRadius, 0, 2 * Math.PI);
      ctx.stroke();
    }

    ctx.globalAlpha = 1.0;
  }

  function renderTembDoubleDimerFaces(ctx, dualEmbedding, scale, centerX, centerY, centerRe, centerIm) {
    if (!tembDoubleDimerConfig1 || tembDoubleDimerConfig1.length === 0) return;
    if (!tembDoubleDimerConfig2 || tembDoubleDimerConfig2.length === 0) return;
    if (!dualEmbedding || dualEmbedding.size === 0) return;

    const N = currentSimulationN;

    // Offset to align domino coords with T-graph face indices
    // Found empirically: X=0, Y=-2 works for various n values
    const xOffset = 0;
    const yOffset = -2;

    // Map Aztec diamond vertex (unit square center) to T-graph face lower-left corner
    function aztecVertexToFace(vx, vy) {
      const i = Math.floor(Math.round(vx + xOffset) / 2);
      const j = Math.floor(Math.round(vy + yOffset) / 2);
      return `${i},${j}`;
    }

    // Extract the two unit square centers covered by a domino
    function dominoToFaces(d) {
      const faces = [];
      if (d.w > d.h) {
        // Horizontal domino: covers (x+1, y+1) and (x+3, y+1) if w=4, h=2
        // Or in unit coords: left square at (x + w/4, y + h/2), right at (x + 3w/4, y + h/2)
        const cy = d.y + d.h / 2;
        const cx1 = d.x + d.w / 4;
        const cx2 = d.x + 3 * d.w / 4;
        faces.push(aztecVertexToFace(cx1, cy));
        faces.push(aztecVertexToFace(cx2, cy));
      } else {
        // Vertical domino: covers (x+1, y+1) and (x+1, y+3) if w=2, h=4
        const cx = d.x + d.w / 2;
        const cy1 = d.y + d.h / 4;
        const cy2 = d.y + 3 * d.h / 4;
        faces.push(aztecVertexToFace(cx, cy1));
        faces.push(aztecVertexToFace(cx, cy2));
      }
      return faces;
    }

    // Create domino key for edge identification
    function dominoKey(d) {
      // Use domino position and size as unique identifier
      return `${d.x},${d.y},${d.w},${d.h}`;
    }

    // Build domino (edge) sets for both configurations
    const dominoSet1 = new Map();  // key -> domino
    const dominoSet2 = new Map();

    for (const d of tembDoubleDimerConfig1) {
      dominoSet1.set(dominoKey(d), d);
    }
    for (const d of tembDoubleDimerConfig2) {
      dominoSet2.set(dominoKey(d), d);
    }

    // Check view mode: single (config1 only) or double (XOR)
    const viewMode = document.getElementById('dd-view-mode')?.value || 'double';
    let dominosToDraw;

    if (viewMode === 'single') {
      // Single dimer: show just config1
      dominosToDraw = tembDoubleDimerConfig1;
      window._tembDoubleDominoes = [];  // Clear double edges in single mode
    } else {
      // Double dimer: XOR of both configs (symmetric difference) + double edges
      // XOR dominoes form closed loops, double edges are shown separately
      const xorDominoes = [];
      const doubleDominoes = [];  // edges appearing in both configs
      for (const [key, d] of dominoSet1) {
        if (dominoSet2.has(key)) {
          doubleDominoes.push(d);  // in both configs
        } else {
          xorDominoes.push(d);
        }
      }
      for (const [key, d] of dominoSet2) {
        if (!dominoSet1.has(key)) {
          xorDominoes.push(d);
        }
      }

      // Get min loop length filter
      const minLoopInput = document.getElementById('dd-min-loop-length');
      const minLoopLength = minLoopInput ? parseInt(minLoopInput.value) || 2 : 2;

      // Build adjacency graph: face -> list of adjacent faces via XOR dominoes
      const faceAdj = new Map();  // face -> [{ face, domino }]
      for (const d of xorDominoes) {
        const faces = dominoToFaces(d);
        if (faces.length !== 2) continue;
        const [f1, f2] = faces;
        if (!faceAdj.has(f1)) faceAdj.set(f1, []);
        if (!faceAdj.has(f2)) faceAdj.set(f2, []);
        faceAdj.get(f1).push({ face: f2, domino: d });
        faceAdj.get(f2).push({ face: f1, domino: d });
      }

      // Find connected components (loops) using BFS
      const visited = new Set();
      const loops = [];  // each loop = array of dominoes

      for (const startFace of faceAdj.keys()) {
        if (visited.has(startFace)) continue;

        const loopDominoes = [];
        const queue = [startFace];
        visited.add(startFace);

        while (queue.length > 0) {
          const face = queue.shift();
          for (const { face: neighbor, domino } of (faceAdj.get(face) || [])) {
            // Add domino if not already added (check by reference)
            if (!loopDominoes.includes(domino)) {
              loopDominoes.push(domino);
            }
            if (!visited.has(neighbor)) {
              visited.add(neighbor);
              queue.push(neighbor);
            }
          }
        }

        if (loopDominoes.length >= minLoopLength) {
          loops.push(loopDominoes);
        }
      }

      // Flatten filtered loops into dominosToDraw
      // Include double edges if minLoopLength <= 2 (they form 2-loops)
      dominosToDraw = loops.flat();

      // Store double dominoes for separate rendering
      window._tembDoubleDominoes = (minLoopLength <= 2) ? doubleDominoes : [];
    }

    // Helper to convert T-vertex to screen coords
    const toScreen = (v) => ({
      x: centerX + (v.re - centerRe) * scale,
      y: centerY - (v.im - centerIm) * scale
    });

    // Get face center from dual embedding
    // faceKey is "i,j" but dualEmbedding uses "q:i,j" for quads
    function getFaceCenter(faceKey) {
      return dualEmbedding.get(`q:${faceKey}`) || null;
    }

    // Get DD thickness
    const ddInput = document.getElementById('dd-edge-thickness');
    const ddThickness = ddInput ? parseFloat(ddInput.value) || 2 : 2;

    // Draw each XOR domino as a line between its two face barycenters
    ctx.strokeStyle = '#cc0000';  // Single color for all
    ctx.lineWidth = Math.max(ddThickness, scale / 300 * ddThickness);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const d of dominosToDraw) {
      const faces = dominoToFaces(d);
      if (faces.length !== 2) continue;

      const bary1 = getFaceCenter(faces[0]);
      const bary2 = getFaceCenter(faces[1]);
      if (!bary1 || !bary2) continue;

      const p1 = toScreen(bary1);
      const p2 = toScreen(bary2);

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    // Draw double edges (edges in both configs) in purple
    const doubleDominoes = window._tembDoubleDominoes || [];
    if (doubleDominoes.length > 0) {
      ctx.strokeStyle = '#8B008B';  // Purple for double edges
      for (const d of doubleDominoes) {
        const faces = dominoToFaces(d);
        if (faces.length !== 2) continue;

        const bary1 = getFaceCenter(faces[0]);
        const bary2 = getFaceCenter(faces[1]);
        if (!bary1 || !bary2) continue;

        const p1 = toScreen(bary1);
        const p2 = toScreen(bary2);

        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
    }
    // Note: dual graph is now drawn in main renderMain2DFromTembLevels function
  }

  // Sample canvas event handlers
  if (sampleCanvas) {
    getSample2DRenderer();
    document.getElementById('sample-btn').addEventListener('click', generateRandomSample);
    document.getElementById('sample-env-btn')?.addEventListener('click', () => {
      generateRandomSample({ resampleEnvironment: true, source: 'resample-environment' });
    });
    document.getElementById('sample-annealed-btn')?.addEventListener('click', () => {
      setSampleDoubleDimerControl(true);
      generateRandomSample({
        resampleEnvironment: true,
        annealedDoubleDimer: true,
        forceDoubleDimer: true,
        source: 'annealed-double-dimer'
      });
    });

    // Enter key on sample inputs triggers sample
    document.getElementById('sample-N-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); generateRandomSample(); }
    });
    document.getElementById('sample-border-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); generateRandomSample(); }
    });

    document.getElementById('sample-zoom-in-btn').addEventListener('click', () => {
      if (sampleIs3DView && sampleRenderer3D) {
        sampleRenderer3D.zoomIn();
      } else {
        getSample2DRenderer()?.zoomBy(1.3);
      }
    });

    document.getElementById('sample-zoom-out-btn').addEventListener('click', () => {
      if (sampleIs3DView && sampleRenderer3D) {
        sampleRenderer3D.zoomOut();
      } else {
        getSample2DRenderer()?.zoomBy(1 / 1.3);
      }
    });

    document.getElementById('sample-zoom-reset-btn').addEventListener('click', () => {
      if (sampleIs3DView && sampleRenderer3D) {
        sampleRenderer3D.resetView();
      } else {
        resetSampleView();
        renderSample();
      }
    });

    // Border width input - re-render on change
    document.getElementById('sample-border-input').addEventListener('input', () => {
      sample2DRenderer?.invalidateCache();
      renderSample();
    });

    // Double dimer controls
    const doubleDimerChk = document.getElementById('sample-double-dimer-chk');
    const doubleDimerOptions = document.getElementById('double-dimer-options');
    const minLoopLengthInput = document.getElementById('sample-min-loop-length');

    if (doubleDimerChk) {
      doubleDimerChk.addEventListener('change', function() {
        doubleDimerMode = this.checked;
        if (doubleDimerOptions) {
          doubleDimerOptions.style.display = this.checked ? 'inline' : 'none';
        }
        // Hide height function button/pane immediately when double dimer mode is turned off
        if (!this.checked) {
          updateHeightFunctionButtonVisibility();
        }
        // Re-sample when toggling double dimer mode (need to get two configs)
        generateRandomSample();
      });
    }

    if (minLoopLengthInput) {
      minLoopLengthInput.addEventListener('input', function() {
        minLoopLength = readSampleMinLoopLength();
        invalidateSampleDoubleDimerLoopFilter();
        sample2DRenderer?.invalidateCache();
        renderSample();
      });
    }

    // Height function button event handlers
    const heightFunctionBtn = document.getElementById('height-function-btn');
    const heightFunctionCloseBtn = document.getElementById('height-function-close-btn');

    if (heightFunctionBtn) {
      heightFunctionBtn.addEventListener('click', showHeightFunctionPane);
    }

    if (heightFunctionCloseBtn) {
      heightFunctionCloseBtn.addEventListener('click', hideHeightFunctionPane);
    }

    // Clear status message when N input changes
    document.getElementById('sample-N-input').addEventListener('input', () => {
      document.getElementById('sample-time').textContent = '';
      clearSampleTimingDisplay();
    });

    // Responsive: re-render on window resize
    window.addEventListener('resize', () => {
      getSample2DRenderer()?.resize();
    });

    // Sample PNG quality slider value display
    document.getElementById('sample-png-quality').addEventListener('input', (e) => {
      document.getElementById('sample-png-quality-value').textContent = e.target.value;
    });

    // Export PNG (canvas capture like T-embedding)
    document.getElementById('sample-export-png-btn').addEventListener('click', () => {
      if (sampleDominoes.length === 0) return;
      sample2DRenderer?.renderNow();

      const N = parseInt(document.getElementById('sample-N-input').value) || 6;
      const quality = parseInt(document.getElementById('sample-png-quality').value) || 85;
      // Map quality 1-100 to scale factor 0.5-4.0
      const scale = 0.5 + (quality / 100) * 3.5;

      const rect = sampleCanvas.getBoundingClientRect();

      // Create export canvas at scaled resolution
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = rect.width * scale;
      exportCanvas.height = rect.height * scale;
      const exportCtx = exportCanvas.getContext('2d');

      // Draw white background
      exportCtx.fillStyle = '#ffffff';
      exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

      // Draw the source canvas scaled
      exportCtx.imageSmoothingEnabled = false;
      exportCtx.drawImage(sampleCanvas, 0, 0, exportCanvas.width, exportCanvas.height);

      // Download
      const link = document.createElement('a');
      link.download = `domino-sample-N${N}.png`;
      link.href = exportCanvas.toDataURL('image/png');
      link.click();
    });

    // Generate SVG for domino sample (handles both normal and double dimer modes)
    function generateDominoSVG() {
      if (sampleDominoes.length === 0) return null;

      // Find bounds from both domino sets
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      const allDominoes = doubleDimerMode ? [...sampleDominoes, ...sampleDominoes2] : sampleDominoes;
      for (const d of allDominoes) {
        minX = Math.min(minX, d.x);
        maxX = Math.max(maxX, d.x + d.w);
        minY = Math.min(minY, d.y);
        maxY = Math.max(maxY, d.y + d.h);
      }

      const regionW = maxX - minX;
      const regionH = maxY - minY;
      const padding = 10;
      const scale = 10;  // pixels per unit

      const svgW = regionW * scale + padding * 2;
      const svgH = regionH * scale + padding * 2;

      const borderWidthVal = parseFloat(document.getElementById('sample-border-input').value);
      const borderWidth = isNaN(borderWidthVal) ? 1 : borderWidthVal;

      let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}">`;
      svg += `<rect width="${svgW}" height="${svgH}" fill="white"/>`;

      // Double dimer mode: draw edge lines
      if (doubleDimerMode && sampleDominoes2.length > 0) {
        const drawableEdges = getSampleDoubleDimerDrawableEdges();
        const lineWidth = 2 * Math.max(0.5, borderWidth);
        for (const edge of drawableEdges) {
          const { x1, y1, x2, y2 } = edge;
          const sx1 = (x1 - minX) * scale + padding;
          const sy1 = (maxY - y1) * scale + padding;
          const sx2 = (x2 - minX) * scale + padding;
          const sy2 = (maxY - y2) * scale + padding;
          svg += `<line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="${edge.color}" stroke-opacity="${edge.opacity}" stroke-width="${lineWidth}" stroke-linecap="round"/>`;
          svg += `<circle cx="${sx1}" cy="${sy1}" r="${lineWidth/2}" fill="${edge.color}" fill-opacity="${edge.opacity}"/>`;
          svg += `<circle cx="${sx2}" cy="${sy2}" r="${lineWidth/2}" fill="${edge.color}" fill-opacity="${edge.opacity}"/>`;
        }
      } else {
        // Normal domino rendering
        const palettes = window.ColorSchemes || [{ name: 'Domino Default', colors: ['#FFCD00', '#228B22', '#0057B7', '#DC143C'] }];
        const colors = palettes[samplePaletteIndex] ? palettes[samplePaletteIndex].colors : palettes[0].colors;
        const colorMap = { 'yellow': colors[0], 'green': colors[1], 'blue': colors[2], 'red': colors[3] };
        const useGrayscale = document.getElementById('sample-grayscale-checkbox')?.checked || false;

        for (const d of sampleDominoes) {
          const sx = (d.x - minX) * scale + padding;
          const sy = (maxY - d.y - d.h) * scale + padding;
          const sw = d.w * scale;
          const sh = d.h * scale;
          const fill = useGrayscale ? getGrayscaleColor(d.color, d) : (colorMap[d.color] || '#888');

          if (borderWidth > 0) {
            svg += `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="${fill}" stroke="#000" stroke-width="${borderWidth}"/>`;
          } else {
            svg += `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" fill="${fill}"/>`;
          }
        }
      }

      svg += '</svg>';
      return svg;
    }

    // Export PDF (via SVG - vector quality, like T-embedding)
    document.getElementById('sample-export-pdf-btn').addEventListener('click', async () => {
      if (sampleDominoes.length === 0) return;

      const N = parseInt(document.getElementById('sample-N-input').value) || 6;
      const svgString = generateDominoSVG();

      if (!svgString) return;

      try {
        // Load jspdf and svg2pdf.js dynamically if needed
        const loadScript = (src) => new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = src;
          s.onload = resolve;
          s.onerror = reject;
          document.head.appendChild(s);
        });

        if (!window.jspdf) {
          await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
        }
        if (!window.svg2pdfLoaded) {
          await loadScript('/js/svg2pdf.umd.min.js');
          window.svg2pdfLoaded = true;
        }

        // Parse SVG
        const parser = new DOMParser();
        const svgElement = parser.parseFromString(svgString, 'image/svg+xml').documentElement;
        const width = parseFloat(svgElement.getAttribute('width'));
        const height = parseFloat(svgElement.getAttribute('height'));

        // Create PDF
        const { jsPDF } = window.jspdf;
        const orientation = width > height ? 'landscape' : 'portrait';
        const pdf = new jsPDF({ orientation, unit: 'pt', format: [width, height] });

        // Render SVG to PDF
        await pdf.svg(svgElement, { x: 0, y: 0, width, height });
        pdf.save(`domino-sample-N${N}.pdf`);
      } catch (e) {
        console.error('PDF export error:', e);
        alert('PDF export failed: ' + e.message);
      }
    });

    sampleCanvas.style.cursor = 'grab';

    // 3D toggle button
    document.getElementById('sample-toggle-3d-btn').addEventListener('click', () => {
      setSampleViewMode(!sampleIs3DView);
    });

    // Perspective toggle
    document.getElementById('sample-perspective-btn').addEventListener('click', () => {
      if (sampleRenderer3D) {
        const isPerspective = sampleRenderer3D.togglePerspective();
        document.getElementById('sample-perspective-btn').textContent = isPerspective ? '📐' : '🎯';
      }
    });

    // Preset cycle
    document.getElementById('sample-preset-btn').addEventListener('click', () => {
      if (sampleRenderer3D) {
        const preset = sampleRenderer3D.cyclePreset();
        const btn = document.getElementById('sample-preset-btn');
        btn.textContent = preset.icon;
        btn.title = `Preset: ${preset.name}`;
        updateSample3DView();
      }
    });

    // Auto-rotate toggle
    document.getElementById('sample-rotate-btn').addEventListener('click', () => {
      if (sampleRenderer3D) {
        sampleRenderer3D.autoRotate = !sampleRenderer3D.autoRotate;
        const btn = document.getElementById('sample-rotate-btn');
        btn.style.background = sampleRenderer3D.autoRotate ? '#e0e0e0' : '';
      }
    });
  }

  const computeTimeSpan = document.getElementById('compute-time');

  // Helper for async progress updates
  function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async function computeAndDisplay() {
    if (!wasmReady) return;
    if (isComputing) return;  // Prevent re-entrancy

    isComputing = true;
    const n = parseN();

    try {
      // Update stepwise section visibility
      updateStepwiseSectionForN(n);

      // Clear any previous T-embedding cache
      clearTembLevels();
      clearParsedLevelCaches();

      // Clear stale stored face weights before capturing fresh ones
      clearStoredWeightsExport();

      // --- PHASE 1: FOLDING ---
      // Skip folding for uniform weights (all 1's) - all coefficients are 1
      const selectedPreset = document.getElementById('weight-preset-select')?.value || 'all-ones';
      const uniformPresetActive = (selectedPreset === 'all-ones' && !manualWeightsActive) || currentWeightMode === 0;
      if (uniformPresetActive) {
        computeTimeSpan.textContent = "Uniform weights (skip folding)...";
        await delay(10);
        // No folding needed - coefficients are all 1
        refreshAztecFromCpp();
      } else {
        // NOTE: Do NOT call refreshAztecFromCpp() inside loops - it's extremely expensive
        const foldingStart = performance.now();
        let lastUpdate = foldingStart;

        const updateFoldingTimer = () => {
          const elapsed = Math.floor((performance.now() - foldingStart) / 1000);
          const level = getAztecLevel();
          computeTimeSpan.textContent = `Folding... level ${level}, ${elapsed}s`;
        };

        updateFoldingTimer();
        await delay(10);  // Yield to render text

        while (canAztecStepDown()) {
          aztecGraphStepDown();
          if (performance.now() - lastUpdate > 1000) {
            updateFoldingTimer();
            lastUpdate = performance.now();
            await delay(0);
          }
        }

        while (canAztecStepUp()) {
          aztecGraphStepUp();
          if (performance.now() - lastUpdate > 1000) {
            updateFoldingTimer();
            lastUpdate = performance.now();
            await delay(0);
          }
        }

        // Update UI once after folding/unfolding is done
        refreshAztecFromCpp();
      }

      // --- PHASE 2: COMPUTING T AND O MAPS ---
      const tembStart = performance.now();
      let tembLastUpdate = tembStart;

      const updateTembTimer = (k, maxK) => {
        const elapsed = Math.floor((performance.now() - tembStart) / 1000);
        computeTimeSpan.textContent = `Computing T... k=${k}/${maxK}, ${elapsed}s`;
      };

      const finalK = Math.max(0, n - 2);
      updateTembTimer(0, finalK);
      await delay(10);  // Yield to render text

      if (n <= FULL_TEMB_PRECOMPUTE_MAX_N) {
        for (let k = 0; k <= finalK; k++) {
          let ptr = getTembeddingLevelJSON(k);
          freeString(ptr);
          if (performance.now() - tembLastUpdate > 1000) {
            updateTembTimer(k, finalK);
            tembLastUpdate = performance.now();
            await delay(0);
          }
        }
      } else {
        computeTimeSpan.textContent = `Computing final T level k=${finalK}...`;
        await delay(10);
        getParsedTembLevel(finalK);
      }

      // maxK = n - 2 (for input n, we have T_0 through T_{n-2})
      maxK = finalK;

      // Start at k=0 or keep current if valid
      currentK = Math.min(currentK, maxK);
      if (currentK < 0) currentK = 0;
      updateStepDisplay();
      if (n <= STEP_BY_STEP_MAX_N) {
        renderStepwiseTemb();
      }

      // Also render the main visualization (2D or 3D)
      if (mainViewIs3D) {
        renderMain3D();
      } else {
        renderMain2DTemb();
      }

      // Also render T-graph if section is open
      if (document.getElementById('tgraph-section').open) {
        renderTgraph();
      }

      // Display compute time
      const timeMs = getComputeTimeMs();
      const timeSec = (timeMs / 1000).toFixed(2);
      computeTimeSpan.textContent = `${timeSec}s`;
    } finally {
      isComputing = false;
    }
  }


  function updateStepDisplay() {
    document.getElementById('step-value').textContent = currentK;
    document.getElementById('step-prev-btn').disabled = (currentK <= 0);
    document.getElementById('step-next-btn').disabled = (currentK >= maxK);

    const n = currentSimulationN || parseN();
    if (n > STEP_BY_STEP_MAX_N) {
      document.getElementById('mathematica-output').textContent = 'Available for n ≤ 15.';
      document.getElementById('verify-levels').innerHTML = '<em style="font-size: 11px;">Available for n ≤ 15.</em>';
      return;
    }

    updateMathematicaOutput();
    updateVerifyOutput();
  }

  // Generate Mathematica array output for ALL T levels (T_0 through T_maxK)
  function updateMathematicaOutput() {
    const mathDiv = document.getElementById('mathematica-output');
    if ((currentSimulationN || parseN()) > STEP_BY_STEP_MAX_N) {
      mathDiv.textContent = 'Available for n ≤ 15.';
      return;
    }
    if (!wasmReady || !getTembeddingLevelJSON) {
      mathDiv.innerHTML = '<em>Loading...</em>';
      return;
    }

    // Format complex number for Mathematica
    function formatComplex(re, im) {
      if (Math.abs(im) < 1e-10) {
        return re.toFixed(12);
      } else if (Math.abs(re) < 1e-14) {
        return `${im.toFixed(12)}*I`;
      } else {
        const sign = im >= 0 ? '+' : '';
        return `${re.toFixed(12)}${sign}${im.toFixed(12)}*I`;
      }
    }

    // Get max K from stored face weights
    let maxK = currentK;
    let ptr = getStoredFaceWeightsJSON();
    let jsonStr = Module.UTF8ToString(ptr);
    freeString(ptr);
    try {
      const data = JSON.parse(jsonStr);
      const levels = data.capturedLevels || [];
      for (const sw of levels) {
        if (sw.k > maxK) maxK = sw.k;
      }
    } catch (e) {}

    // Generate Mathematica definitions for ALL levels
    const lines = [];
    for (let k = 0; k <= maxK; k++) {
      ptr = getTembeddingLevelJSON(k);
      jsonStr = Module.UTF8ToString(ptr);
      freeString(ptr);
      const tembLevel = JSON.parse(jsonStr);

      if (tembLevel && tembLevel.vertices && tembLevel.vertices.length > 0) {
        for (const v of tembLevel.vertices) {
          lines.push(`T[${k}][${v.i},${v.j}]:=${formatComplex(v.re, v.im)}`);
        }
      }
    }

    if (lines.length === 0) {
      mathDiv.innerHTML = `<em>No T-embedding computed yet</em>`;
      return;
    }

    // Sort by k, then i, then j for consistent ordering
    lines.sort((a, b) => {
      const matchA = a.match(/T\[(\d+)\]\[(-?\d+),(-?\d+)\]/);
      const matchB = b.match(/T\[(\d+)\]\[(-?\d+),(-?\d+)\]/);
      const kA = parseInt(matchA[1]), iA = parseInt(matchA[2]), jA = parseInt(matchA[3]);
      const kB = parseInt(matchB[1]), iB = parseInt(matchB[2]), jB = parseInt(matchB[3]);
      if (kA !== kB) return kA - kB;
      if (iA !== iB) return iA - iB;
      return jA - jB;
    });

    mathDiv.textContent = lines.join('\n');
  }

  // Compute and display XX cross-ratios vs gamma values
  // XX[n1,n2,n3,n4][z] = (z-n1)(z-n3) / ((n2-z)(n4-z))
  // n1,n2,n3,n4 go counterclockwise: R, U, L, D
  function updateVerifyOutput() {
    const container = document.getElementById('verify-levels');
    if ((currentSimulationN || parseN()) > STEP_BY_STEP_MAX_N) {
      container.innerHTML = '<em style="font-size: 11px;">Available for n ≤ 15.</em>';
      return;
    }
    if (!wasmReady || !getTembeddingLevelJSON || !getStoredFaceWeightsJSON) {
      container.innerHTML = '<em style="font-size: 11px;">Loading...</em>';
      return;
    }

    // Complex number helpers
    function cplx(re, im) { return { re, im }; }
    function csub(a, b) { return { re: a.re - b.re, im: a.im - b.im }; }
    function cmul(a, b) { return { re: a.re*b.re - a.im*b.im, im: a.re*b.im + a.im*b.re }; }
    function cdiv(a, b) {
      const d = b.re*b.re + b.im*b.im;
      return { re: (a.re*b.re + a.im*b.im)/d, im: (a.im*b.re - a.re*b.im)/d };
    }
    function cabs(a) { return Math.sqrt(a.re*a.re + a.im*a.im); }

    // Get stored face weights and parse gamma values
    let ptr = getStoredFaceWeightsJSON();
    let jsonStr = Module.UTF8ToString(ptr);
    freeString(ptr);
    let maxK = 0;
    const gammaByLevel = {};
    try {
      const data = JSON.parse(jsonStr);
      for (const lv of (data.capturedLevels || [])) {
        if (lv.k > maxK) maxK = lv.k;
        gammaByLevel[lv.k] = {};
        if (lv.gamma) {
          for (const g of lv.gamma) {
            gammaByLevel[lv.k][`${g.i},${g.j}`] = g.weight;
          }
        }
      }
    } catch (e) {}

    // Collect T-embedding vertices with actual coordinates by level
    const tembByLevel = {};
    for (let k = 0; k <= maxK; k++) {
      ptr = getTembeddingLevelJSON(k);
      jsonStr = Module.UTF8ToString(ptr);
      freeString(ptr);
      try {
        const tembLevel = JSON.parse(jsonStr);
        if (tembLevel && tembLevel.vertices) {
          tembByLevel[k] = {};
          for (const v of tembLevel.vertices) {
            tembByLevel[k][`${v.i},${v.j}`] = cplx(v.re, v.im);
          }
        }
      } catch (e) {}
    }

    // Build verification results per level
    // Note: skip k = maxK (which is n-1) because gamma values are incomplete at the boundary level
    // For n=6, maxK=5, so we check k=1..4 (n-2)
    const maxCheckK = Math.max(0, Math.min(maxK - 1, 5));
    const levelData = [];

    for (let k = 1; k <= maxCheckK; k++) {
      const vertices = tembByLevel[k];
      const gammas = gammaByLevel[k] || {};
      if (!vertices) continue;

      const results = [];

      for (const key of Object.keys(vertices)) {
        const [iStr, jStr] = key.split(',');
        const i = parseInt(iStr), j = parseInt(jStr);

        // Only check interior vertices
        if (Math.abs(i) + Math.abs(j) >= k) continue;

        // Check all 4 neighbors exist
        const nRkey = `${i+1},${j}`, nUkey = `${i},${j+1}`;
        const nLkey = `${i-1},${j}`, nDkey = `${i},${j-1}`;
        if (!vertices[nRkey] || !vertices[nUkey] || !vertices[nLkey] || !vertices[nDkey]) continue;

        const z = vertices[key];
        const nR = vertices[nRkey], nU = vertices[nUkey];
        const nL = vertices[nLkey], nD = vertices[nDkey];

        // XX[R,U,L,D][z] = (z-R)(z-L) / ((U-z)(D-z))
        const num = cmul(csub(z, nR), csub(z, nL));
        const den = cmul(csub(nU, z), csub(nD, z));
        const XX = cdiv(num, den);

        const gamma = (gammas[key] !== undefined && gammas[key] !== null) ? gammas[key] : 1;
        const gammaNum = typeof gamma === 'number' ? gamma : 1;

        // Parity determines which formula applies:
        // - Odd parity (i+j+k odd): vertex computed via recurrence → XX * γ + 1 = 0
        // - Even parity (i+j+k even): vertex passed through → XX + γ = 0
        const parity = (i + j + k) % 2;
        const isOdd = parity === 1;

        // Compute the check value (should be ≈ 0)
        const check = isOdd ? (XX.re * gammaNum + 1) : (XX.re + gammaNum);

        results.push({
          i, j,
          pos: `(${i},${j})`,
          parity: isOdd ? 'odd' : 'even',
          XX_re: XX.re.toFixed(6),
          gamma: gammaNum.toFixed(6),
          formula: isOdd ? 'XX*γ+1' : 'XX+γ',
          check: check.toFixed(8)
        });
      }

      if (results.length > 0) {
        levelData.push({ k, results });
      }
    }

    if (levelData.length === 0) {
      container.innerHTML = '<em style="font-size: 11px;">No interior vertices</em>';
      return;
    }

    // Count total checks and passes
    let totalChecks = 0, passedChecks = 0;
    for (const { results } of levelData) {
      for (const r of results) {
        totalChecks++;
        if (Math.abs(parseFloat(r.check)) < 1e-6) passedChecks++;
      }
    }
    const allPassed = passedChecks === totalChecks;

    // Debug: check gamma counts per level (for levels being verified)
    let gammaCounts = [];
    for (let k = 1; k <= maxCheckK; k++) {
      const gammas = gammaByLevel[k] || {};
      const count = Object.keys(gammas).length;
      // For gamma with |i|+|j|<=k-1, expected = 2(k-1)^2+2(k-1)+1
      const expectedCalc = 2*(k-1)*(k-1) + 2*(k-1) + 1;
      gammaCounts.push(`k=${k}: ${count}/${expectedCalc}`);
    }

    // Build Mathematica verification code
    let mathCode = `(* Cross-ratio verification for T-embedding *)\n`;
    mathCode += `XX[n1_, n2_, n3_, n4_][z_] := ((z - n1)(z - n3))/((n2 - z)(n4 - z))\n\n`;
    mathCode += `(* Parity rule: odd (i+j+k odd) -> XX*γ+1=0, even -> XX+γ=0 *)\n`;
    for (const { k, results } of levelData) {
      mathCode += `(* k=${k} *)\n`;
      for (const r of results) {
        const {i, j, parity} = r;
        const z = `T[${k}][${i},${j}]`;
        const nR = `T[${k}][${i+1},${j}]`, nU = `T[${k}][${i},${j+1}]`;
        const nL = `T[${k}][${i-1},${j}]`, nD = `T[${k}][${i},${j-1}]`;
        const gam = `gamma[${k}][${i},${j}]`;
        if (parity === 'odd') {
          mathCode += `XX[${nR}, ${nU}, ${nL}, ${nD}][${z}] * ${gam} + 1\n`;
        } else {
          mathCode += `XX[${nR}, ${nU}, ${nL}, ${nD}][${z}] + ${gam}\n`;
        }
      }
    }

    // Display success/failure message and Mathematica code
    container.innerHTML = '';

    // Status message
    const statusDiv = document.createElement('div');
    statusDiv.style.cssText = `padding: 8px; margin-bottom: 10px; border-radius: 4px; font-size: 12px; ${allPassed ? 'background: #e8f5e9; border: 1px solid #4caf50; color: #2e7d32;' : 'background: #ffebee; border: 1px solid #f44336; color: #c62828;'}`;
    statusDiv.innerHTML = allPassed
      ? `<strong>✓ JavaScript cross-ratio check successful</strong> (${passedChecks}/${totalChecks} vertices, k=1..${levelData[levelData.length-1].k})`
      : `<strong>✗ Cross-ratio check failed</strong> (${passedChecks}/${totalChecks} passed)`;
    container.appendChild(statusDiv);

    // Parity rule explanation
    const ruleDiv = document.createElement('div');
    ruleDiv.style.cssText = 'font-size:10px; color:#666; margin-bottom:8px;';
    ruleDiv.innerHTML = `<strong>Parity rule:</strong> odd (i+j+k odd) → XX·γ+1=0 | even → XX+γ=0`;
    container.appendChild(ruleDiv);

    // Show gamma counts per level (debug info)
    if (gammaCounts.length > 0) {
      const countDiv = document.createElement('div');
      countDiv.style.cssText = 'font-size:10px; color:#333; margin-bottom:4px; background:#e3f2fd; padding:4px; border:1px solid #64b5f6;';
      countDiv.innerHTML = `<strong>γ counts:</strong> ${gammaCounts.join(' | ')}`;
      container.appendChild(countDiv);
    }

    // Mathematica code block with copy button
    const mathWrapper = document.createElement('div');
    mathWrapper.style.cssText = 'position: relative;';
    const copyBtn = document.createElement('button');
    copyBtn.textContent = 'Copy';
    copyBtn.style.cssText = 'position: absolute; top: 2px; right: 2px; font-size: 10px; padding: 2px 6px;';
    const mathPre = document.createElement('pre');
    mathPre.style.cssText = 'padding: 8px; background: #f5f5f5; border: 1px solid #ccc; font-size: 10px; max-height: 200px; overflow: auto; white-space: pre-wrap;';
    mathPre.textContent = mathCode;
    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(mathCode).then(() => {
        copyBtn.textContent = 'Copied!';
        setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1500);
      });
    });
    mathWrapper.appendChild(copyBtn);
    mathWrapper.appendChild(mathPre);
    container.appendChild(mathWrapper);
  }

  // Display stored face weights near Aztec graph
  // Uses double edge ratios for alpha and beta, captured face weights for gamma
  function updateFaceWeightsOutput() {
    const faceDiv = document.getElementById('face-weights-output');
    if (!wasmReady || !getStoredFaceWeightsJSON) {
      faceDiv.innerHTML = '<em>Loading...</em>';
      return;
    }

    let ptr = getStoredFaceWeightsJSON();
    let jsonStr = Module.UTF8ToString(ptr);
    freeString(ptr);

    try {
      const data = JSON.parse(jsonStr);
      const levels = data.capturedLevels || [];
      const doubleEdgeRatios = data.doubleEdgeRatios || [];
      const betaEdgeRatios = data.betaEdgeRatios || [];

      if (levels.length === 0) {
        faceDiv.innerHTML = '<em>No face weights captured yet. Step through reduction.</em>';
        return;
      }

      // Build lookup maps for double edge ratios
      const alphaByK = {};
      for (const der of doubleEdgeRatios) {
        alphaByK[der.k] = {
          right: der.right?.ratio ?? 1,
          left: der.left?.ratio ?? 1,
          top: der.top?.ratio ?? 1,
          bottom: der.bottom?.ratio ?? 1
        };
      }

      const betaByK = {};
      for (const ber of betaEdgeRatios) {
        betaByK[ber.k] = {};
        for (const r of (ber.ratios || [])) {
          betaByK[ber.k][`${r.i},${r.j}`] = r.ratio;
        }
      }

      let lines = [];
      for (const sw of levels) {
        const k = sw.k;
        if (k === 0 && sw.root !== undefined) {
          lines.push(`root[${k}]:=${sw.root.toFixed(12)}`);
        } else {
          // Use double edge ratios for alpha values
          const alpha = alphaByK[k] || { right: 1, left: 1, top: 1, bottom: 1 };
          lines.push(`alphaR[${k}]:=${alpha.right.toFixed(12)}`);
          lines.push(`alphaL[${k}]:=${alpha.left.toFixed(12)}`);
          lines.push(`alphaT[${k}]:=${alpha.top.toFixed(12)}`);
          lines.push(`alphaB[${k}]:=${alpha.bottom.toFixed(12)}`);

          // Use beta edge ratios (from double edges) for beta values
          const betaMap = betaByK[k] || {};
          if (sw.beta && sw.beta.length > 0) {
            for (const b of sw.beta) {
              const key = `${b.i},${b.j}`;
              const betaVal = betaMap[key] ?? b.weight;
              lines.push(`beta[${k}][${b.i},${b.j}]:=${betaVal.toFixed(12)}`);
            }
          }

          // Gamma values come from captured face weights (unchanged)
          if (sw.gamma && sw.gamma.length > 0) {
            for (const g of sw.gamma) {
              lines.push(`gamma[${k}][${g.i},${g.j}]:=${g.weight.toFixed(12)}`);
            }
          }
        }
      }
      faceDiv.textContent = lines.join('\n');
    } catch (e) {
      faceDiv.innerHTML = '<em>Error parsing face weights: ' + e.message + '</em>';
    }
  }

  // ========== MAIN 2D T-EMBEDDING RENDERING ==========

  function renderMain2DTemb() {
    const canvas = document.getElementById('main-temb-2d-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    // Use currentSimulationN (the computed n), not the input value
    const n = currentSimulationN;

    // Handle DPI scaling
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, rect.width, rect.height);

    // Use existing T-embedding data from g_tembLevels
    renderMain2DFromTembLevels(ctx, rect, n);
  }

  function renderMain2DFromTembLevels(ctx, rect, n) {
    if (!wasmReady || !getTembeddingLevelJSON) {
      ctx.fillStyle = '#666';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Loading...', rect.width / 2, rect.height / 2);
      return;
    }

    // Get final T-embedding level (k = n-2)
    const finalK = Math.max(0, n - 2);

    let data;
    try {
      data = getParsedTembLevel(finalK);
    } catch (e) {
      ctx.fillStyle = '#888';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Error parsing T-embedding data', rect.width / 2, rect.height / 2);
      return;
    }

    if (!data.vertices || data.vertices.length === 0) {
      ctx.fillStyle = '#888';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No T-embedding data. Click "Compute T-embedding".', rect.width / 2, rect.height / 2);
      return;
    }

    // Compute bounds
    let minRe = Infinity, maxRe = -Infinity;
    let minIm = Infinity, maxIm = -Infinity;
    for (const v of data.vertices) {
      minRe = Math.min(minRe, v.re);
      maxRe = Math.max(maxRe, v.re);
      minIm = Math.min(minIm, v.im);
      maxIm = Math.max(maxIm, v.im);
    }

    const padding = 20;
    const rangeRe = maxRe - minRe || 1;
    const rangeIm = maxIm - minIm || 1;
    const baseScale = Math.min(
      (rect.width - 2 * padding) / rangeRe,
      (rect.height - 2 * padding) / rangeIm
    );
    const scale = baseScale * main2DZoom;

    const centerX = rect.width / 2 + main2DPanX;
    const centerY = rect.height / 2 + main2DPanY;
    const centerRe = (minRe + maxRe) / 2;
    const centerIm = (minIm + maxIm) / 2;

    // Build vertex map for edge lookup
    const vertexMap = new Map();
    for (const v of data.vertices) {
      vertexMap.set(`${v.i},${v.j}`, v);
    }

    // Get size controls
    const edgeThicknessControl = parseFloat(document.getElementById('main-2d-edge-thickness').value) || 1.5;
    const vertexSizeControl = parseFloat(document.getElementById('main-2d-vertex-size').value) || 1.5;
    const uniformEdgeWidth = Math.max(edgeThicknessControl, scale / 300 * edgeThicknessControl);

    // Get k from the final level
    const k = data.k;

    // Compute default w₀ position: centroid of NE diagonal chain vertices
    let defaultW0Re = 0, defaultW0Im = 0;
    let defaultCount = 0;
    for (let s = 0; s <= k; s++) {
      const v = vertexMap.get(`${k-s},${s}`);
      if (v) {
        defaultW0Re += v.re;
        defaultW0Im += v.im;
        defaultCount++;
      }
    }
    if (defaultCount > 0) {
      defaultW0Re /= defaultCount;
      defaultW0Im /= defaultCount;
    }

    // Store render params for w₀ dragging
    lastDragRenderParams = { scale, centerX, centerY, centerRe, centerIm, defaultW0Re, defaultW0Im };

    // Helper to draw edge between two vertices by (i,j)
    function drawEdge(i1, j1, i2, j2) {
      const v1 = vertexMap.get(`${i1},${j1}`);
      const v2 = vertexMap.get(`${i2},${j2}`);
      if (v1 && v2) {
        const x1 = centerX + (v1.re - centerRe) * scale;
        const y1 = centerY - (v1.im - centerIm) * scale;
        const x2 = centerX + (v2.re - centerRe) * scale;
        const y2 = centerY - (v2.im - centerIm) * scale;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }

    // ========== CHECKERBOARD FACE COLORING ==========
    const showCheckerboard = document.getElementById('show-checkerboard-chk')?.checked;
    if (showCheckerboard) {
      // Black/white checkerboard: only fill one bipartite class
      const fillColor = 'rgba(0, 0, 0, 0.3)';

      // Helper to get screen coords from vertex
      const toScreen = (v) => ({
        x: centerX + (v.re - centerRe) * scale,
        y: centerY - (v.im - centerIm) * scale
      });

      const tips = {
        right: vertexMap.get(`${k+1},0`),
        left: vertexMap.get(`${-(k+1)},0`),
        top: vertexMap.get(`0,${k+1}`),
        bottom: vertexMap.get(`0,${-(k+1)}`)
      };

      // Interior faces: quadrilaterals and triangles
      const allFaces = [];  // { corners: [...], parity: 0|1 }
      for (let fi = -k; fi <= k; fi++) {
        for (let fj = -k; fj <= k; fj++) {
          // Face (fi,fj) has corners at (fi,fj), (fi+1,fj), (fi+1,fj+1), (fi,fj+1)
          const corners = [];
          const isInterior = [
            Math.abs(fi) + Math.abs(fj) <= k,
            Math.abs(fi+1) + Math.abs(fj) <= k,
            Math.abs(fi+1) + Math.abs(fj+1) <= k,
            Math.abs(fi) + Math.abs(fj+1) <= k
          ];
          const verts = [
            vertexMap.get(`${fi},${fj}`),
            vertexMap.get(`${fi+1},${fj}`),
            vertexMap.get(`${fi+1},${fj+1}`),
            vertexMap.get(`${fi},${fj+1}`)
          ];
          for (let i = 0; i < 4; i++) {
            if (isInterior[i] && verts[i]) corners.push(verts[i]);
          }
          // Need at least 3 interior corners to form a face
          if (corners.length >= 3) {
            allFaces.push({
              corners: corners,
              parity: (fi + fj + n) % 2
            });
          }
        }
      }

      // 4 boundary faces: large polygons bounded by boundary edge + interior chain
      // NE face: from right tip (k+1,0) along boundary to top tip (0,k+1),
      //          then back through interior vertices (0,k) -> (1,k-1) -> ... -> (k,0)
      if (tips.right && tips.top) {
        const neCorners = [tips.right, tips.top];
        for (let s = 0; s <= k; s++) {
          const v = vertexMap.get(`${s},${k-s}`);
          if (v) neCorners.push(v);
        }
        allFaces.push({ corners: neCorners, parity: (k + n) % 2 });
      }

      // NW face: from top tip (0,k+1) to left tip (-(k+1),0),
      //          then back through interior (-k,0) -> (-k+1,1) -> ... -> (0,k)
      if (tips.top && tips.left) {
        const nwCorners = [tips.top, tips.left];
        for (let s = 0; s <= k; s++) {
          const v = vertexMap.get(`${-k+s},${s}`);
          if (v) nwCorners.push(v);
        }
        allFaces.push({ corners: nwCorners, parity: (k + 1 + n) % 2 });
      }

      // SW face: from left tip (-(k+1),0) to bottom tip (0,-(k+1)),
      //          then back through interior (0,-k) -> (-1,-k+1) -> ... -> (-k,0)
      if (tips.left && tips.bottom) {
        const swCorners = [tips.left, tips.bottom];
        for (let s = 0; s <= k; s++) {
          const v = vertexMap.get(`${-s},${-k+s}`);
          if (v) swCorners.push(v);
        }
        allFaces.push({ corners: swCorners, parity: (k + n) % 2 });
      }

      // SE face: from bottom tip (0,-(k+1)) to right tip (k+1,0),
      //          then back through interior (k,0) -> (k-1,-1) -> ... -> (0,-k)
      if (tips.bottom && tips.right) {
        const seCorners = [tips.bottom, tips.right];
        for (let s = 0; s <= k; s++) {
          const v = vertexMap.get(`${k-s},${-s}`);
          if (v) seCorners.push(v);
        }
        allFaces.push({ corners: seCorners, parity: (k + 1 + n) % 2 });
      }

      // Draw all faces with parity 1
      for (const face of allFaces) {
        if (face.parity === 1) {
          const sc = face.corners.map(toScreen);
          ctx.fillStyle = fillColor;
          ctx.beginPath();
          ctx.moveTo(sc[0].x, sc[0].y);
          for (let i = 1; i < sc.length; i++) {
            ctx.lineTo(sc[i].x, sc[i].y);
          }
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // Draw edges

    // 1. Interior edges (lattice connections for |i|+|j| <= k)
    ctx.strokeStyle = '#333';
    ctx.lineWidth = uniformEdgeWidth;
    for (const v of data.vertices) {
      const i = v.i, j = v.j;
      const absSum = Math.abs(i) + Math.abs(j);

      // Connect to right neighbor
      if (vertexMap.has(`${i+1},${j}`)) {
        const nAbsSum = Math.abs(i+1) + Math.abs(j);
        if (absSum <= k && nAbsSum <= k) {
          drawEdge(i, j, i+1, j);
        }
      }
      // Connect to top neighbor
      if (vertexMap.has(`${i},${j+1}`)) {
        const nAbsSum = Math.abs(i) + Math.abs(j+1);
        if (absSum <= k && nAbsSum <= k) {
          drawEdge(i, j, i, j+1);
        }
      }
    }

    // 2. Boundary rhombus (external corners) - same color as interior
    ctx.lineWidth = uniformEdgeWidth;
    drawEdge(k+1, 0, 0, k+1);
    drawEdge(0, k+1, -(k+1), 0);
    drawEdge(-(k+1), 0, 0, -(k+1));
    drawEdge(0, -(k+1), k+1, 0);

    // 3. External corners to alpha vertices - same color
    drawEdge(k+1, 0, k, 0);
    drawEdge(-(k+1), 0, -k, 0);
    drawEdge(0, k+1, 0, k);
    drawEdge(0, -(k+1), 0, -k);

    // 4. Diagonal boundary edges (along |i|+|j|=k) - same color

    // Right-top diagonal: (k,0) -> (k-1,1) -> ... -> (1,k-1) -> (0,k)
    for (let s = 0; s < k; s++) {
      drawEdge(k-s, s, k-s-1, s+1);
    }
    // Left-top diagonal: (0,k) -> (-1,k-1) -> ... -> (-(k-1),1) -> (-k,0)
    for (let s = 0; s < k; s++) {
      drawEdge(-s, k-s, -(s+1), k-s-1);
    }
    // Left-bottom diagonal: (-k,0) -> (-(k-1),-1) -> ... -> (-1,-(k-1)) -> (0,-k)
    for (let s = 0; s < k; s++) {
      drawEdge(-(k-s), -s, -(k-s-1), -(s+1));
    }
    // Right-bottom diagonal: (0,-k) -> (1,-(k-1)) -> ... -> (k-1,-1) -> (k,0)
    for (let s = 0; s < k; s++) {
      drawEdge(s, -(k-s), s+1, -(k-s-1));
    }

    // Draw vertices (T-embedding in black) and store positions for click detection
    ctx.fillStyle = '#333';
    const radius = Math.max(vertexSizeControl, scale / 800 * vertexSizeControl);
    main2DVertexScreenPositions = [];
    for (const v of data.vertices) {
      const x = centerX + (v.re - centerRe) * scale;
      const y = centerY - (v.im - centerIm) * scale;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
      ctx.fill();
      main2DVertexScreenPositions.push({ screenX: x, screenY: y, vertex: v });
    }

    // ========== ORIGAMI MAP (in blue) ==========
    const showOrigami = document.getElementById('show-origami-chk').checked;
    if (showOrigami && getOrigamiLevelJSON) {
      let origamiData;
      try {
        origamiData = getParsedOrigamiLevel(finalK);
      } catch (e) {
        origamiData = null;
      }

      if (origamiData && origamiData.vertices && origamiData.vertices.length > 0) {
        // Build origami vertex map
        const origamiVertexMap = new Map();
        for (const v of origamiData.vertices) {
          origamiVertexMap.set(`${v.i},${v.j}`, v);
        }

        // Helper to draw origami edge
        function drawOrigamiEdge(i1, j1, i2, j2) {
          const v1 = origamiVertexMap.get(`${i1},${j1}`);
          const v2 = origamiVertexMap.get(`${i2},${j2}`);
          if (v1 && v2) {
            const x1 = centerX + (v1.re - centerRe) * scale;
            const y1 = centerY - (v1.im - centerIm) * scale;
            const x2 = centerX + (v2.re - centerRe) * scale;
            const y2 = centerY - (v2.im - centerIm) * scale;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }
        }

        // Draw origami edges in blue
        ctx.strokeStyle = '#0066cc';
        ctx.lineWidth = uniformEdgeWidth * 0.8;

        // Interior edges
        for (const v of origamiData.vertices) {
          const i = v.i, j = v.j;
          const absSum = Math.abs(i) + Math.abs(j);
          if (origamiVertexMap.has(`${i+1},${j}`)) {
            const nAbsSum = Math.abs(i+1) + Math.abs(j);
            if (absSum <= k && nAbsSum <= k) {
              drawOrigamiEdge(i, j, i+1, j);
            }
          }
          if (origamiVertexMap.has(`${i},${j+1}`)) {
            const nAbsSum = Math.abs(i) + Math.abs(j+1);
            if (absSum <= k && nAbsSum <= k) {
              drawOrigamiEdge(i, j, i, j+1);
            }
          }
        }

        // Boundary rhombus
        drawOrigamiEdge(k+1, 0, 0, k+1);
        drawOrigamiEdge(0, k+1, -(k+1), 0);
        drawOrigamiEdge(-(k+1), 0, 0, -(k+1));
        drawOrigamiEdge(0, -(k+1), k+1, 0);

        // External corners to alpha
        drawOrigamiEdge(k+1, 0, k, 0);
        drawOrigamiEdge(-(k+1), 0, -k, 0);
        drawOrigamiEdge(0, k+1, 0, k);
        drawOrigamiEdge(0, -(k+1), 0, -k);

        // Diagonal boundary
        for (let s = 0; s < k; s++) {
          drawOrigamiEdge(k-s, s, k-s-1, s+1);
          drawOrigamiEdge(-s, k-s, -(s+1), k-s-1);
          drawOrigamiEdge(-(k-s), -s, -(k-s-1), -(s+1));
          drawOrigamiEdge(s, -(k-s), s+1, -(k-s-1));
        }

        // Draw origami vertices in blue
        ctx.fillStyle = '#0066cc';
        for (const v of origamiData.vertices) {
          const x = centerX + (v.re - centerRe) * scale;
          const y = centerY - (v.im - centerIm) * scale;
          ctx.beginPath();
          ctx.arc(x, y, radius * 0.8, 0, 2 * Math.PI);
          ctx.fill();
        }
      }
    }

    // ========== DUAL GRAPH ==========
    const showDualGraph = document.getElementById('show-dual-graph-chk').checked;
    const useNaiveEmbedding = document.getElementById('dual-naive-chk').checked;

    // Compute dual embedding - either naive (incenter) or proper (reflection-based)
    // Always compute (needed for dimer covering even if dual graph not shown)
    let dualEmbedding;
    if (useNaiveEmbedding) {
      // Simple incenter-based embedding
      dualEmbedding = computeIncenterEmbedding(vertexMap, k);
    } else {
      // Proper reflection-based embedding (Lemma 2.3)
      // Default position: centroid of NE diagonal chain vertices T(k,0), T(k-1,1), ..., T(0,k)
      let defaultRe = 0, defaultIm = 0;
      let count = 0;
      for (let s = 0; s <= k; s++) {
        const v = vertexMap.get(`${k-s},${s}`);
        if (v) {
          defaultRe += v.re;
          defaultIm += v.im;
          count++;
        }
      }
      if (count > 0) {
        defaultRe /= count;
        defaultIm /= count;
      }

      // Offset from default position
      const offsetRe = parseFloat(document.getElementById('dual-start-re').value) || 0;
      const offsetIm = parseFloat(document.getElementById('dual-start-im').value) || 0;

      dualEmbedding = computeDualEmbedding(vertexMap, k, defaultRe + offsetRe, defaultIm + offsetIm);
    }

    // Dual graph V/E controls
    const dualVertexSize = parseFloat(document.getElementById('dual-vertex-size').value) || 3;
    const dualEdgeThickness = parseFloat(document.getElementById('dual-edge-thickness').value) || 1.5;

    // Helper to convert complex coords to screen
    const toScreenDual = (c) => ({
      x: centerX + (c.re - centerRe) * scale,
      y: centerY - (c.im - centerIm) * scale
    });

    // Draw dual graph (if enabled)
    if (showDualGraph && dualEmbedding && dualEmbedding.size > 0) {
      ctx.strokeStyle = '#8B008B';  // Dark magenta (distinct from blue origami)
      ctx.lineWidth = Math.max(dualEdgeThickness, scale / 300 * dualEdgeThickness);
      ctx.lineCap = 'round';

      // Map from T-embedding edge to list of adjacent faces
      const edgeToFaces = new Map();
      const addFaceToEdge = (i1, j1, i2, j2, faceKey) => {
        const v1 = `${i1},${j1}`, v2 = `${i2},${j2}`;
        const edgeKey = v1 < v2 ? `${v1}|${v2}` : `${v2}|${v1}`;
        if (!edgeToFaces.has(edgeKey)) edgeToFaces.set(edgeKey, []);
        edgeToFaces.get(edgeKey).push(faceKey);
      };

      // Register faces with their T-embedding edges
      for (const [faceKey, c] of dualEmbedding) {
        if (faceKey.startsWith('q:')) {
          const m = faceKey.match(/q:(-?\d+),(-?\d+)/);
          if (m) {
            const i = parseInt(m[1]), j = parseInt(m[2]);
            addFaceToEdge(i, j, i+1, j, faceKey);
            addFaceToEdge(i+1, j, i+1, j+1, faceKey);
            addFaceToEdge(i+1, j+1, i, j+1, faceKey);
            addFaceToEdge(i, j+1, i, j, faceKey);
          }
        } else if (faceKey.startsWith('t:')) {
          const m = faceKey.match(/t:(-?\d+),(-?\d+)/);
          if (m) {
            const fi = parseInt(m[1]), fj = parseInt(m[2]);
            const c00 = vertexMap.has(`${fi},${fj}`);
            const c10 = vertexMap.has(`${fi+1},${fj}`);
            const c11 = vertexMap.has(`${fi+1},${fj+1}`);
            const c01 = vertexMap.has(`${fi},${fj+1}`);
            if (c00 && c10) addFaceToEdge(fi, fj, fi+1, fj, faceKey);
            if (c10 && c11) addFaceToEdge(fi+1, fj, fi+1, fj+1, faceKey);
            if (c11 && c01) addFaceToEdge(fi+1, fj+1, fi, fj+1, faceKey);
            if (c01 && c00) addFaceToEdge(fi, fj+1, fi, fj, faceKey);
            if (c10 && c01 && (c00 !== c11)) addFaceToEdge(fi+1, fj, fi, fj+1, faceKey);
            if (c00 && c11 && (c10 !== c01)) addFaceToEdge(fi, fj, fi+1, fj+1, faceKey);
          }
        } else if (faceKey === 'b:NE') {
          // Interior diagonal chain: (k,0) -> (k-1,1) -> ... -> (0,k)
          for (let s = 0; s < k; s++) addFaceToEdge(k-s, s, k-s-1, s+1, faceKey);
          // Spoke edges to tips (shared with adjacent boundary polygons)
          addFaceToEdge(k+1, 0, k, 0, faceKey);  // rightTip to (k,0) - shared with b:SE
          addFaceToEdge(0, k+1, 0, k, faceKey);  // topTip to (0,k) - shared with b:NW
        } else if (faceKey === 'b:NW') {
          // Interior diagonal chain: (0,k) -> (-1,k-1) -> ... -> (-k,0)
          for (let s = 0; s < k; s++) addFaceToEdge(-s, k-s, -s-1, k-s-1, faceKey);
          // Spoke edges to tips (shared with adjacent boundary polygons)
          addFaceToEdge(0, k+1, 0, k, faceKey);  // topTip to (0,k) - shared with b:NE
          addFaceToEdge(-(k+1), 0, -k, 0, faceKey);  // leftTip to (-k,0) - shared with b:SW
        } else if (faceKey === 'b:SW') {
          // Interior diagonal chain: (-k,0) -> (-k+1,-1) -> ... -> (0,-k)
          for (let s = 0; s < k; s++) addFaceToEdge(-k+s, -s, -k+s+1, -s-1, faceKey);
          // Spoke edges to tips (shared with adjacent boundary polygons)
          addFaceToEdge(-(k+1), 0, -k, 0, faceKey);  // leftTip to (-k,0) - shared with b:NW
          addFaceToEdge(0, -(k+1), 0, -k, faceKey);  // bottomTip to (0,-k) - shared with b:SE
        } else if (faceKey === 'b:SE') {
          // Interior diagonal chain: (0,-k) -> (1,-k+1) -> ... -> (k,0)
          for (let s = 0; s < k; s++) addFaceToEdge(s, -k+s, s+1, -k+s+1, faceKey);
          // Spoke edges to tips (shared with adjacent boundary polygons)
          addFaceToEdge(0, -(k+1), 0, -k, faceKey);  // bottomTip to (0,-k) - shared with b:SW
          addFaceToEdge(k+1, 0, k, 0, faceKey);  // rightTip to (k,0) - shared with b:NE
        }
      }

      // Draw dual edges
      const drawnEdges = new Set();
      for (const [edgeKey, faces] of edgeToFaces) {
        if (faces.length === 2) {
          const [f1, f2] = faces;
          const dualEdgeId = [f1, f2].sort().join('|');
          if (!drawnEdges.has(dualEdgeId)) {
            const c1 = dualEmbedding.get(f1);
            const c2 = dualEmbedding.get(f2);
            if (c1 && c2) {
              const p1 = toScreenDual(c1), p2 = toScreenDual(c2);
              ctx.beginPath();
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.stroke();
              drawnEdges.add(dualEdgeId);
            }
          }
        }
      }

      // Draw dual vertices (regular ones first)
      const dualVertexRadius = Math.max(dualVertexSize, scale / 300 * dualVertexSize);
      ctx.fillStyle = '#8B008B';
      for (const [faceKey, c] of dualEmbedding) {
        if (faceKey === 'b:NE') continue;  // Draw w₀ last
        const p = toScreenDual(c);
        ctx.beginPath();
        ctx.arc(p.x, p.y, dualVertexRadius, 0, 2 * Math.PI);
        ctx.fill();
      }

      // Draw w₀ (starting face b:NE) highlighted on top - only for proper embedding
      if (!useNaiveEmbedding) {
        const w0 = dualEmbedding.get('b:NE');
        if (w0) {
          const p = toScreenDual(w0);
          ctx.beginPath();
          ctx.arc(p.x, p.y, dualVertexRadius * 4, 0, 2 * Math.PI);
          ctx.fillStyle = '#E57200';  // UVA Orange
          ctx.fill();
          ctx.strokeStyle = '#000';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }

    // ========== CIRCLE PATTERNS (only for proper embedding) ==========
    const showCirclePatterns = document.getElementById('circle-pattern-chk').checked;
    if (showCirclePatterns && !useNaiveEmbedding && dualEmbedding && dualEmbedding.size > 0) {
      const circlePatterns = computeCirclePatterns(vertexMap, dualEmbedding, k);
      renderCirclePatterns(ctx, circlePatterns, scale, centerX, centerY, centerRe, centerIm);
    }

    // ========== DOUBLE DIMER FACES (on T-graph) ==========
    if (tembDoubleDimerActive && tembDoubleDimerConfig1.length > 0) {
      renderTembDoubleDimerFaces(ctx, dualEmbedding, scale, centerX, centerY, centerRe, centerIm);
    }

    // Draw selected vertex info overlay in upper left
    if (main2DSelectedVertex) {
      const v = main2DSelectedVertex;
      ctx.font = 'bold 24px monospace';
      ctx.fillStyle = '#000';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const imSign = v.im >= 0 ? '+' : '-';
      const imAbs = Math.abs(v.im).toFixed(4);
      ctx.fillText(`T(${v.i},${v.j}) = ${v.re.toFixed(4)} ${imSign} ${imAbs}i`, 15, 15);
    }
  }

  // ========== T-GRAPH RENDERING (T + Origami) ==========
  // T-graph: TG(i,j) = T(i,j) + O(i,j) as complex numbers

  let tgraphZoom = 1.0;
  let tgraphPanX = 0;
  let tgraphPanY = 0;

  // Vertices T + s·O for the interpolation slider s ∈ [-1,1], plus the interior faces.
  // Bounds are taken over s=-1 and s=1 together: T + s·O is affine in s, so this box
  // contains every intermediate position and the view stays fixed while s moves.
  // Faces of the class that degenerates into segments at s=1 are returned as shadeFaces.
  function buildTgraphGeometry(tembData, origamiData, n) {
    const k = tembData.k;
    const s = parseFloat(document.getElementById('tgraph-interp').value);
    const origamiMap = new Map();
    for (const v of origamiData.vertices) origamiMap.set(`${v.i},${v.j}`, v);

    const tgraphVertices = [];
    const fullMap = new Map();
    let minRe = Infinity, maxRe = -Infinity, minIm = Infinity, maxIm = -Infinity;
    for (const tv of tembData.vertices) {
      const ov = origamiMap.get(`${tv.i},${tv.j}`);
      if (!ov) continue;
      const fullRe = tv.re + ov.re, fullIm = tv.im + ov.im;
      fullMap.set(`${tv.i},${tv.j}`, { re: fullRe, im: fullIm });
      const minusRe = tv.re - ov.re, minusIm = tv.im - ov.im;
      tgraphVertices.push({ i: tv.i, j: tv.j, re: tv.re + s * ov.re, im: tv.im + s * ov.im });
      minRe = Math.min(minRe, minusRe, fullRe); maxRe = Math.max(maxRe, minusRe, fullRe);
      minIm = Math.min(minIm, minusIm, fullIm); maxIm = Math.max(maxIm, minusIm, fullIm);
    }
    const tgraphMap = new Map();
    for (const v of tgraphVertices) tgraphMap.set(`${v.i},${v.j}`, v);

    const faces = [];
    for (let fi = -k; fi <= k; fi++) {
      for (let fj = -k; fj <= k; fj++) {
        const keys = [[fi, fj], [fi+1, fj], [fi+1, fj+1], [fi, fj+1]]
          .filter(([a, b]) => Math.abs(a) + Math.abs(b) <= k && tgraphMap.has(`${a},${b}`))
          .map(([a, b]) => `${a},${b}`);
        if (keys.length >= 3) faces.push({ keys, parity: (fi + fj + n) % 2 });
      }
    }

    const areaAtFull = [0, 0];
    for (const f of faces) {
      let a = 0;
      for (let t = 0; t < f.keys.length; t++) {
        const p = fullMap.get(f.keys[t]), q = fullMap.get(f.keys[(t + 1) % f.keys.length]);
        a += p.re * q.im - q.re * p.im;
      }
      areaAtFull[f.parity] += Math.abs(a) / 2;
    }
    const collapsingParity = areaAtFull[0] <= areaAtFull[1] ? 0 : 1;
    const shadeFaces = faces.filter(f => f.parity === collapsingParity);

    return { k, s, tgraphVertices, tgraphMap, shadeFaces, minRe, maxRe, minIm, maxIm };
  }

  function fillTgraphFaces(ctx, geom, toScreen) {
    if (!document.getElementById('tgraph-shade-chk').checked) return;
    ctx.fillStyle = 'rgba(120, 160, 170, 0.6)';
    for (const f of geom.shadeFaces) {
      ctx.beginPath();
      f.keys.forEach((key, t) => {
        const p = toScreen(geom.tgraphMap.get(key));
        if (t === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.fill();
    }
  }

  function renderTgraph() {
    const canvas = document.getElementById('tgraph-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const n = currentSimulationN;

    // Handle DPI scaling
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();

    // Skip if canvas has no dimensions (hidden or not yet laid out)
    if (rect.width === 0 || rect.height === 0) return;

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#fafafa';
    ctx.fillRect(0, 0, rect.width, rect.height);

    if (!wasmReady || !getTembeddingLevelJSON || !getOrigamiLevelJSON) {
      ctx.fillStyle = '#666';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Loading...', rect.width / 2, rect.height / 2);
      return;
    }

    const finalK = Math.max(0, n - 2);

    // Get T-embedding and origami data
    let tembData;
    try {
      tembData = getParsedTembLevel(finalK);
    } catch (e) {
      ctx.fillStyle = '#888';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Error parsing T-embedding data', rect.width / 2, rect.height / 2);
      return;
    }

    let origamiData;
    try {
      origamiData = getParsedOrigamiLevel(finalK);
    } catch (e) {
      ctx.fillStyle = '#888';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Error parsing origami data', rect.width / 2, rect.height / 2);
      return;
    }

    if (!tembData.vertices || tembData.vertices.length === 0 ||
        !origamiData.vertices || origamiData.vertices.length === 0) {
      ctx.fillStyle = '#888';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No data. Click "Compute".', rect.width / 2, rect.height / 2);
      return;
    }

    const geom = buildTgraphGeometry(tembData, origamiData, n);
    const { k, tgraphVertices, tgraphMap, minRe, maxRe, minIm, maxIm } = geom;

    const padding = 20;
    const rangeRe = maxRe - minRe || 1;
    const rangeIm = maxIm - minIm || 1;
    const baseScale = Math.min(
      (rect.width - 2 * padding) / rangeRe,
      (rect.height - 2 * padding) / rangeIm
    );
    const scale = baseScale * tgraphZoom;

    const centerX = rect.width / 2 + tgraphPanX;
    const centerY = rect.height / 2 + tgraphPanY;
    const centerRe = (minRe + maxRe) / 2;
    const centerIm = (minIm + maxIm) / 2;

    fillTgraphFaces(ctx, geom, v => ({
      x: centerX + (v.re - centerRe) * scale,
      y: centerY - (v.im - centerIm) * scale
    }));

    // Get T-graph-specific size controls
    // Scale sizes based on n for better visibility: larger n = smaller features
    const edgeThicknessControl = parseFloat(document.getElementById('tgraph-edge-thickness').value) || 0.7;
    const vertexSizeControl = parseFloat(document.getElementById('tgraph-vertex-size').value) || 1;
    const nFactor = Math.max(0.3, Math.min(1.5, 8 / Math.max(1, n)));  // Scale down for large n
    const uniformEdgeWidth = edgeThicknessControl * nFactor;

    // Helper to draw T-graph edge
    function drawTgraphEdge(i1, j1, i2, j2) {
      const v1 = tgraphMap.get(`${i1},${j1}`);
      const v2 = tgraphMap.get(`${i2},${j2}`);
      if (v1 && v2) {
        const x1 = centerX + (v1.re - centerRe) * scale;
        const y1 = centerY - (v1.im - centerIm) * scale;
        const x2 = centerX + (v2.re - centerRe) * scale;
        const y2 = centerY - (v2.im - centerIm) * scale;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }

    // Draw T-graph edges in teal
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = uniformEdgeWidth;

    // Interior edges (same structure as T-embedding)
    for (let i = -k; i <= k; i++) {
      for (let j = -k; j <= k; j++) {
        if (Math.abs(i) + Math.abs(j) > k) continue;
        // Right neighbor
        if (Math.abs(i+1) + Math.abs(j) <= k) {
          drawTgraphEdge(i, j, i+1, j);
        }
        // Up neighbor
        if (Math.abs(i) + Math.abs(j+1) <= k) {
          drawTgraphEdge(i, j, i, j+1);
        }
      }
    }

    // Boundary edges (rhombus)
    drawTgraphEdge(k+1, 0, 0, k+1);
    drawTgraphEdge(0, k+1, -(k+1), 0);
    drawTgraphEdge(-(k+1), 0, 0, -(k+1));
    drawTgraphEdge(0, -(k+1), k+1, 0);

    // External corners to alpha
    drawTgraphEdge(k+1, 0, k, 0);
    drawTgraphEdge(-(k+1), 0, -k, 0);
    drawTgraphEdge(0, k+1, 0, k);
    drawTgraphEdge(0, -(k+1), 0, -k);

    // Diagonal boundary edges
    for (let s = 0; s < k; s++) {
      drawTgraphEdge(k-s, s, k-s-1, s+1);       // NE
      drawTgraphEdge(-s, k-s, -(s+1), k-s-1);   // NW
      drawTgraphEdge(-(k-s), -s, -(k-s-1), -(s+1)); // SW
      drawTgraphEdge(s, -(k-s), s+1, -(k-s-1)); // SE
    }

    // Draw T-graph vertices
    ctx.fillStyle = '#000000';
    const radius = vertexSizeControl * nFactor;
    for (const v of tgraphVertices) {
      const x = centerX + (v.re - centerRe) * scale;
      const y = centerY - (v.im - centerIm) * scale;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
      ctx.fill();
    }

    // Draw label
    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`T-graph (k=${k})`, 10, 10);
  }

  // Set up T-graph canvas pan/zoom
  function setupTgraphCanvasInteraction() {
    const canvas = document.getElementById('tgraph-canvas');
    if (!canvas) return;

    let isDragging = false;
    let lastX, lastY;

    canvas.addEventListener('mousedown', (e) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.style.cursor = 'grabbing';
    });

    canvas.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      tgraphPanX += dx;
      tgraphPanY += dy;
      lastX = e.clientX;
      lastY = e.clientY;
      renderTgraph();
    });

    canvas.addEventListener('mouseup', () => {
      isDragging = false;
      canvas.style.cursor = 'grab';
    });

    canvas.addEventListener('mouseleave', () => {
      isDragging = false;
      canvas.style.cursor = 'grab';
    });

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      // 3x slower zoom (0.97/1.03 instead of 0.9/1.1)
      const factor = e.deltaY > 0 ? 0.97 : 1.03;
      const newZoom = Math.max(0.02, Math.min(500, tgraphZoom * factor));

      // Zoom around mouse pointer
      const rect = canvas.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      // Adjust pan so the point under mouse stays fixed
      const zoomRatio = newZoom / tgraphZoom;
      tgraphPanX = mouseX - centerX - (mouseX - centerX - tgraphPanX) * zoomRatio;
      tgraphPanY = mouseY - centerY - (mouseY - centerY - tgraphPanY) * zoomRatio;

      tgraphZoom = newZoom;
      renderTgraph();
    }, { passive: false });

    // Touch handlers for iOS/mobile
    let tgraphTouchStartDist = 0;
    let tgraphTouchStartZoom = 1;
    let tgraphTouchLastX = 0;
    let tgraphTouchLastY = 0;
    let tgraphTouchIsPanning = false;

    canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        tgraphTouchIsPanning = true;
        tgraphTouchLastX = e.touches[0].clientX;
        tgraphTouchLastY = e.touches[0].clientY;
      } else if (e.touches.length === 2) {
        tgraphTouchIsPanning = false;
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        tgraphTouchStartDist = Math.sqrt(dx * dx + dy * dy);
        tgraphTouchStartZoom = tgraphZoom;
      }
    }, { passive: true });

    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      if (e.touches.length === 1 && tgraphTouchIsPanning) {
        const dx = e.touches[0].clientX - tgraphTouchLastX;
        const dy = e.touches[0].clientY - tgraphTouchLastY;
        tgraphPanX += dx;
        tgraphPanY += dy;
        tgraphTouchLastX = e.touches[0].clientX;
        tgraphTouchLastY = e.touches[0].clientY;
        renderTgraph();
      } else if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (tgraphTouchStartDist > 0) {
          tgraphZoom = Math.max(0.02, Math.min(500, tgraphTouchStartZoom * (dist / tgraphTouchStartDist)));
          renderTgraph();
        }
      }
    }, { passive: false });

    canvas.addEventListener('touchend', () => {
      tgraphTouchIsPanning = false;
      tgraphTouchStartDist = 0;
    }, { passive: true });

    canvas.style.cursor = 'grab';
  }

  // T-graph PNG export
  function exportTgraphPNG() {
    const canvas = document.getElementById('tgraph-canvas');
    if (!canvas) return;

    const quality = parseInt(document.getElementById('tgraph-png-quality').value) / 100;
    const n = currentSimulationN;

    // Create a temporary high-res canvas for export
    const exportCanvas = document.createElement('canvas');
    const scale = 2; // 2x resolution for crisp export
    const rect = canvas.getBoundingClientRect();
    exportCanvas.width = rect.width * scale;
    exportCanvas.height = rect.height * scale;

    const ctx = exportCanvas.getContext('2d');
    ctx.scale(scale, scale);

    // Render T-graph to export canvas
    renderTgraphToContext(ctx, rect.width, rect.height);

    // Download
    const link = document.createElement('a');
    link.download = `tgraph-n${n}.png`;
    link.href = exportCanvas.toDataURL('image/png', quality);
    link.click();
  }

  // T-graph PDF export (using jsPDF if available, else PNG fallback)
  function exportTgraphPDF() {
    const canvas = document.getElementById('tgraph-canvas');
    if (!canvas) return;

    const n = currentSimulationN;

    // Create high-res canvas for PDF
    const exportCanvas = document.createElement('canvas');
    const scale = 3;
    const rect = canvas.getBoundingClientRect();
    exportCanvas.width = rect.width * scale;
    exportCanvas.height = rect.height * scale;

    const ctx = exportCanvas.getContext('2d');
    ctx.scale(scale, scale);

    // White background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, rect.width, rect.height);

    // Render T-graph
    renderTgraphToContext(ctx, rect.width, rect.height);

    // Check if jsPDF is available
    if (typeof jspdf !== 'undefined' && jspdf.jsPDF) {
      const { jsPDF } = jspdf;
      const pdf = new jsPDF({
        orientation: rect.width > rect.height ? 'landscape' : 'portrait',
        unit: 'px',
        format: [rect.width, rect.height]
      });
      pdf.addImage(exportCanvas.toDataURL('image/png'), 'PNG', 0, 0, rect.width, rect.height);
      pdf.save(`tgraph-n${n}.pdf`);
    } else {
      // Fallback to PNG
      const link = document.createElement('a');
      link.download = `tgraph-n${n}.png`;
      link.href = exportCanvas.toDataURL('image/png');
      link.click();
    }
  }

  // Helper: render T-graph to a given context (for export)
  function renderTgraphToContext(ctx, width, height) {
    const n = currentSimulationN;
    const finalK = Math.max(0, n - 2);

    if (!wasmReady || !getTembeddingLevelJSON || !getOrigamiLevelJSON) return;

    let tembData;
    try { tembData = getParsedTembLevel(finalK); } catch (e) { return; }

    let origamiData;
    try { origamiData = getParsedOrigamiLevel(finalK); } catch (e) { return; }

    if (!tembData.vertices || !origamiData.vertices) return;

    const geom = buildTgraphGeometry(tembData, origamiData, n);
    const { k, tgraphVertices, tgraphMap, minRe, maxRe, minIm, maxIm } = geom;

    const padding = 20;
    const rangeRe = maxRe - minRe || 1;
    const rangeIm = maxIm - minIm || 1;
    const baseScale = Math.min((width - 2 * padding) / rangeRe, (height - 2 * padding) / rangeIm);
    const scale = baseScale * tgraphZoom;

    const centerX = width / 2 + tgraphPanX;
    const centerY = height / 2 + tgraphPanY;
    const centerRe = (minRe + maxRe) / 2;
    const centerIm = (minIm + maxIm) / 2;

    fillTgraphFaces(ctx, geom, v => ({
      x: centerX + (v.re - centerRe) * scale,
      y: centerY - (v.im - centerIm) * scale
    }));

    const edgeThicknessControl = parseFloat(document.getElementById('tgraph-edge-thickness').value) || 0.7;
    const vertexSizeControl = parseFloat(document.getElementById('tgraph-vertex-size').value) || 1;
    const nFactor = Math.max(0.3, Math.min(1.5, 8 / Math.max(1, n)));
    const uniformEdgeWidth = edgeThicknessControl * nFactor;

    function drawEdge(i1, j1, i2, j2) {
      const v1 = tgraphMap.get(`${i1},${j1}`), v2 = tgraphMap.get(`${i2},${j2}`);
      if (v1 && v2) {
        ctx.beginPath();
        ctx.moveTo(centerX + (v1.re - centerRe) * scale, centerY - (v1.im - centerIm) * scale);
        ctx.lineTo(centerX + (v2.re - centerRe) * scale, centerY - (v2.im - centerIm) * scale);
        ctx.stroke();
      }
    }

    // Draw edges
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = uniformEdgeWidth;

    for (let i = -k; i <= k; i++) {
      for (let j = -k; j <= k; j++) {
        if (Math.abs(i) + Math.abs(j) > k) continue;
        if (Math.abs(i+1) + Math.abs(j) <= k) drawEdge(i, j, i+1, j);
        if (Math.abs(i) + Math.abs(j+1) <= k) drawEdge(i, j, i, j+1);
      }
    }

    drawEdge(k+1, 0, 0, k+1); drawEdge(0, k+1, -(k+1), 0);
    drawEdge(-(k+1), 0, 0, -(k+1)); drawEdge(0, -(k+1), k+1, 0);
    drawEdge(k+1, 0, k, 0); drawEdge(-(k+1), 0, -k, 0);
    drawEdge(0, k+1, 0, k); drawEdge(0, -(k+1), 0, -k);

    for (let s = 0; s < k; s++) {
      drawEdge(k-s, s, k-s-1, s+1);
      drawEdge(-s, k-s, -(s+1), k-s-1);
      drawEdge(-(k-s), -s, -(k-s-1), -(s+1));
      drawEdge(s, -(k-s), s+1, -(k-s-1));
    }

    // Draw vertices
    ctx.fillStyle = '#000000';
    const radius = vertexSizeControl * nFactor;
    for (const v of tgraphVertices) {
      const x = centerX + (v.re - centerRe) * scale;
      const y = centerY - (v.im - centerIm) * scale;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  // ========== MAIN 3D T-SURFACE RENDERING ==========
  // Base (x,y) = T-embedding, height z = Re[O(i,j)] or Im[O(i,j)] from origami map

  function renderMain3D() {
    if (!main3DCanvas) return;
    const ctx = main3DCtx;
    // Use currentSimulationN (the computed n), not the input value
    const n = currentSimulationN;

    // Handle DPI scaling
    const dpr = window.devicePixelRatio || 1;
    const fullRect = main3DCanvas.getBoundingClientRect();
    main3DCanvas.width = fullRect.width * dpr;
    main3DCanvas.height = fullRect.height * dpr;
    ctx.scale(dpr, dpr);

    // Reset canvas context state to ensure no transparency
    ctx.globalAlpha = 1.0;
    ctx.globalCompositeOperation = 'source-over';

    // Get current preset
    const preset = VISUAL_PRESETS_3D[view3DPresetIndex];

    // Background from preset
    ctx.fillStyle = preset.background;
    ctx.fillRect(0, 0, fullRect.width, fullRect.height);

    // Check which surfaces to show
    const showRe = document.getElementById('show-re-surface-chk').checked;
    const showIm = document.getElementById('show-im-surface-chk').checked;

    if (!showRe && !showIm) {
      ctx.fillStyle = '#666';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Select Re O or Im O to display', fullRect.width / 2, fullRect.height / 2);
      return;
    }

    if (!wasmReady || !getTembeddingLevelJSON || !getOrigamiLevelJSON) {
      ctx.fillStyle = '#666';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Loading...', fullRect.width / 2, fullRect.height / 2);
      return;
    }

    // Get final level (k = n-2)
    const finalK = Math.max(0, n - 2);

    // Get T-embedding data for (x, y) coordinates
    let tembData;
    try {
      tembData = getParsedTembLevel(finalK);
    } catch (e) {
      ctx.fillStyle = '#666';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Error parsing T-embedding', fullRect.width / 2, fullRect.height / 2);
      return;
    }

    // Get origami data for z = Re[O(i,j)] or Im[O(i,j)]
    let origamiData;
    try {
      origamiData = getParsedOrigamiLevel(finalK);
    } catch (e) {
      ctx.fillStyle = '#666';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Error parsing origami data', fullRect.width / 2, fullRect.height / 2);
      return;
    }

    if (!tembData.vertices || tembData.vertices.length === 0 ||
        !origamiData.vertices || origamiData.vertices.length === 0) {
      ctx.fillStyle = '#666';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No data. Click "Compute".', fullRect.width / 2, fullRect.height / 2);
      return;
    }

    const k = tembData.k;

    // Build vertex maps
    const tembMap = new Map();
    for (const v of tembData.vertices) {
      tembMap.set(`${v.i},${v.j}`, v);
    }
    const origamiMap = new Map();
    for (const v of origamiData.vertices) {
      origamiMap.set(`${v.i},${v.j}`, v);
    }

    // Get vertex/edge size controls
    const vertexSizeControl = parseFloat(document.getElementById('main-2d-vertex-size').value) || 1.5;
    const edgeThicknessControl = parseFloat(document.getElementById('main-2d-edge-thickness').value) || 1.5;

    const rect = { x: 0, y: 0, width: fullRect.width, height: fullRect.height };

    // Define surface colors
    const reColor = { r: preset.baseColor.r, g: preset.baseColor.g, b: preset.baseColor.b };
    const imColor = { r: 100, g: 150, b: 255 };  // Im origami always blue tint

    // Build 3D points for each surface
    const surfaceData = [];

    if (showRe) {
      const points = [];
      for (const v of tembData.vertices) {
        const key = `${v.i},${v.j}`;
        const origV = origamiMap.get(key);
        if (origV) {
          points.push({ i: v.i, j: v.j, x: v.re, y: v.im, z: origV.re });
        }
      }
      surfaceData.push({ points, color: reColor, label: 'O.re', isRe: true });
    }

    if (showIm) {
      // Transform Im to match Re at the boundary corners
      // External corners: (k+1,0), (0,k+1), (-(k+1),0), (0,-(k+1))
      const corner1 = origamiMap.get(`${k+1},0`);   // Right
      const corner2 = origamiMap.get(`0,${k+1}`);   // Top
      const corner3 = origamiMap.get(`${-(k+1)},0`); // Left
      const corner4 = origamiMap.get(`0,${-(k+1)}`); // Bottom

      // Re values at corners
      const reCorner1 = corner1 ? corner1.re : 1;
      const reCorner2 = corner2 ? corner2.re : 1;
      const reCorner3 = corner3 ? corner3.re : 1;
      const reCorner4 = corner4 ? corner4.re : 1;

      // Im values at corners
      const imCorner1 = corner1 ? corner1.im : 0;
      const imCorner2 = corner2 ? corner2.im : 0;
      const imCorner3 = corner3 ? corner3.im : 0;
      const imCorner4 = corner4 ? corner4.im : 0;

      // Compute linear transformation: transformedIm = scale * im + offset
      // to match Re at corners using least squares fit
      const imVals = [imCorner1, imCorner2, imCorner3, imCorner4];
      const reVals = [reCorner1, reCorner2, reCorner3, reCorner4];

      const n = 4;
      const sumIm = imVals.reduce((a, b) => a + b, 0);
      const sumRe = reVals.reduce((a, b) => a + b, 0);
      const sumImIm = imVals.reduce((a, b) => a + b * b, 0);
      const sumImRe = imVals.reduce((sum, im, i) => sum + im * reVals[i], 0);

      const denom = n * sumImIm - sumIm * sumIm;
      let scale = 1, offset = 0;
      if (Math.abs(denom) > 1e-10) {
        scale = (n * sumImRe - sumIm * sumRe) / denom;
        offset = (sumRe - scale * sumIm) / n;
      }

      const points = [];
      for (const v of tembData.vertices) {
        const key = `${v.i},${v.j}`;
        const origV = origamiMap.get(key);
        if (origV) {
          points.push({ i: v.i, j: v.j, x: v.re, y: v.im, z: scale * origV.im + offset });
        }
      }
      surfaceData.push({ points, color: imColor, label: 'Im (scaled)', isRe: false });
    }

    if (surfaceData.length === 0 || surfaceData.every(s => s.points.length === 0)) {
      ctx.fillStyle = '#666';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No matching vertices', rect.width / 2, rect.height / 2);
      return;
    }

    // Compute unified bounds across all surfaces
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;
    for (const surf of surfaceData) {
      for (const p of surf.points) {
        minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
        minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
      }
    }

    const rangeX = maxX - minX || 1;
    const rangeY = maxY - minY || 1;
    const rangeZ = maxZ - minZ || 1;
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const centerZ = (minZ + maxZ) / 2;
    const maxRange = Math.max(rangeX, rangeY, rangeZ);

    // 3D to 2D projection with rotation
    const cosRX = Math.cos(view3DRotX), sinRX = Math.sin(view3DRotX);
    const cosRZ = Math.cos(view3DRotZ), sinRZ = Math.sin(view3DRotZ);

    const perspectiveFOV = 60;
    const perspectiveDist = 3.0;

    function project(x, y, z) {
      const nx = (x - centerX) / maxRange;
      const ny = (y - centerY) / maxRange;
      const nz = (z - centerZ) / maxRange;

      const rz_x = nx * cosRZ - ny * sinRZ;
      const rz_y = nx * sinRZ + ny * cosRZ;
      const rz_z = nz;

      const rx_x = rz_x;
      const rx_y = rz_y * cosRX - rz_z * sinRX;
      const rx_z = rz_y * sinRX + rz_z * cosRX;

      const baseScale = Math.min(rect.width, rect.height) * 0.7 * view3DZoom;

      let screenX, screenY;
      if (view3DPerspective) {
        const fovRad = perspectiveFOV * Math.PI / 180;
        const zOffset = perspectiveDist - rx_z;
        const perspectiveScale = (zOffset > 0.1) ? (1 / Math.tan(fovRad / 2)) / zOffset : 10;
        screenX = rect.width / 2 + rx_x * baseScale * perspectiveScale + view3DPanX;
        screenY = rect.height / 2 - rx_y * baseScale * perspectiveScale + view3DPanY;
      } else {
        screenX = rect.width / 2 + rx_x * baseScale + view3DPanX;
        screenY = rect.height / 2 - rx_y * baseScale + view3DPanY;
      }

      return { screenX, screenY, depth: rx_z };
    }

    // Build all drawables for all surfaces
    const allDrawables = [];

    // Lights from preset
    const lights = preset.lights.map(l => ({
      dir: { ...l.dir },
      intensity: l.intensity
    }));
    for (const light of lights) {
      const len = Math.sqrt(light.dir.x**2 + light.dir.y**2 + light.dir.z**2);
      light.dir.x /= len; light.dir.y /= len; light.dir.z /= len;
    }
    const ambientIntensity = preset.ambient;

    for (const surf of surfaceData) {
      const points3D = surf.points;
      const baseR = surf.color.r, baseG = surf.color.g, baseB = surf.color.b;
      const isTinted = !surf.isRe && showRe;  // Im surface when Re also shown

      // Project all vertices
      const pointMap = new Map();
      const projected = [];
      for (const p of points3D) {
        const proj = project(p.x, p.y, p.z);
        const entry = { ...p, ...proj };
        projected.push(entry);
        pointMap.set(`${p.i},${p.j}`, entry);
      }

      // Build edges
      const edges = [];
      for (const p of points3D) {
        const i = p.i, j = p.j;
        const absSum = Math.abs(i) + Math.abs(j);
        const rightKey = `${i+1},${j}`;
        if (pointMap.has(rightKey)) {
          const nAbsSum = Math.abs(i+1) + Math.abs(j);
          if (absSum <= k && nAbsSum <= k) {
            edges.push({ from: `${i},${j}`, to: rightKey });
          }
        }
        const topKey = `${i},${j+1}`;
        if (pointMap.has(topKey)) {
          const nAbsSum = Math.abs(i) + Math.abs(j+1);
          if (absSum <= k && nAbsSum <= k) {
            edges.push({ from: `${i},${j}`, to: topKey });
          }
        }
      }
      edges.push({ from: `${k+1},0`, to: `0,${k+1}` });
      edges.push({ from: `0,${k+1}`, to: `${-(k+1)},0` });
      edges.push({ from: `${-(k+1)},0`, to: `0,${-(k+1)}` });
      edges.push({ from: `0,${-(k+1)}`, to: `${k+1},0` });
      edges.push({ from: `${k+1},0`, to: `${k},0` });
      edges.push({ from: `${-(k+1)},0`, to: `${-k},0` });
      edges.push({ from: `0,${k+1}`, to: `0,${k}` });
      edges.push({ from: `0,${-(k+1)}`, to: `0,${-k}` });
      for (let s = 0; s < k; s++) {
        edges.push({ from: `${k-s},${s}`, to: `${k-s-1},${s+1}` });
        edges.push({ from: `${-s},${k-s}`, to: `${-(s+1)},${k-s-1}` });
        edges.push({ from: `${-(k-s)},${-s}`, to: `${-(k-s-1)},${-(s+1)}` });
        edges.push({ from: `${s},${-(k-s)}`, to: `${s+1},${-(k-s-1)}` });
      }

      // Build faces
      function tryAddFace(keys) {
        const corners = keys.map(key => pointMap.get(key));
        if (corners.every(c => c !== undefined)) {
          const avgDepth = corners.reduce((sum, p) => sum + p.depth, 0) / corners.length;
          const p0 = corners[0], p1 = corners[1], p2 = corners[2];
          const e1 = { x: p1.x - p0.x, y: p1.y - p0.y, z: p1.z - p0.z };
          const e2 = { x: p2.x - p0.x, y: p2.y - p0.y, z: p2.z - p0.z };
          const normal = {
            x: e1.y * e2.z - e1.z * e2.y,
            y: e1.z * e2.x - e1.x * e2.z,
            z: e1.x * e2.y - e1.y * e2.x
          };
          const normLen = Math.sqrt(normal.x*normal.x + normal.y*normal.y + normal.z*normal.z) || 1;
          normal.x /= normLen; normal.y /= normLen; normal.z /= normLen;

          let totalLight = ambientIntensity;
          for (const light of lights) {
            const dot = normal.x * light.dir.x + normal.y * light.dir.y + normal.z * light.dir.z;
            totalLight += Math.max(0, dot) * light.intensity;
          }
          totalLight = Math.min(1.0, totalLight);

          const r = Math.floor(baseR * totalLight);
          const g = Math.floor(baseG * totalLight);
          const b = Math.floor(baseB * totalLight);

          allDrawables.push({ type: 'face', corners, depth: avgDepth, color: `rgb(${r},${g},${b})` });
        }
      }

      // Interior quadrilateral faces
      for (let i = -k; i < k; i++) {
        for (let j = -k; j < k; j++) {
          tryAddFace([`${i},${j}`, `${i+1},${j}`, `${i+1},${j+1}`, `${i},${j+1}`]);
        }
      }
      // Boundary triangular faces
      for (let s = 0; s < k; s++) tryAddFace([`${k+1},0`, `${k-s},${s}`, `${k-s-1},${s+1}`]);
      tryAddFace([`${k+1},0`, `0,${k}`, `0,${k+1}`]);
      for (let s = 0; s < k; s++) tryAddFace([`0,${k+1}`, `${-s},${k-s}`, `${-(s+1)},${k-s-1}`]);
      tryAddFace([`0,${k+1}`, `${-k},0`, `${-(k+1)},0`]);
      for (let s = 0; s < k; s++) tryAddFace([`${-(k+1)},0`, `${-(k-s)},${-s}`, `${-(k-s-1)},${-(s+1)}`]);
      tryAddFace([`${-(k+1)},0`, `0,${-k}`, `0,${-(k+1)}`]);
      for (let s = 0; s < k; s++) tryAddFace([`0,${-(k+1)}`, `${s},${-(k-s)}`, `${s+1},${-(k-s-1)}`]);
      tryAddFace([`0,${-(k+1)}`, `${k},0`, `${k+1},0`]);
      // Beta-beta-inner triangles
      for (let s = 1; s < k; s++) tryAddFace([`${k-s-1},${s}`, `${k-s},${s}`, `${k-s-1},${s+1}`]);
      for (let s = 1; s < k; s++) tryAddFace([`${-s},${k-s-1}`, `${-s},${k-s}`, `${-(s+1)},${k-s-1}`]);
      for (let s = 1; s < k; s++) tryAddFace([`${-(k-s-1)},${-s}`, `${-(k-s)},${-s}`, `${-(k-s-1)},${-(s+1)}`]);
      for (let s = 1; s < k; s++) tryAddFace([`${s},${-(k-s-1)}`, `${s},${-(k-s)}`, `${s+1},${-(k-s-1)}`]);
      // Alpha-beta-inner triangles
      tryAddFace([`${k-1},0`, `${k},0`, `${k-1},1`]);
      tryAddFace([`0,${k-1}`, `0,${k}`, `-1,${k-1}`]);
      tryAddFace([`${-k+1},0`, `${-k},0`, `${-k+1},-1`]);
      tryAddFace([`0,${-k+1}`, `0,${-k}`, `1,${-k+1}`]);

      // Add edges
      const edgeColor = isTinted ? `rgb(${Math.floor(baseR * 0.3)},${Math.floor(baseG * 0.3)},${Math.floor(baseB * 0.3)})` : preset.edgeColor;
      for (const edge of edges) {
        const p1 = pointMap.get(edge.from);
        const p2 = pointMap.get(edge.to);
        if (!p1 || !p2) continue;
        const avgDepth = (p1.depth + p2.depth) / 2;
        allDrawables.push({ type: 'edge', p1, p2, depth: avgDepth, color: edgeColor });
      }

      // Add vertices
      const vertexColor = isTinted ? `rgb(${Math.floor(baseR * 0.5)},${Math.floor(baseG * 0.5)},${Math.floor(baseB * 0.5)})` : preset.vertexColor;
      for (const p of projected) {
        allDrawables.push({ type: 'vertex', p, depth: p.depth, color: vertexColor });
      }
    }

    // Add dimer/double dimer lines if active (only on Re surface)
    if (tembDoubleDimerActive && tembDoubleDimerConfig1.length > 0 && showRe) {
      const N = currentSimulationN;
      const finalK = Math.max(0, N - 2);

      // Build 2D vertex map for dual embedding
      const vertexMap2D = new Map();
      for (const v of tembData.vertices) {
        vertexMap2D.set(`${v.i},${v.j}`, { re: v.re, im: v.im });
      }

      // 3D always uses naive (incenter) embedding for dimer face centers
      const dualEmbedding = computeIncenterEmbedding(vertexMap2D, finalK);

      // Build z-coordinate map from origami
      const zMap = new Map();
      for (const v of tembData.vertices) {
        const key = `${v.i},${v.j}`;
        const origV = origamiMap.get(key);
        if (origV) {
          zMap.set(key, origV.re);
        }
      }

      // Face center: x,y from dual embedding, z from centroid of corner z-values
      // faceKey is "i,j" but dualEmbedding uses "q:i,j" for quads
      function getFaceCenter3D(faceKey) {
        const cp = dualEmbedding.get(`q:${faceKey}`);
        if (!cp) return null;

        // Get z from corner centroid
        const [fi, fj] = faceKey.split(',').map(Number);
        const z0 = zMap.get(`${fi},${fj}`);
        const z1 = zMap.get(`${fi+1},${fj}`);
        const z2 = zMap.get(`${fi+1},${fj+1}`);
        const z3 = zMap.get(`${fi},${fj+1}`);
        if (z0 === undefined || z1 === undefined || z2 === undefined || z3 === undefined) return null;

        return { x: cp.re, y: cp.im, z: (z0 + z1 + z2 + z3) / 4 };
      }

      // Coordinate mapping for Aztec diamond to T-graph faces
      const xOffset = 0, yOffset = -2;
      function aztecVertexToFace(vx, vy) {
        const i = Math.floor(Math.round(vx + xOffset) / 2);
        const j = Math.floor(Math.round(vy + yOffset) / 2);
        return `${i},${j}`;
      }

      function dominoToFaces(d) {
        const faces = [];
        if (d.w > d.h) {
          const cy = d.y + d.h / 2;
          const cx1 = d.x + d.w / 4;
          const cx2 = d.x + 3 * d.w / 4;
          faces.push(aztecVertexToFace(cx1, cy));
          faces.push(aztecVertexToFace(cx2, cy));
        } else {
          const cx = d.x + d.w / 2;
          const cy1 = d.y + d.h / 4;
          const cy2 = d.y + 3 * d.h / 4;
          faces.push(aztecVertexToFace(cx, cy1));
          faces.push(aztecVertexToFace(cx, cy2));
        }
        return faces;
      }

      function dominoKey(d) {
        return `${d.x},${d.y},${d.w},${d.h}`;
      }

      // Build domino sets
      const dominoSet1 = new Map();
      const dominoSet2 = new Map();
      for (const d of tembDoubleDimerConfig1) dominoSet1.set(dominoKey(d), d);
      for (const d of tembDoubleDimerConfig2) dominoSet2.set(dominoKey(d), d);

      // Determine what to draw based on view mode
      const viewMode = document.getElementById('dd-view-mode')?.value || 'double';
      let dominosToDraw = [];
      let doubleDominoes = [];

      if (viewMode === 'single') {
        dominosToDraw = tembDoubleDimerConfig1;
      } else {
        // Collect XOR and double edges
        const xorDominoes = [];
        for (const [key, d] of dominoSet1) {
          if (dominoSet2.has(key)) {
            doubleDominoes.push(d);
          } else {
            xorDominoes.push(d);
          }
        }
        for (const [key, d] of dominoSet2) {
          if (!dominoSet1.has(key)) {
            xorDominoes.push(d);
          }
        }

        // Get min loop length filter
        const minLoopInput = document.getElementById('dd-min-loop-length');
        const minLoopLength = minLoopInput ? parseInt(minLoopInput.value) || 2 : 2;

        // Build adjacency graph for loop detection
        const faceAdj = new Map();
        for (const d of xorDominoes) {
          const faces = dominoToFaces(d);
          if (faces.length !== 2) continue;
          const [f1, f2] = faces;
          if (!faceAdj.has(f1)) faceAdj.set(f1, []);
          if (!faceAdj.has(f2)) faceAdj.set(f2, []);
          faceAdj.get(f1).push({ face: f2, domino: d });
          faceAdj.get(f2).push({ face: f1, domino: d });
        }

        // Find loops using BFS and filter by min length
        const visited = new Set();
        const loops = [];

        for (const startFace of faceAdj.keys()) {
          if (visited.has(startFace)) continue;

          const loopDominoes = [];
          const queue = [startFace];
          visited.add(startFace);

          while (queue.length > 0) {
            const face = queue.shift();
            for (const { face: neighbor, domino } of (faceAdj.get(face) || [])) {
              if (!loopDominoes.includes(domino)) {
                loopDominoes.push(domino);
              }
              if (!visited.has(neighbor)) {
                visited.add(neighbor);
                queue.push(neighbor);
              }
            }
          }

          if (loopDominoes.length >= minLoopLength) {
            loops.push(loopDominoes);
          }
        }

        dominosToDraw = loops.flat();

        // Filter double edges by min loop (they form 2-loops)
        if (minLoopLength > 2) {
          doubleDominoes = [];
        }
      }

      // Get thickness
      const ddInput = document.getElementById('dd-edge-thickness');
      const ddThickness = ddInput ? parseFloat(ddInput.value) || 2 : 2;

      // Add XOR dimer lines (red)
      for (const d of dominosToDraw) {
        const faces = dominoToFaces(d);
        if (faces.length !== 2) continue;

        const c1 = getFaceCenter3D(faces[0]);
        const c2 = getFaceCenter3D(faces[1]);
        if (!c1 || !c2) continue;

        const proj1 = project(c1.x, c1.y, c1.z);
        const proj2 = project(c2.x, c2.y, c2.z);
        const avgDepth = (proj1.depth + proj2.depth) / 2;

        allDrawables.push({
          type: 'dimer',
          p1: { screenX: proj1.screenX, screenY: proj1.screenY },
          p2: { screenX: proj2.screenX, screenY: proj2.screenY },
          depth: avgDepth + 0.001,  // Slightly in front
          color: '#cc0000',
          thickness: ddThickness
        });
      }

      // Add double edge dimer lines (purple)
      for (const d of doubleDominoes) {
        const faces = dominoToFaces(d);
        if (faces.length !== 2) continue;

        const c1 = getFaceCenter3D(faces[0]);
        const c2 = getFaceCenter3D(faces[1]);
        if (!c1 || !c2) continue;

        const proj1 = project(c1.x, c1.y, c1.z);
        const proj2 = project(c2.x, c2.y, c2.z);
        const avgDepth = (proj1.depth + proj2.depth) / 2;

        allDrawables.push({
          type: 'dimer',
          p1: { screenX: proj1.screenX, screenY: proj1.screenY },
          p2: { screenX: proj2.screenX, screenY: proj2.screenY },
          depth: avgDepth + 0.001,
          color: '#8B008B',
          thickness: ddThickness
        });
      }
    }

    // Sort ALL drawables from both surfaces by depth (back to front)
    allDrawables.sort((a, b) => a.depth - b.depth);

    // Draw all objects in depth order
    for (const obj of allDrawables) {
      if (obj.type === 'face') {
        if (preset.showFaces === false) continue;
        ctx.fillStyle = obj.color;
        ctx.beginPath();
        ctx.moveTo(obj.corners[0].screenX, obj.corners[0].screenY);
        for (let i = 1; i < obj.corners.length; i++) {
          ctx.lineTo(obj.corners[i].screenX, obj.corners[i].screenY);
        }
        ctx.closePath();
        ctx.fill();
      } else if (obj.type === 'edge') {
        ctx.strokeStyle = obj.color;
        ctx.lineWidth = edgeThicknessControl * 0.8;
        ctx.beginPath();
        ctx.moveTo(obj.p1.screenX, obj.p1.screenY);
        ctx.lineTo(obj.p2.screenX, obj.p2.screenY);
        ctx.stroke();
      } else if (obj.type === 'vertex') {
        ctx.fillStyle = obj.color;
        ctx.beginPath();
        ctx.arc(obj.p.screenX, obj.p.screenY, vertexSizeControl, 0, 2 * Math.PI);
        ctx.fill();
      } else if (obj.type === 'dimer') {
        ctx.strokeStyle = obj.color;
        ctx.lineWidth = obj.thickness;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(obj.p1.screenX, obj.p1.screenY);
        ctx.lineTo(obj.p2.screenX, obj.p2.screenY);
        ctx.stroke();
      }
    }

    // Draw axes indicator
    const axisLen = 40;
    const axisOrigin = { x: 60, y: rect.height - 60 };
    const zLabel = showRe ? 'O.re' : 'O.im';
    const axes = [
      { dir: [1, 0, 0], color: '#cc0000', label: 'T.re' },
      { dir: [0, 1, 0], color: '#009900', label: 'T.im' },
      { dir: [0, 0, 1], color: '#0000cc', label: zLabel }
    ];

    for (const axis of axes) {
      const [dx, dy, dz] = axis.dir;
      const rz_x = dx * cosRZ - dy * sinRZ;
      const rz_y = dx * sinRZ + dy * cosRZ;
      const rx_x = rz_x;
      const rx_y = rz_y * cosRX - dz * sinRX;

      ctx.strokeStyle = axis.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(axisOrigin.x, axisOrigin.y);
      ctx.lineTo(axisOrigin.x + rx_x * axisLen, axisOrigin.y - rx_y * axisLen);
      ctx.stroke();

      ctx.fillStyle = axis.color;
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(axis.label, axisOrigin.x + rx_x * (axisLen + 12), axisOrigin.y - rx_y * (axisLen + 12));
    }

    // Instructions
    ctx.fillStyle = 'rgba(100, 100, 100, 0.7)';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Drag to rotate', 10, 20);
  }

  function renderStepwiseTemb() {
    const dpr = window.devicePixelRatio || 1;
    const rect = stepwiseCanvas.getBoundingClientRect();
    stepwiseCanvas.width = rect.width * dpr;
    stepwiseCanvas.height = rect.height * dpr;
    stepwiseCtx.scale(dpr, dpr);

    stepwiseCtx.fillStyle = '#fafafa';
    stepwiseCtx.fillRect(0, 0, rect.width, rect.height);

    // Get T_k from face weights
    if (!wasmReady || !getTembeddingLevelJSON) {
      stepwiseCtx.fillStyle = '#666';
      stepwiseCtx.font = '14px sans-serif';
      stepwiseCtx.textAlign = 'center';
      stepwiseCtx.fillText('Loading...', rect.width / 2, rect.height / 2);
      return;
    }

    let ptr = getTembeddingLevelJSON(currentK);
    let jsonStr = Module.UTF8ToString(ptr);
    freeString(ptr);
    const tembLevel = JSON.parse(jsonStr);

    if (!tembLevel || !tembLevel.vertices || tembLevel.vertices.length === 0) {
      stepwiseCtx.fillStyle = '#666';
      stepwiseCtx.font = '14px sans-serif';
      stepwiseCtx.textAlign = 'center';
      stepwiseCtx.fillText(`T_${currentK} not computed yet`, rect.width / 2, rect.height / 2);
      return;
    }

    const vertices = tembLevel.vertices;
    const k = tembLevel.k;

    // Find bounds
    let minRe = Infinity, maxRe = -Infinity;
    let minIm = Infinity, maxIm = -Infinity;
    for (const v of vertices) {
      minRe = Math.min(minRe, v.re);
      maxRe = Math.max(maxRe, v.re);
      minIm = Math.min(minIm, v.im);
      maxIm = Math.max(maxIm, v.im);
    }

    const rangeRe = maxRe - minRe || 1;
    const rangeIm = maxIm - minIm || 1;
    const centerRe = (minRe + maxRe) / 2;
    const centerIm = (minIm + maxIm) / 2;

    const padding = 60;
    const scaleX = (rect.width - 2 * padding) / rangeRe;
    const scaleY = (rect.height - 2 * padding) / rangeIm;
    const baseScale = Math.min(scaleX, scaleY);
    const scale = baseScale * stepwiseZoom;

    const cx = rect.width / 2 + stepwisePanX * stepwiseZoom;
    const cy = rect.height / 2 + stepwisePanY * stepwiseZoom;

    stepwiseCtx.save();
    stepwiseCtx.translate(cx, cy);

    // Create vertex map by (i,j)
    const vertexMap = {};
    for (const v of vertices) {
      vertexMap[`${v.i},${v.j}`] = v;
    }

    // Draw edges based on T_k structure
    stepwiseCtx.strokeStyle = '#333';
    stepwiseCtx.lineWidth = Math.max(1, scale / 80);

    function drawTembEdge(i1, j1, i2, j2) {
      const v1 = vertexMap[`${i1},${j1}`];
      const v2 = vertexMap[`${i2},${j2}`];
      if (v1 && v2) {
        stepwiseCtx.beginPath();
        stepwiseCtx.moveTo((v1.re - centerRe) * scale, -(v1.im - centerIm) * scale);
        stepwiseCtx.lineTo((v2.re - centerRe) * scale, -(v2.im - centerIm) * scale);
        stepwiseCtx.stroke();
      }
    }

    // Draw T_k edges based on graph structure
    // T_k has:
    //   - External corners: (±(k+1), 0), (0, ±(k+1))
    //   - Alpha vertices: (±k, 0), (0, ±k) (on axis, |i|+|j|=k)
    //   - Beta vertices: |i|+|j|=k, off-axis
    //   - Interior: |i|+|j| < k
    //
    // Edge rules:
    //   1. External corners connect to alpha and to each other (boundary rhombus)
    //   2. Alpha/Beta form the diagonal boundary
    //   3. Interior connects like a lattice

    // Get control values for vertex size and edge thickness
    const tembVertexSizeControl = parseFloat(document.getElementById('temb-vertex-size').value) || 1.5;
    const tembEdgeThicknessControl = parseFloat(document.getElementById('temb-edge-thickness').value) || 1.5;
    const uniformEdgeWidth = Math.max(tembEdgeThicknessControl, scale / 300 * tembEdgeThicknessControl);

    // Draw interior edges (lattice connections)
    stepwiseCtx.strokeStyle = '#333';
    stepwiseCtx.lineWidth = uniformEdgeWidth;

    for (const v of vertices) {
      const i = v.i, j = v.j;
      const absSum = Math.abs(i) + Math.abs(j);

      // Connect to right neighbor (i+1, j) if both interior/boundary
      if (vertexMap[`${i+1},${j}`]) {
        const nAbsSum = Math.abs(i+1) + Math.abs(j);
        // Draw if both are interior (|i|+|j| <= k)
        if (absSum <= k && nAbsSum <= k) {
          drawTembEdge(i, j, i+1, j);
        }
      }

      // Connect to top neighbor (i, j+1) if both interior/boundary
      if (vertexMap[`${i},${j+1}`]) {
        const nAbsSum = Math.abs(i) + Math.abs(j+1);
        if (absSum <= k && nAbsSum <= k) {
          drawTembEdge(i, j, i, j+1);
        }
      }
    }

    // Draw boundary rhombus (external corners)
    // Connect external corners: (k+1,0) -> (0,k+1) -> (-(k+1),0) -> (0,-(k+1)) -> (k+1,0)
    drawTembEdge(k+1, 0, 0, k+1);
    drawTembEdge(0, k+1, -(k+1), 0);
    drawTembEdge(-(k+1), 0, 0, -(k+1));
    drawTembEdge(0, -(k+1), k+1, 0);

    // Connect external corners to alpha vertices
    drawTembEdge(k+1, 0, k, 0);
    drawTembEdge(-(k+1), 0, -k, 0);
    drawTembEdge(0, k+1, 0, k);
    drawTembEdge(0, -(k+1), 0, -k);

    // Connect diagonal boundary vertices (beta and alpha on boundary)
    // These form the edges along the diagonal |i|+|j|=k

    // Right-top diagonal: (k,0) -> (k-1,1) -> ... -> (1,k-1) -> (0,k)
    for (let s = 0; s < k; s++) {
      drawTembEdge(k-s, s, k-s-1, s+1);
    }
    // Left-top diagonal: (0,k) -> (-1,k-1) -> ... -> (-(k-1),1) -> (-k,0)
    for (let s = 0; s < k; s++) {
      drawTembEdge(-s, k-s, -(s+1), k-s-1);
    }
    // Left-bottom diagonal: (-k,0) -> (-(k-1),-1) -> ... -> (-1,-(k-1)) -> (0,-k)
    for (let s = 0; s < k; s++) {
      drawTembEdge(-(k-s), -s, -(k-s-1), -(s+1));
    }
    // Right-bottom diagonal: (0,-k) -> (1,-(k-1)) -> ... -> (k-1,-1) -> (k,0)
    for (let s = 0; s < k; s++) {
      drawTembEdge(s, -(k-s), s+1, -(k-s-1));
    }

    // Draw vertices and store positions for click detection
    const vertexRadius = Math.max(tembVertexSizeControl, scale / 800 * tembVertexSizeControl);
    const showLabels = document.getElementById('show-labels-chk').checked;
    tembVertexScreenPositions = [];  // Reset
    tembCurrentVertices = vertices;  // Store for click handler

    for (const v of vertices) {
      const x = (v.re - centerRe) * scale;
      const y = -(v.im - centerIm) * scale;  // Flip y for standard math orientation

      // Store screen position for click detection
      tembVertexScreenPositions.push({
        screenX: x + cx,
        screenY: y + cy,
        vertex: v
      });

      stepwiseCtx.beginPath();
      stepwiseCtx.arc(x, y, vertexRadius, 0, Math.PI * 2);
      stepwiseCtx.fillStyle = (v.i === 0 && v.j === 0) ? '#ff0000' : '#000';
      stepwiseCtx.fill();

      // Label vertices
      if (showLabels) {
        stepwiseCtx.fillStyle = '#333';
        stepwiseCtx.font = `${Math.max(10, scale / 15)}px sans-serif`;
        stepwiseCtx.textAlign = 'center';
        stepwiseCtx.textBaseline = 'bottom';
        const label = `(${v.i},${v.j})`;
        stepwiseCtx.fillText(label, x, y - vertexRadius - 2);
      }
    }

    stepwiseCtx.restore();

    // Title
    stepwiseCtx.fillStyle = '#333';
    stepwiseCtx.font = '12px sans-serif';
    stepwiseCtx.textAlign = 'left';
    stepwiseCtx.fillText(`T_${k}: ${vertices.length} vertices`, 10, 18);
  }

  function getVertexFormulaHTML(v, level) {
    const coeff = v.coeff.toFixed(3).replace(/\.?0+$/, '');
    const j = v.x, k = v.y;
    const m = v.sourceLevel;

    const typeDescriptions = {
      'boundary_corner': `<strong>Boundary corner</strong> (fixed)`,
      'axis_horizontal': `<strong>Axis boundary</strong> (horizontal)<br>T<sub>${level}</sub>(${j},0) uses α<sub>${m}</sub> = ${coeff}`,
      'axis_vertical': `<strong>Axis boundary</strong> (vertical)<br>T<sub>${level}</sub>(0,${k}) uses α<sub>${m}</sub> = ${coeff}`,
      'diag_positive_j': `<strong>Diagonal boundary</strong> (j > 0)<br>Uses β<sub>${j},${m}</sub> = ${coeff}`,
      'diag_negative_j': `<strong>Diagonal boundary</strong> (j < 0)<br>Uses β<sub>${j},${m}</sub> = ${coeff}`,
      'interior_passthrough': `<strong>Interior pass-through</strong> (j+k+m even)<br>T<sub>${level}</sub>(${j},${k}) = T<sub>${m}</sub>(${j},${k})`,
      'interior_recurrence': `<strong>Interior recurrence</strong> (j+k+m odd)<br>Uses γ<sub>${j},${k},${m}</sub> = ${coeff}`
    };

    let html = typeDescriptions[v.type] || `Unknown type: ${v.type}`;
    html += `<br><br><strong>Value:</strong> ${v.tReal.toFixed(4)} + ${v.tImag.toFixed(4)}i`;
    html += `<br><strong>Dependencies:</strong> ${v.deps.length > 0 ? v.deps.join(', ') : 'none (fixed)'}`;

    return html;
  }

  function handleStepwiseCanvasClick(e) {
    const rect = stepwiseCanvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const clickX = (e.clientX - rect.left) * dpr;
    const clickY = (e.clientY - rect.top) * dpr;

    // 20x bigger detection area (was ~15, now 300)
    const clickThreshold = 300 * dpr;
    let closestVertex = null;
    let closestDist = Infinity;

    for (const vp of tembVertexScreenPositions) {
      const dx = clickX - vp.screenX * dpr;
      const dy = clickY - vp.screenY * dpr;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < clickThreshold && dist < closestDist) {
        closestDist = dist;
        closestVertex = vp.vertex;
      }
    }

    const vertexInfoDiv = document.getElementById('vertex-info');
    const k = currentK;

    if (closestVertex) {
      const v = closestVertex;
      const i = v.i, j = v.j;
      const re = v.re.toFixed(6);
      const im = v.im.toFixed(6);
      const imSign = v.im >= 0 ? '+' : '';

      // Determine formula based on vertex position
      let formula = '';
      const absSum = Math.abs(i) + Math.abs(j);

      if (absSum === k + 1) {
        // External corner - inherited from previous level
        formula = `T_${k}(${i},${j}) = T_${k-1}(${i > 0 ? k : -k},${j > 0 ? k : (j < 0 ? -k : 0)})`;
        if (i !== 0) formula = `T_${k}(${i},${j}) = T_${k-1}(${i > 0 ? k : -k},0)`;
        else formula = `T_${k}(${i},${j}) = T_${k-1}(0,${j > 0 ? k : -k})`;
      } else if (absSum === k && (i === 0 || j === 0)) {
        // Alpha vertex (on axis)
        const dir = i > 0 ? 'right' : (i < 0 ? 'left' : (j > 0 ? 'top' : 'bottom'));
        formula = `T_${k}(${i},${j}) = (T_${k-1}(${i},${j}) + α_${dir} · T_${k-1}(${i===0 ? 0 : (i>0 ? k-1 : -(k-1))},${j===0 ? 0 : (j>0 ? k-1 : -(k-1))})) / (α_${dir} + 1)`;
      } else if (absSum === k && i !== 0 && j !== 0) {
        // Beta vertex (diagonal)
        formula = `T_${k}(${i},${j}) = (T_${k-1}(...) + β(${i},${j}) · T_${k-1}(...)) / (β(${i},${j}) + 1)`;
      } else if (absSum < k) {
        // Interior
        if ((i + j + k) % 2 === 0) {
          // Pass-through
          formula = `T_${k}(${i},${j}) = T_${k-1}(${i},${j})  [pass-through, i+j+k even]`;
        } else {
          // Recurrence
          formula = `T_${k}(${i},${j}) = (T_${k}(${i-1},${j}) + T_${k}(${i+1},${j}) + γ·(T_${k}(${i},${j+1}) + T_${k}(${i},${j-1}))) / (γ+1) - T_${k-1}(${i},${j})`;
        }
      }

      vertexInfoDiv.innerHTML = `<strong>T_${k}(${i},${j})</strong> = ${re} ${imSign} ${im}i<br><small>${formula}</small>`;
    } else {
      vertexInfoDiv.innerHTML = `<em>Click on a vertex to see its formula (T_${k}, ${tembVertexScreenPositions.length} vertices)</em>`;
    }
  }

  // ========== EVENT LISTENERS ==========

  // Helper to handle N changes - detects dimension change vs same-dimension recompute
  function handlePotentialNChange(newN) {
    if (newN !== currentSimulationN) {
      // Dimension changed: Regenerate graph with uniform weights (user sets weights via Apply)
      initAztecGraph(newN);
      // Weights are uniform by default - user can change via "Apply Weights" button
      currentSimulationN = newN;
      currentK = 0;  // Reset K to 0 when dimension changes
    } else {
      // Same dimension: Preserve weights, just recompute T-embedding
      resetAztecGraphPreservingWeights();
    }
  }

  // ========== WEIGHT PRESET HANDLING ==========

  const weightPresetSelect = document.getElementById('weight-preset-select');
  const iidParams = document.getElementById('iid-params');
  const layeredParams = document.getElementById('layered-params');
  const straightLayeredParams = document.getElementById('straight-layered-params');
  const gammaParams = document.getElementById('gamma-params');
  const gammaPeriodicParams = document.getElementById('gamma-periodic-params');
  const periodicParams = document.getElementById('periodic-params');
  const weightsEditor = document.getElementById('weights-editor');
  const weightsTables = document.getElementById('weights-tables');

  // Helper function to update visibility of parameter panels
  function updateParamVisibility(preset) {
    iidParams.style.display = (preset === 'random-iid') ? 'block' : 'none';
    layeredParams.style.display = (preset === 'random-layered') ? 'block' : 'none';
    straightLayeredParams.style.display = (preset === 'random-straight-layered') ? 'block' : 'none';
    gammaParams.style.display = (preset === 'random-gamma') ? 'block' : 'none';
    gammaPeriodicParams.style.display = (preset === 'gamma-periodic-2x2') ? 'block' : 'none';
    periodicParams.style.display = (preset === 'periodic') ? 'inline' : 'none';
    if (preset === 'periodic') {
      buildWeightsEditor();
      weightsEditor.style.display = 'block';
    } else {
      weightsEditor.style.display = 'none';
    }
    setSampleButtonBusy(activeUserVisibleSampleRequestId !== 0);
  }

  // Handle weight preset dropdown change - show/hide relevant params
  weightPresetSelect.addEventListener('change', () => {
    manualWeightsActive = false;
    updateParamVisibility(weightPresetSelect.value);
    // Update time estimate based on new preset
    if (typeof updateTimeEstimate === 'function') updateTimeEstimate();
  });

  // Layered regime radio button handlers
  document.querySelectorAll('input[name="layered-regime"]').forEach(radio => {
    radio.addEventListener('change', function() {
      // Hide all layered regime param divs
      for (let i = 1; i <= 6; i++) {
        const paramDiv = document.getElementById(`layered-regime${i}-params`);
        if (paramDiv) paramDiv.style.display = 'none';
      }
      // Show the selected regime's params
      const selectedDiv = document.getElementById(`layered-regime${this.value}-params`);
      if (selectedDiv) selectedDiv.style.display = 'block';
    });
  });

  // Straight-layered regime radio button handlers
  document.querySelectorAll('input[name="straight-layered-regime"]').forEach(radio => {
    radio.addEventListener('change', function() {
      // Hide all straight-layered regime param divs
      for (let i = 1; i <= 6; i++) {
        const paramDiv = document.getElementById(`straight-layered-regime${i}-params`);
        if (paramDiv) paramDiv.style.display = 'none';
      }
      // Show the selected regime's params
      const selectedDiv = document.getElementById(`straight-layered-regime${this.value}-params`);
      if (selectedDiv) selectedDiv.style.display = 'block';
    });
  });

  // IID distribution type handler - toggle parameter visibility
  const iidDistributionSelect = document.getElementById('iid-distribution-select');
  function updateIIDDistributionParams() {
    const dist = iidDistributionSelect.value;
    document.getElementById('iid-uniform-params').style.display = (dist === 'uniform') ? 'block' : 'none';
    document.getElementById('iid-bernoulli-params').style.display = (dist === 'bernoulli') ? 'block' : 'none';
    document.getElementById('iid-exponential-params').style.display = (dist === 'exponential') ? 'block' : 'none';
    document.getElementById('iid-pareto-params').style.display = (dist === 'pareto') ? 'block' : 'none';
    document.getElementById('iid-geometric-params').style.display = (dist === 'geometric') ? 'block' : 'none';
  }
  iidDistributionSelect.addEventListener('change', updateIIDDistributionParams);
  updateIIDDistributionParams();  // Initialize on load

  // Initialize visibility
  updateParamVisibility(weightPresetSelect.value);

  // Build periodic weights editor UI (JS-only - C++ receives weights via applyExternalWeights)
  function buildWeightsEditor() {
    const k = parseInt(document.getElementById('periodic-k').value) || 2;
    const l = parseInt(document.getElementById('periodic-l').value) || 2;
    document.getElementById('weights-editor-dims').textContent = `${k}×${l}`;

    // Initialize arrays with defaults (JS-only, no C++ sync)
    let params = { k: k, l: l, alpha: [], beta: [], gamma: [] };
    for (let j = 0; j < k; j++) {
      params.alpha[j] = [];
      params.beta[j] = [];
      params.gamma[j] = [];
      for (let i = 0; i < l; i++) {
        params.alpha[j][i] = 1;
        params.beta[j][i] = 1;
        params.gamma[j][i] = 1;
      }
    }

    // Build tables for alpha, beta, gamma
    weightsTables.innerHTML = '';
    const names = ['α (top)', 'β (right)', 'γ (left)'];
    const arrays = [params.alpha, params.beta, params.gamma];

    for (let t = 0; t < 3; t++) {
      const table = document.createElement('div');
      table.style.cssText = 'background: white; padding: 8px; border: 1px solid #ddd; border-radius: 4px;';
      table.innerHTML = `<div style="font-weight: bold; margin-bottom: 5px; font-size: 12px;">${names[t]}</div>`;

      const grid = document.createElement('div');
      grid.style.cssText = `display: grid; grid-template-columns: repeat(${l}, 1fr); gap: 3px;`;

      for (let j = 0; j < k; j++) {
        for (let i = 0; i < l; i++) {
          const input = document.createElement('input');
          input.type = 'number';
          input.step = '0.1';
          input.value = arrays[t][j][i].toFixed(2);
          input.style.cssText = 'width: 50px; padding: 2px; font-size: 11px;';
          input.dataset.type = t;
          input.dataset.j = j;
          input.dataset.i = i;
          input.id = `periodic-${['alpha', 'beta', 'gamma'][t]}-${j}-${i}`;
          // Enter key triggers compute
          input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              document.getElementById('compute-btn').click();
            }
          });
          grid.appendChild(input);
        }
      }
      table.appendChild(grid);
      weightsTables.appendChild(table);
    }
  }

  // Predefined presets for each (k, l) combination - pronounced gas patterns
  // Based on two-periodic model from Chhita-Johansson and extensions
  function getDefaultPeriodicPreset(k, l) {
    const presets = {
      '1_1': { desc: 'Uniform', alpha: [[1]], beta: [[1]], gamma: [[1]] },
      '1_2': { desc: 'a=0.3 stripe', alpha: [[0.3, 1]], beta: [[1, 0.3]], gamma: [[1, 1]] },
      '1_3': { desc: 'Wave pattern', alpha: [[0.2, 1, 0.5]], beta: [[1, 0.5, 0.2]], gamma: [[1, 1, 1]] },
      '1_4': { desc: 'Alternating', alpha: [[0.2, 1, 0.2, 1]], beta: [[1, 0.2, 1, 0.2]], gamma: [[1, 1, 1, 1]] },
      '1_5': { desc: 'Gradient', alpha: [[0.1, 0.3, 0.5, 0.8, 1]], beta: [[1, 0.8, 0.5, 0.3, 0.1]], gamma: [[1, 1, 1, 1, 1]] },
      '2_1': { desc: 'a=0.3 stripe', alpha: [[0.3], [1]], beta: [[1], [0.3]], gamma: [[1], [1]] },
      '2_2': { desc: 'Chhita-Johansson a=0.3', alpha: [[0.3, 1], [1, 0.3]], beta: [[0.3, 1], [1, 0.3]], gamma: [[1, 1], [1, 1]] },
      '2_3': { desc: '2×3 checkerboard a=0.25', alpha: [[0.25, 1, 0.25], [1, 0.25, 1]], beta: [[0.25, 1, 0.25], [1, 0.25, 1]], gamma: [[1, 1, 1], [1, 1, 1]] },
      '2_4': { desc: '2×4 wave', alpha: [[0.2, 0.5, 1, 0.5], [0.5, 1, 0.5, 0.2]], beta: [[0.2, 0.5, 1, 0.5], [0.5, 1, 0.5, 0.2]], gamma: [[1, 1, 1, 1], [1, 1, 1, 1]] },
      '2_5': { desc: '2×5 gradient', alpha: [[0.1, 0.2, 0.4, 0.7, 1], [1, 0.7, 0.4, 0.2, 0.1]], beta: [[0.1, 0.2, 0.4, 0.7, 1], [1, 0.7, 0.4, 0.2, 0.1]], gamma: [[1, 1, 1, 1, 1], [1, 1, 1, 1, 1]] },
      '3_1': { desc: 'Wave pattern', alpha: [[0.2], [1], [0.5]], beta: [[1], [0.5], [0.2]], gamma: [[1], [1], [1]] },
      '3_2': { desc: '3×2 checkerboard a=0.25', alpha: [[0.25, 1], [1, 0.25], [0.25, 1]], beta: [[0.25, 1], [1, 0.25], [0.25, 1]], gamma: [[1, 1], [1, 1], [1, 1]] },
      '3_3': { desc: '3×3 center focus a=0.15', alpha: [[0.4, 0.25, 0.4], [0.25, 0.15, 0.25], [0.4, 0.25, 0.4]], beta: [[0.4, 0.25, 0.4], [0.25, 0.15, 0.25], [0.4, 0.25, 0.4]], gamma: [[1, 1, 1], [1, 1, 1], [1, 1, 1]] },
      '3_4': { desc: '3×4 diagonal', alpha: [[0.15, 0.3, 0.6, 1], [0.3, 0.15, 0.3, 0.6], [0.6, 0.3, 0.15, 0.3]], beta: [[0.15, 0.3, 0.6, 1], [0.3, 0.15, 0.3, 0.6], [0.6, 0.3, 0.15, 0.3]], gamma: [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]] },
      '3_5': { desc: '3×5 wave', alpha: [[0.1, 0.3, 0.6, 0.3, 0.1], [0.3, 0.6, 1, 0.6, 0.3], [0.1, 0.3, 0.6, 0.3, 0.1]], beta: [[0.1, 0.3, 0.6, 0.3, 0.1], [0.3, 0.6, 1, 0.6, 0.3], [0.1, 0.3, 0.6, 0.3, 0.1]], gamma: [[1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1]] },
      '4_1': { desc: 'Alternating', alpha: [[0.2], [1], [0.2], [1]], beta: [[1], [0.2], [1], [0.2]], gamma: [[1], [1], [1], [1]] },
      '4_2': { desc: '4×2 wave', alpha: [[0.2, 0.5], [0.5, 1], [1, 0.5], [0.5, 0.2]], beta: [[0.2, 0.5], [0.5, 1], [1, 0.5], [0.5, 0.2]], gamma: [[1, 1], [1, 1], [1, 1], [1, 1]] },
      '4_3': { desc: '4×3 diagonal', alpha: [[0.15, 0.3, 0.6], [0.3, 0.15, 0.3], [0.6, 0.3, 0.15], [1, 0.6, 0.3]], beta: [[0.15, 0.3, 0.6], [0.3, 0.15, 0.3], [0.6, 0.3, 0.15], [1, 0.6, 0.3]], gamma: [[1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]] },
      '4_4': { desc: '4×4 center focus a=0.1', alpha: [[0.5, 0.3, 0.3, 0.5], [0.3, 0.1, 0.1, 0.3], [0.3, 0.1, 0.1, 0.3], [0.5, 0.3, 0.3, 0.5]], beta: [[0.5, 0.3, 0.3, 0.5], [0.3, 0.1, 0.1, 0.3], [0.3, 0.1, 0.1, 0.3], [0.5, 0.3, 0.3, 0.5]], gamma: [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]] },
      '4_5': { desc: '4×5 wave', alpha: [[0.1, 0.2, 0.4, 0.2, 0.1], [0.2, 0.4, 0.7, 0.4, 0.2], [0.4, 0.7, 1, 0.7, 0.4], [0.2, 0.4, 0.7, 0.4, 0.2]], beta: [[0.1, 0.2, 0.4, 0.2, 0.1], [0.2, 0.4, 0.7, 0.4, 0.2], [0.4, 0.7, 1, 0.7, 0.4], [0.2, 0.4, 0.7, 0.4, 0.2]], gamma: [[1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1]] },
      '5_1': { desc: 'Gradient', alpha: [[0.1], [0.3], [0.5], [0.8], [1]], beta: [[1], [0.8], [0.5], [0.3], [0.1]], gamma: [[1], [1], [1], [1], [1]] },
      '5_2': { desc: '5×2 gradient', alpha: [[0.1, 1], [0.2, 0.7], [0.4, 0.4], [0.7, 0.2], [1, 0.1]], beta: [[0.1, 1], [0.2, 0.7], [0.4, 0.4], [0.7, 0.2], [1, 0.1]], gamma: [[1, 1], [1, 1], [1, 1], [1, 1], [1, 1]] },
      '5_3': { desc: '5×3 wave', alpha: [[0.1, 0.3, 0.1], [0.3, 0.6, 0.3], [0.6, 1, 0.6], [0.3, 0.6, 0.3], [0.1, 0.3, 0.1]], beta: [[0.1, 0.3, 0.1], [0.3, 0.6, 0.3], [0.6, 1, 0.6], [0.3, 0.6, 0.3], [0.1, 0.3, 0.1]], gamma: [[1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]] },
      '5_4': { desc: '5×4 wave', alpha: [[0.1, 0.2, 0.2, 0.1], [0.2, 0.4, 0.4, 0.2], [0.4, 0.7, 0.7, 0.4], [0.2, 0.4, 0.4, 0.2], [0.1, 0.2, 0.2, 0.1]], beta: [[0.1, 0.2, 0.2, 0.1], [0.2, 0.4, 0.4, 0.2], [0.4, 0.7, 0.7, 0.4], [0.2, 0.4, 0.4, 0.2], [0.1, 0.2, 0.2, 0.1]], gamma: [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]] },
      '5_5': { desc: '5×5 center focus a=0.08', alpha: [[0.5, 0.35, 0.25, 0.35, 0.5], [0.35, 0.2, 0.12, 0.2, 0.35], [0.25, 0.12, 0.08, 0.12, 0.25], [0.35, 0.2, 0.12, 0.2, 0.35], [0.5, 0.35, 0.25, 0.35, 0.5]], beta: [[0.5, 0.35, 0.25, 0.35, 0.5], [0.35, 0.2, 0.12, 0.2, 0.35], [0.25, 0.12, 0.08, 0.12, 0.25], [0.35, 0.2, 0.12, 0.2, 0.35], [0.5, 0.35, 0.25, 0.35, 0.5]], gamma: [[1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1]] }
    };

    const key = `${k}_${l}`;
    if (presets[key]) return presets[key];

    // Fallback: generate checkerboard pattern for unlisted k×l
    const alpha = [], beta = [], gamma = [];
    for (let j = 0; j < k; j++) {
      alpha[j] = []; beta[j] = []; gamma[j] = [];
      for (let i = 0; i < l; i++) {
        alpha[j][i] = (i + j) % 2 === 0 ? 0.3 : 1;
        beta[j][i] = (i + j) % 2 === 0 ? 0.3 : 1;
        gamma[j][i] = 1;
      }
    }
    return { desc: 'Checkerboard a=0.3', alpha, beta, gamma };
  }

  // Rebuild editor with default preset when k or l changes
  document.getElementById('periodic-k').addEventListener('change', () => {
    if (weightPresetSelect.value === 'periodic') {
      applyDefaultPeriodicPreset();
    }
  });
  document.getElementById('periodic-l').addEventListener('change', () => {
    if (weightPresetSelect.value === 'periodic') {
      applyDefaultPeriodicPreset();
    }
  });

  // Apply default preset for current k, l
  function applyDefaultPeriodicPreset() {
    const k = parseInt(document.getElementById('periodic-k').value) || 2;
    const l = parseInt(document.getElementById('periodic-l').value) || 2;
    const preset = getDefaultPeriodicPreset(k, l);

    // Update description
    document.getElementById('periodic-preset-desc').textContent = preset.desc;
    document.getElementById('weights-editor-dims').textContent = `${k}×${l}`;

    // Rebuild the UI table with preset values (C++ receives weights via applyExternalWeights)
    rebuildWeightsTables(k, l, preset);
  }

  // Build the weights tables UI from preset
  function rebuildWeightsTables(k, l, preset) {
    weightsTables.innerHTML = '';
    const names = ['α (top)', 'β (right)', 'γ (left)'];
    const arrays = [preset.alpha, preset.beta, preset.gamma];

    for (let t = 0; t < 3; t++) {
      const table = document.createElement('div');
      table.style.cssText = 'background: white; padding: 8px; border: 1px solid #ddd; border-radius: 4px;';
      table.innerHTML = `<div style="font-weight: bold; margin-bottom: 5px; font-size: 12px;">${names[t]}</div>`;

      const grid = document.createElement('div');
      grid.style.cssText = `display: grid; grid-template-columns: repeat(${l}, 1fr); gap: 3px;`;

      for (let j = 0; j < k; j++) {
        for (let i = 0; i < l; i++) {
          const input = document.createElement('input');
          input.type = 'number';
          input.step = '0.1';
          input.value = arrays[t][j][i].toFixed(2);
          input.style.cssText = 'width: 50px; padding: 2px; font-size: 11px;';
          input.dataset.type = t;
          input.dataset.j = j;
          input.dataset.i = i;
          // Weights are read from UI via getCurrentWeightParams() when computing
          // Enter key triggers compute
          input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              document.getElementById('compute-btn').click();
            }
          });
          grid.appendChild(input);
        }
      }
      table.appendChild(grid);
      weightsTables.appendChild(table);
    }
  }

  // Override buildWeightsEditor to apply default preset
  const originalBuildWeightsEditor = buildWeightsEditor;
  buildWeightsEditor = function() {
    applyDefaultPeriodicPreset();
  };

  // Close weights editor
  document.getElementById('close-weights-btn').addEventListener('click', () => {
    weightsEditor.style.display = 'none';
  });

  // Helper function to get layered regime parameters from UI
  function getLayeredParams() {
    const selectedRegime = document.querySelector('input[name="layered-regime"]:checked');
    const regime = selectedRegime ? parseInt(selectedRegime.value) : 3;

    let p1 = 1, p2 = 1, prob1 = 0.5, prob2 = 0.5;

    switch (regime) {
      case 1:
        p1 = parseFloat(document.getElementById('layered1-val1').value) || 1;
        p2 = parseFloat(document.getElementById('layered1-val2').value) || 1;
        prob1 = parseFloat(document.getElementById('layered1-prob1').value) || 0.5;
        prob2 = parseFloat(document.getElementById('layered1-prob2').value) || 0.5;
        break;
      case 2:
        p1 = parseFloat(document.getElementById('layered2-val1').value) || 2;
        p2 = parseFloat(document.getElementById('layered2-val2').value) || 1;
        break;
      case 3:
        p1 = parseFloat(document.getElementById('layered3-val1').value) || 2;
        p2 = parseFloat(document.getElementById('layered3-val2').value) || 0.5;
        prob1 = parseFloat(document.getElementById('layered3-prob1').value) || 0.5;
        prob2 = parseFloat(document.getElementById('layered3-prob2').value) || 0.5;
        break;
      case 4:
        p1 = parseFloat(document.getElementById('layered4-w1').value) || 2;
        p2 = parseFloat(document.getElementById('layered4-w2').value) || 0.5;
        break;
      case 5:
        p1 = parseFloat(document.getElementById('layered5-min').value) || 0.5;
        p2 = parseFloat(document.getElementById('layered5-max').value) || 2.0;
        break;
      case 6:
        p1 = parseFloat(document.getElementById('layered6-alpha').value) || 0.5;
        p2 = parseFloat(document.getElementById('layered6-xmin').value) || 1.0;
        break;
    }

    return { regime, p1, p2, prob1, prob2 };
  }

  // Helper function to get straight-layered regime parameters from UI
  function getStraightLayeredParams() {
    const selectedRegime = document.querySelector('input[name="straight-layered-regime"]:checked');
    const regime = selectedRegime ? parseInt(selectedRegime.value) : 3;

    let p1 = 1, p2 = 1, prob1 = 0.5, prob2 = 0.5;

    switch (regime) {
      case 1:
        p1 = parseFloat(document.getElementById('straight-layered1-val1').value) || 1;
        p2 = parseFloat(document.getElementById('straight-layered1-val2').value) || 1;
        prob1 = parseFloat(document.getElementById('straight-layered1-prob1').value) || 0.5;
        prob2 = parseFloat(document.getElementById('straight-layered1-prob2').value) || 0.5;
        break;
      case 2:
        p1 = parseFloat(document.getElementById('straight-layered2-val1').value) || 2;
        p2 = parseFloat(document.getElementById('straight-layered2-val2').value) || 1;
        break;
      case 3:
        p1 = parseFloat(document.getElementById('straight-layered3-val1').value) || 2;
        p2 = parseFloat(document.getElementById('straight-layered3-val2').value) || 0.5;
        prob1 = parseFloat(document.getElementById('straight-layered3-prob1').value) || 0.5;
        prob2 = parseFloat(document.getElementById('straight-layered3-prob2').value) || 0.5;
        break;
      case 4:
        p1 = parseFloat(document.getElementById('straight-layered4-w1').value) || 2;
        p2 = parseFloat(document.getElementById('straight-layered4-w2').value) || 0.5;
        break;
      case 5:
        p1 = parseFloat(document.getElementById('straight-layered5-min').value) || 0.5;
        p2 = parseFloat(document.getElementById('straight-layered5-max').value) || 2.0;
        break;
      case 6:
        p1 = parseFloat(document.getElementById('straight-layered6-alpha').value) || 0.5;
        p2 = parseFloat(document.getElementById('straight-layered6-xmin').value) || 1.0;
        break;
    }

    return { regime, p1, p2, prob1, prob2 };
  }

  // Time estimate display: t(n) = 1000 ns * n^3.8
  function updateTimeEstimate() {
    const n = parseInt(document.getElementById('n-input').value) || 6;
    const preset = document.getElementById('weight-preset-select').value;
    const estimateSpan = document.getElementById('time-estimate');
    if (!estimateSpan) return;

    // All 1's preset is much faster - skip the heavy folding computation
    if (preset === 'all-ones') {
      estimateSpan.textContent = '(ready in a few seconds)';
      return;
    }

    // Formula: t(n) = 1000 ns * n^4
    const timeNs = 1000 * Math.pow(n, 4);
    const timeSec = timeNs / 1e9;

    if (timeSec < 10) {
      estimateSpan.textContent = `(~${timeSec.toFixed(1)}s)`;
    } else if (timeSec <= 60) {
      // Round up to next 10s
      const rounded = Math.ceil(timeSec / 10) * 10;
      estimateSpan.textContent = `(~${rounded}s)`;
    } else {
      // Round up to next minute
      const minutes = Math.ceil(timeSec / 60);
      estimateSpan.textContent = `(~${minutes} min)`;
    }
  }

  // Initialize time estimate on page load
  updateTimeEstimate();

  // Update V/E defaults and time estimate as user types n value
  document.getElementById('n-input').addEventListener('input', () => {
    const n = parseInt(document.getElementById('n-input').value) || 6;
    // Update V/E controls to scale with n
    updateVEForN(n);
    // Update time estimate
    updateTimeEstimate();
  });

  // Enter key on parameter inputs triggers compute
  const paramInputIds = [
    'n-input',
    'periodic-k', 'periodic-l',
    'random-seed',
    'iid-min', 'iid-max', 'iid-pareto-alpha', 'iid-pareto-xmin', 'iid-geom-p',
    'gamma-alpha', 'gamma-beta', 'gamma-seed',
    'gamma-periodic-seed',
    'gamma-periodic-alpha-0-0', 'gamma-periodic-alpha-0-1', 'gamma-periodic-alpha-1-0', 'gamma-periodic-alpha-1-1',
    'gamma-periodic-beta-0-0', 'gamma-periodic-beta-0-1', 'gamma-periodic-beta-1-0', 'gamma-periodic-beta-1-1',
    'layered-seed',
    'layered1-val1', 'layered1-val2', 'layered1-prob1', 'layered1-prob2',
    'layered2-val1', 'layered2-val2',
    'layered3-val1', 'layered3-val2', 'layered3-prob1', 'layered3-prob2',
    'layered4-w1', 'layered4-w2',
    'layered5-min', 'layered5-max',
    'layered6-alpha', 'layered6-xmin',
    'straight-layered-seed',
    'straight-layered1-val1', 'straight-layered1-val2', 'straight-layered1-prob1', 'straight-layered1-prob2',
    'straight-layered2-val1', 'straight-layered2-val2',
    'straight-layered3-val1', 'straight-layered3-val2', 'straight-layered3-prob1', 'straight-layered3-prob2',
    'straight-layered4-w1', 'straight-layered4-w2',
    'straight-layered5-min', 'straight-layered5-max',
    'straight-layered6-alpha', 'straight-layered6-xmin'
  ];
  paramInputIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          document.getElementById('compute-btn').click();
        }
      });
    }
  });

  // Main compute button - initializes graph with weights and computes
  document.getElementById('compute-btn').addEventListener('click', () => {
    const n = parseN();
    const preset = weightPresetSelect.value;

    // Update V/E defaults based on n
    updateVEForN(n);

    // Always treat as fresh simulation state
    manualWeightsActive = false;
    currentSimulationN = n;
    currentK = 0;

    // Clear double dimer state
    tembDoubleDimerConfig1 = [];
    tembDoubleDimerConfig2 = [];
    tembDoubleDimerActive = false;
    const ddControl = document.getElementById('dd-thickness-control');
    if (ddControl) ddControl.style.display = 'none';

    initAztecGraph(n);

    // Apply weights using Master Weight Buffer (single source of truth)
    applyMasterWeightsToGeometry(n);

    computeAndDisplay();
  });

  // Export edge weights to JSON (v2 format: edges with coordinates)
  document.getElementById('export-weights-btn').addEventListener('click', () => {
    const n = parseN();
    const { mode, params } = getCurrentWeightParams();

    // Export edges with coordinates and weights
    const edges = aztecEdges.map(e => ({
      v1: [e.x1, e.y1],
      v2: [e.x2, e.y2],
      weight: e.weight,
      isHorizontal: e.isHorizontal
    }));

    // Create export object
    const exportData = {
      format: 'aztec-edge-weights-v2',
      n: n,
      numEdges: edges.length,
      mode: mode,
      params: params,
      edges: edges
    };

    // Download as JSON
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aztec-weights-n${n}-${mode}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  // Import edge weights from JSON
  document.getElementById('import-weights-btn').addEventListener('click', () => {
    document.getElementById('import-weights-file').click();
  });

  document.getElementById('import-weights-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        const n = data.n;

        if (!n) {
          alert('Invalid file format: missing n');
          return;
        }

        // Initialize Aztec graph with correct size
        currentSimulationN = n;
        currentK = 0;
        updateVEForN(n);
        initAztecGraph(n);

        // Validate v2 format
        if (data.format !== 'aztec-edge-weights-v2' || !data.edges) {
          alert('Invalid file format: expected aztec-edge-weights-v2 with edges array');
          return;
        }

        // Build a lookup map for current edges by coordinate key
        const edgeMap = new Map();
        aztecEdges.forEach((e, idx) => {
          // Normalize edge key (smaller coord first)
          const key = [[e.x1, e.y1], [e.x2, e.y2]]
            .sort((a, b) => a[0] - b[0] || a[1] - b[1])
            .map(v => `${v[0]},${v[1]}`).join('|');
          edgeMap.set(key, idx);
        });

        // Apply weights from imported edges
        let matched = 0;
        data.edges.forEach(importedEdge => {
          const key = [importedEdge.v1, importedEdge.v2]
            .sort((a, b) => a[0] - b[0] || a[1] - b[1])
            .map(v => `${v[0]},${v[1]}`).join('|');
          if (edgeMap.has(key)) {
            aztecEdges[edgeMap.get(key)].weight = importedEdge.weight;
            matched++;
          }
        });

        console.log(`Imported ${matched}/${data.edges.length} edges`);

        // Apply to C++ geometry engine
        if (wasmReady) {
          const N = n;
          const dim = 4 * N;
          const masterWeights = new Float64Array(dim * dim).fill(1.0);

          // Convert edge weights to matrix format for applyExternalWeights
          aztecEdges.forEach(e => {
            const midX = (e.x1 + e.x2) / 2;
            const midY = (e.y1 + e.y2) / 2;
            const matI = Math.floor(2 * (midY + N));
            const matJ = Math.floor(2 * (midX + N));
            if (matI >= 0 && matI < dim && matJ >= 0 && matJ < dim) {
              masterWeights[matI * dim + matJ] = e.weight;
            }
          });

          const ptr = Module._malloc(dim * dim * 8);
          try {
            if (!ptr) throw new Error('Could not allocate WASM heap space for imported weights.');
            (Module.HEAPF64 || HEAPF64).set(masterWeights, ptr >> 3);
            applyExternalWeights(ptr, dim * dim);
          } finally {
            Module._free(ptr);
          }
        }

        // Switch to "All 1's" preset so manual weights aren't overwritten on next compute
        manualWeightsActive = true;
        weightPresetSelect.value = 'all-ones';
        updateParamVisibility(weightPresetSelect.value);

        computeAndDisplay();
      } catch (err) {
        alert('Error parsing JSON file: ' + err.message);
      }
    };
    reader.readAsText(file);

    // Reset file input so same file can be re-imported
    e.target.value = '';
  });

  // Aztec graph buttons
  document.getElementById('aztec-down-btn').addEventListener('click', aztecTransformDown);
  document.getElementById('aztec-up-btn').addEventListener('click', aztecTransformUp);
  document.getElementById('aztec-fast-down-btn').addEventListener('click', aztecFastForward);
  document.getElementById('aztec-fast-up-btn').addEventListener('click', aztecFastBackward);

  // T-embedding step buttons
  document.getElementById('step-prev-btn').addEventListener('click', () => {
    if (currentK > 0) {
      currentK--;
      updateStepDisplay();
      renderStepwiseTemb();
    }
  });

  document.getElementById('step-next-btn').addEventListener('click', () => {
    if (currentK < maxK) {
      currentK++;
      updateStepDisplay();
      renderStepwiseTemb();
    }
  });

  // Overlay toggle visual state sync
  function syncOverlayToggles() {
    document.querySelectorAll('.overlay-toggle').forEach(label => {
      const checkbox = label.querySelector('input[type="checkbox"]');
      if (checkbox) {
        const isAlt = checkbox.id === 'show-origami-chk' || checkbox.id === 'show-checkerboard-chk';
        label.classList.remove('active', 'active-alt');
        if (checkbox.checked) {
          label.classList.add(isAlt ? 'active-alt' : 'active');
        }
      }
    });
  }
  // Initial sync and wire up change events
  syncOverlayToggles();
  document.querySelectorAll('.overlay-toggle input[type="checkbox"]').forEach(chk => {
    chk.addEventListener('change', syncOverlayToggles);
  });

  // Checkboxes
  document.getElementById('show-labels-chk').addEventListener('change', renderStepwiseTemb);
  document.getElementById('show-aztec-weights-chk').addEventListener('change', renderAztecGraph);
  document.getElementById('show-face-weights-chk').addEventListener('change', renderAztecGraph);
  document.getElementById('show-origami-chk').addEventListener('change', renderMain2DTemb);
  document.getElementById('show-checkerboard-chk').addEventListener('change', renderMain2DTemb);

  // T-graph section toggle - render when opened
  let tgraphSetup = false;
  document.getElementById('tgraph-section').addEventListener('toggle', function() {
    if (this.open) {
      if (!tgraphSetup) {
        setupTgraphCanvasInteraction();
        tgraphSetup = true;
      }
      // Wait for layout to update before rendering
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          renderTgraph();
        });
      });
    }
  });

  // T-graph zoom buttons (slower zoom: 1.15 instead of 1.25)
  document.getElementById('tgraph-zoom-in-btn').addEventListener('click', () => {
    tgraphZoom = Math.min(500, tgraphZoom * 1.15);
    renderTgraph();
  });
  document.getElementById('tgraph-zoom-out-btn').addEventListener('click', () => {
    tgraphZoom = Math.max(0.02, tgraphZoom / 1.15);
    renderTgraph();
  });
  document.getElementById('tgraph-zoom-reset-btn').addEventListener('click', () => {
    tgraphZoom = 1.0;
    tgraphPanX = 0;
    tgraphPanY = 0;
    renderTgraph();
  });

  // T-graph size controls
  document.getElementById('tgraph-vertex-size').addEventListener('input', () => {
    if (document.getElementById('tgraph-section').open) renderTgraph();
  });
  document.getElementById('tgraph-edge-thickness').addEventListener('input', () => {
    if (document.getElementById('tgraph-section').open) renderTgraph();
  });
  document.getElementById('tgraph-interp').addEventListener('input', function() {
    document.getElementById('tgraph-interp-value').value = parseFloat(this.value).toFixed(2);
    if (document.getElementById('tgraph-section').open) renderTgraph();
  });
  document.getElementById('tgraph-interp-value').addEventListener('change', function() {
    const s = parseFloat(this.value);
    if (!Number.isFinite(s)) return;
    const slider = document.getElementById('tgraph-interp');
    slider.value = Math.max(-1, Math.min(1, s));
    this.value = parseFloat(slider.value).toFixed(2);
    if (document.getElementById('tgraph-section').open) renderTgraph();
  });
  document.getElementById('tgraph-shade-chk').addEventListener('change', () => {
    if (document.getElementById('tgraph-section').open) renderTgraph();
  });


  // T-graph PNG quality slider
  document.getElementById('tgraph-png-quality').addEventListener('input', function() {
    document.getElementById('tgraph-png-quality-value').textContent = this.value;
  });

  // T-graph PDF export
  document.getElementById('tgraph-export-pdf-btn').addEventListener('click', () => {
    exportTgraphPDF();
  });

  // T-graph PNG export
  document.getElementById('tgraph-export-png-btn').addEventListener('click', () => {
    exportTgraphPNG();
  });

  // Double dimer on T-graph
  const doubleDimerTembBtn = document.getElementById('sample-double-dimer-temb-btn');
  if (doubleDimerTembBtn) {
    doubleDimerTembBtn.addEventListener('click', sampleTembDoubleDimer);
  }

  // Re/Im surface checkboxes (3D mode)
  document.getElementById('show-re-surface-chk').addEventListener('change', () => {
    if (mainViewIs3D) renderMain3D();
  });
  document.getElementById('show-im-surface-chk').addEventListener('change', () => {
    if (mainViewIs3D) renderMain3D();
  });

  // Main 2D/3D T-embedding size controls
  document.getElementById('main-2d-vertex-size').addEventListener('input', () => {
    if (mainViewIs3D) renderMain3D();
    else renderMain2DTemb();
  });
  document.getElementById('main-2d-edge-thickness').addEventListener('input', () => {
    if (mainViewIs3D) renderMain3D();
    else renderMain2DTemb();
  });

  // DD thickness control re-render
  document.getElementById('dd-edge-thickness').addEventListener('input', () => {
    if (tembDoubleDimerActive) {
      if (mainViewIs3D) renderMain3D();
      else renderMain2DTemb();
    }
  });

  // DD view mode toggle
  document.getElementById('dd-view-mode').addEventListener('change', () => {
    // Show/hide min loop control based on mode
    const minLoopLabel = document.getElementById('dd-min-loop-label');
    const viewMode = document.getElementById('dd-view-mode').value;
    if (minLoopLabel) {
      minLoopLabel.style.display = (viewMode === 'double') ? 'flex' : 'none';
    }
    if (tembDoubleDimerActive) {
      if (mainViewIs3D) renderMain3D();
      else renderMain2DTemb();
    }
  });

  // DD min loop control re-render
  document.getElementById('dd-min-loop-length').addEventListener('input', () => {
    if (tembDoubleDimerActive) {
      if (mainViewIs3D) renderMain3D();
      else renderMain2DTemb();
    }
  });

  // Dual graph checkbox re-render - works whenever T-embedding is displayed
  document.getElementById('show-dual-graph-chk').addEventListener('change', () => {
    const dualControls = document.getElementById('dual-start-controls');
    const isChecked = document.getElementById('show-dual-graph-chk').checked;
    dualControls.style.display = isChecked ? 'flex' : 'none';
    if (wasmReady && getTembeddingLevelJSON) {
      if (mainViewIs3D) renderMain3D();
      else renderMain2DTemb();
    }
  });

  // Dual start position controls
  document.getElementById('dual-start-re').addEventListener('input', () => {
    if (wasmReady && getTembeddingLevelJSON && document.getElementById('show-dual-graph-chk').checked) {
      if (mainViewIs3D) renderMain3D();
      else renderMain2DTemb();
    }
  });
  document.getElementById('dual-start-im').addEventListener('input', () => {
    if (wasmReady && getTembeddingLevelJSON && document.getElementById('show-dual-graph-chk').checked) {
      if (mainViewIs3D) renderMain3D();
      else renderMain2DTemb();
    }
  });

  // Naive embedding checkbox
  document.getElementById('dual-naive-chk').addEventListener('change', () => {
    const isNaive = document.getElementById('dual-naive-chk').checked;
    // Gray out drag and offset controls when naive
    const dragLabel = document.getElementById('drag-w0-chk').parentElement;
    const circleLabel = document.getElementById('circle-pattern-label');
    const offsetControls = [
      document.getElementById('dual-start-re'),
      document.getElementById('dual-start-im')
    ];
    const circleWidthControl = document.getElementById('circle-width-control');
    if (isNaive) {
      dragLabel.style.opacity = '0.4';
      dragLabel.style.pointerEvents = 'none';
      document.getElementById('drag-w0-chk').checked = false;
      // Disable circle patterns when naive (circles only valid for reflection embedding)
      circleLabel.style.opacity = '0.4';
      circleLabel.style.pointerEvents = 'none';
      document.getElementById('circle-pattern-chk').checked = false;
      circleWidthControl.style.opacity = '0.4';
      document.getElementById('circle-line-width').disabled = true;
      offsetControls.forEach(el => {
        el.style.opacity = '0.4';
        el.disabled = true;
      });
    } else {
      dragLabel.style.opacity = '1';
      dragLabel.style.pointerEvents = 'auto';
      // Re-enable circle patterns
      circleLabel.style.opacity = '1';
      circleLabel.style.pointerEvents = 'auto';
      circleWidthControl.style.opacity = '1';
      document.getElementById('circle-line-width').disabled = false;
      offsetControls.forEach(el => {
        el.style.opacity = '1';
        el.disabled = false;
      });
    }
    if (wasmReady && getTembeddingLevelJSON) {
      if (mainViewIs3D) renderMain3D();
      else renderMain2DTemb();
    }
  });

  // Circle pattern checkbox
  document.getElementById('circle-pattern-chk').addEventListener('change', () => {
    if (wasmReady && getTembeddingLevelJSON && document.getElementById('show-dual-graph-chk').checked) {
      if (mainViewIs3D) renderMain3D();
      else renderMain2DTemb();
    }
  });

  // Circle line width control
  document.getElementById('circle-line-width').addEventListener('input', () => {
    if (wasmReady && getTembeddingLevelJSON && document.getElementById('circle-pattern-chk').checked) {
      if (mainViewIs3D) renderMain3D();
      else renderMain2DTemb();
    }
  });

  // Dual V/E controls
  document.getElementById('dual-vertex-size').addEventListener('input', () => {
    if (wasmReady && getTembeddingLevelJSON && document.getElementById('show-dual-graph-chk').checked) {
      if (mainViewIs3D) renderMain3D();
      else renderMain2DTemb();
    }
  });
  document.getElementById('dual-edge-thickness').addEventListener('input', () => {
    if (wasmReady && getTembeddingLevelJSON && document.getElementById('show-dual-graph-chk').checked) {
      if (mainViewIs3D) renderMain3D();
      else renderMain2DTemb();
    }
  });

  // Initialize dual controls visibility
  document.getElementById('dual-start-controls').style.display =
    document.getElementById('show-dual-graph-chk').checked ? 'flex' : 'none';

  // ========== DRAG w₀ FUNCTIONALITY ==========
  let isDraggingW0 = false;

  const main2DCanvasForDrag = document.getElementById('main-temb-2d-canvas');

  main2DCanvasForDrag.addEventListener('mousedown', (e) => {
    if (!document.getElementById('drag-w0-chk').checked) return;
    if (!document.getElementById('show-dual-graph-chk').checked) return;

    isDraggingW0 = true;
    main2DCanvasForDrag.style.cursor = 'grabbing';
    handleW0Drag(e);
  });

  main2DCanvasForDrag.addEventListener('mousemove', (e) => {
    if (!isDraggingW0) return;
    handleW0Drag(e);
  });

  main2DCanvasForDrag.addEventListener('mouseup', () => {
    if (isDraggingW0) {
      isDraggingW0 = false;
      main2DCanvasForDrag.style.cursor = document.getElementById('drag-w0-chk').checked ? 'crosshair' : 'default';
    }
  });

  main2DCanvasForDrag.addEventListener('mouseleave', () => {
    if (isDraggingW0) {
      isDraggingW0 = false;
      main2DCanvasForDrag.style.cursor = document.getElementById('drag-w0-chk').checked ? 'crosshair' : 'default';
    }
  });

  // Update cursor when drag mode is toggled
  document.getElementById('drag-w0-chk').addEventListener('change', () => {
    const dragEnabled = document.getElementById('drag-w0-chk').checked;
    main2DCanvasForDrag.style.cursor = dragEnabled ? 'crosshair' : 'default';
  });

  function handleW0Drag(e) {
    if (!lastDragRenderParams) return;

    // Use offsetX/offsetY which gives position relative to target element (more reliable across browsers)
    const mouseX = e.offsetX;
    const mouseY = e.offsetY;

    const { scale, centerX, centerY, centerRe, centerIm, defaultW0Re, defaultW0Im } = lastDragRenderParams;

    // Convert screen coordinates to complex coordinates
    const re = centerRe + (mouseX - centerX) / scale;
    const im = centerIm - (mouseY - centerY) / scale;

    // Compute offset from default position
    const offsetRe = re - defaultW0Re;
    const offsetIm = im - defaultW0Im;

    // Update input fields with offset
    document.getElementById('dual-start-re').value = offsetRe.toFixed(3);
    document.getElementById('dual-start-im').value = offsetIm.toFixed(3);

    // Re-render
    if (wasmReady && getTembeddingLevelJSON) {
      renderMain2DTemb();
    }
  }

  // 2D/3D toggle button
  document.getElementById('toggle-2d-3d-btn').addEventListener('click', () => {
    mainViewIs3D = !mainViewIs3D;
    const btn = document.getElementById('toggle-2d-3d-btn');
    const container2D = document.getElementById('main-2d-container');
    const container3D = document.getElementById('main-3d-container');
    const projBtn = document.getElementById('toggle-projection-btn');
    const presetBtn = document.getElementById('cycle-preset-btn');
    const rotateBtn = document.getElementById('auto-rotate-btn');
    const surfaceSelectControls = document.getElementById('surface-select-controls');

    if (mainViewIs3D) {
      btn.textContent = '3D';
      container2D.style.display = 'none';
      container3D.style.display = 'block';
      projBtn.style.display = '';
      presetBtn.style.display = '';
      rotateBtn.style.display = '';
      surfaceSelectControls.style.display = '';
      renderMain3D();
    } else {
      btn.textContent = '2D';
      container2D.style.display = 'block';
      container3D.style.display = 'none';
      projBtn.style.display = 'none';
      presetBtn.style.display = 'none';
      rotateBtn.style.display = 'none';
      surfaceSelectControls.style.display = 'none';
      // Stop auto-rotate when switching to 2D
      if (view3DAutoRotate) {
        view3DAutoRotate = false;
        if (view3DAutoRotateId) cancelAnimationFrame(view3DAutoRotateId);
        rotateBtn.style.background = 'rgba(255,255,255,0.9)';
      }
      renderMain2DTemb();
    }
  });

  // 3D projection toggle (ortho/perspective)
  document.getElementById('toggle-projection-btn').addEventListener('click', () => {
    view3DPerspective = !view3DPerspective;
    const btn = document.getElementById('toggle-projection-btn');
    btn.textContent = view3DPerspective ? '📦' : '🎯';  // 📦 = perspective, 🎯 = ortho
    btn.title = view3DPerspective ? 'Switch to orthographic' : 'Switch to perspective';
    renderMain3D();
  });

  // 3D preset cycle
  document.getElementById('cycle-preset-btn').addEventListener('click', () => {
    view3DPresetIndex = (view3DPresetIndex + 1) % VISUAL_PRESETS_3D.length;
    const preset = VISUAL_PRESETS_3D[view3DPresetIndex];
    const btn = document.getElementById('cycle-preset-btn');
    btn.textContent = preset.icon;
    btn.title = `Preset: ${preset.name}`;
    renderMain3D();
  });

  // Auto-rotate animation
  function autoRotateStep() {
    if (!view3DAutoRotate) return;
    view3DRotZ += 0.01;  // Rotate around Z axis
    renderMain3D();
    view3DAutoRotateId = requestAnimationFrame(autoRotateStep);
  }

  // Auto-rotate toggle
  document.getElementById('auto-rotate-btn').addEventListener('click', () => {
    view3DAutoRotate = !view3DAutoRotate;
    const btn = document.getElementById('auto-rotate-btn');
    if (view3DAutoRotate) {
      btn.style.background = 'rgba(100,200,100,0.9)';
      btn.title = 'Stop auto-rotate';
      autoRotateStep();
    } else {
      btn.style.background = 'rgba(255,255,255,0.9)';
      btn.title = 'Toggle auto-rotate';
      if (view3DAutoRotateId) cancelAnimationFrame(view3DAutoRotateId);
    }
  });

  // Main canvas zoom buttons (works for both 2D and 3D modes)
  document.getElementById('main-zoom-in-btn').addEventListener('click', () => {
    if (mainViewIs3D) {
      view3DZoom = Math.min(5, view3DZoom * 1.25);
      renderMain3D();
    } else {
      main2DZoom = Math.min(20, main2DZoom * 1.25);
      renderMain2DTemb();
    }
  });

  document.getElementById('main-zoom-out-btn').addEventListener('click', () => {
    if (mainViewIs3D) {
      view3DZoom = Math.max(0.05, view3DZoom / 1.25);
      renderMain3D();
    } else {
      main2DZoom = Math.max(0.02, main2DZoom / 1.25);
      renderMain2DTemb();
    }
  });

  document.getElementById('main-zoom-reset-btn').addEventListener('click', () => {
    if (mainViewIs3D) {
      view3DZoom = 1.0;
      view3DRotX = -0.6;
      view3DRotZ = 0.5;
      view3DPanX = 0;
      view3DPanY = 0;
      renderMain3D();
    } else {
      main2DZoom = 1.0;
      main2DPanX = 0;
      main2DPanY = 0;
      renderMain2DTemb();
    }
  });

  // Main 2D canvas pan/zoom handlers
  const main2DCanvas = document.getElementById('main-temb-2d-canvas');

  main2DCanvas.addEventListener('mousedown', (e) => {
    // Skip panning if w₀ drag mode is active
    if (document.getElementById('drag-w0-chk')?.checked) return;
    main2DIsPanning = true;
    main2DLastPanX = e.clientX;
    main2DLastPanY = e.clientY;
    main2DCanvas.style.cursor = 'grabbing';
  });

  main2DCanvas.addEventListener('mousemove', (e) => {
    if (!main2DIsPanning) return;
    // Skip panning if w₀ drag mode is active
    if (document.getElementById('drag-w0-chk')?.checked) return;
    const dx = e.clientX - main2DLastPanX;
    const dy = e.clientY - main2DLastPanY;
    main2DPanX += dx;
    main2DPanY += dy;
    main2DLastPanX = e.clientX;
    main2DLastPanY = e.clientY;
    renderMain2DTemb();
  });

  main2DCanvas.addEventListener('mouseup', () => {
    main2DIsPanning = false;
    // Restore appropriate cursor
    const dragMode = document.getElementById('drag-w0-chk')?.checked;
    main2DCanvas.style.cursor = dragMode ? 'crosshair' : 'grab';
  });

  main2DCanvas.addEventListener('mouseleave', () => {
    main2DIsPanning = false;
    // Restore appropriate cursor
    const dragMode = document.getElementById('drag-w0-chk')?.checked;
    main2DCanvas.style.cursor = dragMode ? 'crosshair' : 'grab';
  });

  main2DCanvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    main2DZoom = Math.max(0.02, Math.min(50, main2DZoom * factor));
    renderMain2DTemb();
  }, { passive: false });

  // Main 2D canvas click handler for vertex info
  let main2DClickStartX = 0, main2DClickStartY = 0;
  main2DCanvas.addEventListener('mousedown', (e) => {
    main2DClickStartX = e.clientX;
    main2DClickStartY = e.clientY;
  }, true);

  main2DCanvas.addEventListener('click', (e) => {
    // Only handle click if mouse didn't move much (not a drag)
    const dx = e.clientX - main2DClickStartX;
    const dy = e.clientY - main2DClickStartY;
    if (Math.sqrt(dx * dx + dy * dy) > 5) return;

    const rect = main2DCanvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const clickThreshold = 20;
    let closestVertex = null;
    let closestDist = Infinity;

    for (const vp of main2DVertexScreenPositions) {
      const vdx = clickX - vp.screenX;
      const vdy = clickY - vp.screenY;
      const dist = Math.sqrt(vdx * vdx + vdy * vdy);
      if (dist < clickThreshold && dist < closestDist) {
        closestDist = dist;
        closestVertex = vp.vertex;
      }
    }

    main2DSelectedVertex = closestVertex;
    renderMain2DTemb();
  });

  // Main 2D canvas touch handlers for iOS
  let main2DTouchStartDist = 0;
  let main2DTouchStartZoom = 1;
  main2DCanvas.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      main2DIsPanning = true;
      main2DLastPanX = e.touches[0].clientX;
      main2DLastPanY = e.touches[0].clientY;
    } else if (e.touches.length === 2) {
      main2DIsPanning = false;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      main2DTouchStartDist = Math.sqrt(dx * dx + dy * dy);
      main2DTouchStartZoom = main2DZoom;
    }
  }, { passive: true });

  main2DCanvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (e.touches.length === 1 && main2DIsPanning) {
      const dx = e.touches[0].clientX - main2DLastPanX;
      const dy = e.touches[0].clientY - main2DLastPanY;
      main2DPanX += dx;
      main2DPanY += dy;
      main2DLastPanX = e.touches[0].clientX;
      main2DLastPanY = e.touches[0].clientY;
      renderMain2DTemb();
    } else if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (main2DTouchStartDist > 0) {
        main2DZoom = Math.max(0.02, Math.min(50, main2DTouchStartZoom * (dist / main2DTouchStartDist)));
        renderMain2DTemb();
      }
    }
  }, { passive: false });

  main2DCanvas.addEventListener('touchend', () => {
    main2DIsPanning = false;
    main2DTouchStartDist = 0;
  }, { passive: true });

  // 3D canvas rotation/pan handlers
  main3DCanvas.addEventListener('mousedown', (e) => {
    view3DLastX = e.clientX;
    view3DLastY = e.clientY;
    if (e.metaKey || e.ctrlKey) {
      view3DIsPanning = true;
      main3DCanvas.style.cursor = 'move';
    } else {
      view3DIsDragging = true;
      main3DCanvas.style.cursor = 'grabbing';
    }
  });

  main3DCanvas.addEventListener('mousemove', (e) => {
    if (!view3DIsDragging && !view3DIsPanning) return;
    const dx = e.clientX - view3DLastX;
    const dy = e.clientY - view3DLastY;
    if (view3DIsPanning) {
      view3DPanX += dx;
      view3DPanY += dy;
    } else {
      view3DRotZ += dx * 0.01;  // Horizontal drag = spin around Z
      view3DRotX += dy * 0.01;  // Vertical drag = tilt around X (no clamping - allow view from below)
    }
    view3DLastX = e.clientX;
    view3DLastY = e.clientY;
    renderMain3D();
  });

  main3DCanvas.addEventListener('mouseup', () => {
    view3DIsDragging = false;
    view3DIsPanning = false;
    main3DCanvas.style.cursor = 'grab';
  });

  main3DCanvas.addEventListener('mouseleave', () => {
    view3DIsDragging = false;
    view3DIsPanning = false;
    main3DCanvas.style.cursor = 'grab';
  });

  main3DCanvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    view3DZoom = Math.max(0.05, Math.min(20, view3DZoom * factor));
    renderMain3D();
  }, { passive: false });

  // 3D canvas touch handlers for iOS
  let view3DTouchStartDist = 0;
  let view3DTouchStartZoom = 1;
  main3DCanvas.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      view3DIsDragging = true;
      view3DLastX = e.touches[0].clientX;
      view3DLastY = e.touches[0].clientY;
    } else if (e.touches.length === 2) {
      // Pinch to zoom
      view3DIsDragging = false;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      view3DTouchStartDist = Math.sqrt(dx * dx + dy * dy);
      view3DTouchStartZoom = view3DZoom;
    }
  }, { passive: true });

  main3DCanvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (e.touches.length === 1 && view3DIsDragging) {
      const dx = e.touches[0].clientX - view3DLastX;
      const dy = e.touches[0].clientY - view3DLastY;
      view3DRotZ += dx * 0.01;
      view3DRotX += dy * 0.01;  // No clamping - allow view from below
      view3DLastX = e.touches[0].clientX;
      view3DLastY = e.touches[0].clientY;
      renderMain3D();
    } else if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (view3DTouchStartDist > 0) {
        view3DZoom = Math.max(0.05, Math.min(20, view3DTouchStartZoom * (dist / view3DTouchStartDist)));
        renderMain3D();
      }
    }
  }, { passive: false });

  main3DCanvas.addEventListener('touchend', () => {
    view3DIsDragging = false;
    view3DTouchStartDist = 0;
  }, { passive: true });

  // T-embedding size controls
  document.getElementById('temb-vertex-size').addEventListener('input', renderStepwiseTemb);
  document.getElementById('temb-edge-thickness').addEventListener('input', renderStepwiseTemb);

  // T-embedding canvas pan/zoom
  stepwiseCanvas.addEventListener('click', handleStepwiseCanvasClick);

  stepwiseCanvas.addEventListener('mousedown', (e) => {
    stepwiseIsPanning = true;
    stepwiseLastPanX = e.clientX;
    stepwiseLastPanY = e.clientY;
    stepwiseCanvas.style.cursor = 'grabbing';
  });

  stepwiseCanvas.addEventListener('mousemove', (e) => {
    if (!stepwiseIsPanning) return;
    const dx = e.clientX - stepwiseLastPanX;
    const dy = e.clientY - stepwiseLastPanY;
    stepwisePanX += dx / stepwiseZoom;
    stepwisePanY += dy / stepwiseZoom;
    stepwiseLastPanX = e.clientX;
    stepwiseLastPanY = e.clientY;
    renderStepwiseTemb();
  });

  stepwiseCanvas.addEventListener('mouseup', () => {
    stepwiseIsPanning = false;
    stepwiseCanvas.style.cursor = 'grab';
  });

  stepwiseCanvas.addEventListener('mouseleave', () => {
    stepwiseIsPanning = false;
    stepwiseCanvas.style.cursor = 'grab';
  });

  stepwiseCanvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    stepwiseZoom = Math.max(0.02, Math.min(50, stepwiseZoom * factor));
    renderStepwiseTemb();
  }, { passive: false });

  // Stepwise canvas touch handlers for iOS
  let stepwiseTouchStartDist = 0;
  let stepwiseTouchStartZoom = 1;
  stepwiseCanvas.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      stepwiseIsPanning = true;
      stepwiseLastPanX = e.touches[0].clientX;
      stepwiseLastPanY = e.touches[0].clientY;
    } else if (e.touches.length === 2) {
      stepwiseIsPanning = false;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      stepwiseTouchStartDist = Math.sqrt(dx * dx + dy * dy);
      stepwiseTouchStartZoom = stepwiseZoom;
    }
  }, { passive: true });

  stepwiseCanvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (e.touches.length === 1 && stepwiseIsPanning) {
      const dx = e.touches[0].clientX - stepwiseLastPanX;
      const dy = e.touches[0].clientY - stepwiseLastPanY;
      stepwisePanX += dx / stepwiseZoom;
      stepwisePanY += dy / stepwiseZoom;
      stepwiseLastPanX = e.touches[0].clientX;
      stepwiseLastPanY = e.touches[0].clientY;
      renderStepwiseTemb();
    } else if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (stepwiseTouchStartDist > 0) {
        stepwiseZoom = Math.max(0.02, Math.min(50, stepwiseTouchStartZoom * (dist / stepwiseTouchStartDist)));
        renderStepwiseTemb();
      }
    }
  }, { passive: false });

  stepwiseCanvas.addEventListener('touchend', () => {
    stepwiseIsPanning = false;
    stepwiseTouchStartDist = 0;
  }, { passive: true });

  // Aztec canvas click and pan/zoom
  aztecCanvas.addEventListener('click', handleAztecCanvasClick);

  aztecCanvas.addEventListener('mousedown', (e) => {
    aztecIsPanning = true;
    aztecDidPan = false;
    aztecLastPanX = e.clientX;
    aztecLastPanY = e.clientY;
    aztecCanvas.style.cursor = 'grabbing';
  });

  aztecCanvas.addEventListener('mousemove', (e) => {
    if (!aztecIsPanning) return;
    const dx = e.clientX - aztecLastPanX;
    const dy = e.clientY - aztecLastPanY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      aztecDidPan = true;
    }
    aztecPanX += dx / aztecZoom;
    aztecPanY += dy / aztecZoom;
    aztecLastPanX = e.clientX;
    aztecLastPanY = e.clientY;
    renderAztecGraph();
  });

  aztecCanvas.addEventListener('mouseup', () => {
    aztecIsPanning = false;
    aztecCanvas.style.cursor = 'grab';
  });

  aztecCanvas.addEventListener('mouseleave', () => {
    aztecIsPanning = false;
    aztecCanvas.style.cursor = 'grab';
  });

  aztecCanvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.9 : 1.1;
    aztecZoom = Math.max(0.02, Math.min(50, aztecZoom * factor));
    renderAztecGraph();
  }, { passive: false });

  // Aztec canvas touch handlers for iOS
  let aztecTouchStartDist = 0;
  let aztecTouchStartZoom = 1;
  aztecCanvas.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      aztecIsPanning = true;
      aztecDidPan = false;
      aztecLastPanX = e.touches[0].clientX;
      aztecLastPanY = e.touches[0].clientY;
    } else if (e.touches.length === 2) {
      aztecIsPanning = false;
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      aztecTouchStartDist = Math.sqrt(dx * dx + dy * dy);
      aztecTouchStartZoom = aztecZoom;
    }
  }, { passive: true });

  aztecCanvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (e.touches.length === 1 && aztecIsPanning) {
      const dx = e.touches[0].clientX - aztecLastPanX;
      const dy = e.touches[0].clientY - aztecLastPanY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) aztecDidPan = true;
      aztecPanX += dx / aztecZoom;
      aztecPanY += dy / aztecZoom;
      aztecLastPanX = e.touches[0].clientX;
      aztecLastPanY = e.touches[0].clientY;
      renderAztecGraph();
    } else if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (aztecTouchStartDist > 0) {
        aztecZoom = Math.max(0.02, Math.min(50, aztecTouchStartZoom * (dist / aztecTouchStartDist)));
        renderAztecGraph();
      }
    }
  }, { passive: false });

  aztecCanvas.addEventListener('touchend', () => {
    aztecIsPanning = false;
    aztecTouchStartDist = 0;
  }, { passive: true });

  // ========== EXPORT FUNCTIONS ==========

  // Generate export filename with n and weight parameters
  function generateExportFilename(extension) {
    const n = parseInt(document.getElementById('n-input').value) || 6;
    const weightPreset = document.getElementById('weight-preset-select').value || 'unknown';

    let weightStr = weightPreset;
    if (weightPreset === 'random-iid') {
      const distType = document.getElementById('iid-distribution-select').value;
      if (distType === 'uniform') {
        const a = document.getElementById('iid-min').value;
        const b = document.getElementById('iid-max').value;
        weightStr = `iid-uniform-${a}-${b}`;
      } else if (distType === 'bernoulli') {
        const p = document.getElementById('iid-bernoulli-p').value;
        const v1 = document.getElementById('iid-bernoulli-v1').value;
        const v2 = document.getElementById('iid-bernoulli-v2').value;
        weightStr = `iid-bernoulli-${p}-${v1}-${v2}`;
      } else if (distType === 'exponential') {
        weightStr = `iid-exp1`;
      } else if (distType === 'pareto') {
        const alpha = document.getElementById('iid-pareto-alpha').value;
        const xmin = document.getElementById('iid-pareto-xmin').value;
        weightStr = `iid-pareto-${alpha}-${xmin}`;
      } else if (distType === 'geometric') {
        const p = document.getElementById('iid-geom-p').value;
        weightStr = `iid-geom-${p}`;
      }
    } else if (weightPreset === 'random-gamma') {
      const alpha = document.getElementById('gamma-alpha').value;
      const beta = document.getElementById('gamma-beta').value;
      weightStr = `gamma-${alpha}-${beta}`;
    } else if (weightPreset === 'gamma-periodic-2x2') {
      const seed = document.getElementById('gamma-periodic-seed').value;
      weightStr = `gamma-periodic-2x2-seed-${seed}`;
    } else if (weightPreset === 'random-layered') {
      const regime = document.querySelector('input[name="layered-regime"]:checked');
      const regimeNum = regime ? regime.value : '?';
      weightStr = `layered-${regimeNum}`;
    } else if (weightPreset === 'periodic') {
      const k = document.getElementById('periodic-k').value;
      const l = document.getElementById('periodic-l').value;
      weightStr = `periodic-${k}x${l}`;
    } else if (weightPreset === 'all-ones') {
      weightStr = 'ones';
    }

    return `t-embedding-n${n}-${weightStr}.${extension}`;
  }

  // Generate SVG from T-embedding data (respects current 2D controls)
  function generateSVG() {
    const n = parseInt(document.getElementById('n-input').value) || 6;
    const finalK = Math.max(0, n - 2);

    // Read current 2D overlay controls
    const showOrigami = document.getElementById('show-origami-chk').checked;
    const showCheckerboard = document.getElementById('show-checkerboard-chk').checked;
    const showDualGraph = document.getElementById('show-dual-graph-chk').checked;

    if (!wasmReady || !getTembeddingLevelJSON) {
      return null;
    }

    // Get T-embedding data
    let data;
    try {
      data = getParsedTembLevel(finalK);
    } catch (e) {
      return null;
    }

    if (!data.vertices || data.vertices.length === 0) {
      return null;
    }

    // Compute bounds
    let minRe = Infinity, maxRe = -Infinity;
    let minIm = Infinity, maxIm = -Infinity;
    for (const v of data.vertices) {
      minRe = Math.min(minRe, v.re);
      maxRe = Math.max(maxRe, v.re);
      minIm = Math.min(minIm, v.im);
      maxIm = Math.max(maxIm, v.im);
    }

    // SVG dimensions and padding
    const padding = 40;
    const svgWidth = 800;
    const rangeRe = maxRe - minRe || 1;
    const rangeIm = maxIm - minIm || 1;
    const scale = (svgWidth - 2 * padding) / Math.max(rangeRe, rangeIm);
    const svgHeight = rangeIm * scale + 2 * padding;

    const centerX = svgWidth / 2;
    const centerY = svgHeight / 2;
    const centerRe = (minRe + maxRe) / 2;
    const centerIm = (minIm + maxIm) / 2;

    // Get size controls
    const edgeThicknessControl = parseFloat(document.getElementById('main-2d-edge-thickness').value) || 1.5;
    const vertexSizeControl = parseFloat(document.getElementById('main-2d-vertex-size').value) || 1.5;
    const uniformEdgeWidth = Math.max(edgeThicknessControl, scale / 300 * edgeThicknessControl);
    const radius = Math.max(vertexSizeControl, scale / 800 * vertexSizeControl);

    // Build vertex map
    const vertexMap = new Map();
    for (const v of data.vertices) {
      vertexMap.set(`${v.i},${v.j}`, v);
    }
    const k = data.k;

    // SVG elements array
    const svgElements = [];

    // Helper to get screen coordinates
    function toScreen(re, im) {
      const x = centerX + (re - centerRe) * scale;
      const y = centerY - (im - centerIm) * scale;  // Flip Y for SVG
      return { x, y };
    }

    // Helper to add edge line
    function addEdge(i1, j1, i2, j2, color, width) {
      const v1 = vertexMap.get(`${i1},${j1}`);
      const v2 = vertexMap.get(`${i2},${j2}`);
      if (v1 && v2) {
        const p1 = toScreen(v1.re, v1.im);
        const p2 = toScreen(v2.re, v2.im);
        svgElements.push(`<line x1="${p1.x.toFixed(2)}" y1="${p1.y.toFixed(2)}" x2="${p2.x.toFixed(2)}" y2="${p2.y.toFixed(2)}" stroke="${color}" stroke-width="${width.toFixed(2)}" stroke-linecap="round"/>`);
      }
    }

    // Draw T-embedding edges (in #333)
    const tembColor = '#333333';

    // 1. Interior edges
    for (const v of data.vertices) {
      const i = v.i, j = v.j;
      const absSum = Math.abs(i) + Math.abs(j);
      if (vertexMap.has(`${i+1},${j}`)) {
        const nAbsSum = Math.abs(i+1) + Math.abs(j);
        if (absSum <= k && nAbsSum <= k) {
          addEdge(i, j, i+1, j, tembColor, uniformEdgeWidth);
        }
      }
      if (vertexMap.has(`${i},${j+1}`)) {
        const nAbsSum = Math.abs(i) + Math.abs(j+1);
        if (absSum <= k && nAbsSum <= k) {
          addEdge(i, j, i, j+1, tembColor, uniformEdgeWidth);
        }
      }
    }

    // 2. Boundary rhombus
    addEdge(k+1, 0, 0, k+1, tembColor, uniformEdgeWidth);
    addEdge(0, k+1, -(k+1), 0, tembColor, uniformEdgeWidth);
    addEdge(-(k+1), 0, 0, -(k+1), tembColor, uniformEdgeWidth);
    addEdge(0, -(k+1), k+1, 0, tembColor, uniformEdgeWidth);

    // 3. External corners to alpha vertices
    addEdge(k+1, 0, k, 0, tembColor, uniformEdgeWidth);
    addEdge(-(k+1), 0, -k, 0, tembColor, uniformEdgeWidth);
    addEdge(0, k+1, 0, k, tembColor, uniformEdgeWidth);
    addEdge(0, -(k+1), 0, -k, tembColor, uniformEdgeWidth);

    // 4. Diagonal boundary edges
    for (let s = 0; s < k; s++) {
      addEdge(k-s, s, k-s-1, s+1, tembColor, uniformEdgeWidth);
      addEdge(-s, k-s, -(s+1), k-s-1, tembColor, uniformEdgeWidth);
      addEdge(-(k-s), -s, -(k-s-1), -(s+1), tembColor, uniformEdgeWidth);
      addEdge(s, -(k-s), s+1, -(k-s-1), tembColor, uniformEdgeWidth);
    }

    // Draw T-embedding vertices
    for (const v of data.vertices) {
      const p = toScreen(v.re, v.im);
      svgElements.push(`<circle cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="${radius.toFixed(2)}" fill="${tembColor}"/>`);
    }

    // Origami overlay (if enabled)
    if (showOrigami && getOrigamiLevelJSON) {
      let origamiData;
      try {
        origamiData = getParsedOrigamiLevel(finalK);
      } catch (e) {
        origamiData = null;
      }

      if (origamiData && origamiData.vertices && origamiData.vertices.length > 0) {
        const origamiVertexMap = new Map();
        for (const v of origamiData.vertices) {
          origamiVertexMap.set(`${v.i},${v.j}`, v);
        }

        const origamiColor = '#0066cc';
        const origamiEdgeWidth = uniformEdgeWidth * 0.8;
        const origamiRadius = radius * 0.8;

        // Helper for origami edges
        function addOrigamiEdge(i1, j1, i2, j2) {
          const v1 = origamiVertexMap.get(`${i1},${j1}`);
          const v2 = origamiVertexMap.get(`${i2},${j2}`);
          if (v1 && v2) {
            const p1 = toScreen(v1.re, v1.im);
            const p2 = toScreen(v2.re, v2.im);
            svgElements.push(`<line x1="${p1.x.toFixed(2)}" y1="${p1.y.toFixed(2)}" x2="${p2.x.toFixed(2)}" y2="${p2.y.toFixed(2)}" stroke="${origamiColor}" stroke-width="${origamiEdgeWidth.toFixed(2)}" stroke-linecap="round"/>`);
          }
        }

        // Interior edges
        for (const v of origamiData.vertices) {
          const i = v.i, j = v.j;
          const absSum = Math.abs(i) + Math.abs(j);
          if (origamiVertexMap.has(`${i+1},${j}`)) {
            const nAbsSum = Math.abs(i+1) + Math.abs(j);
            if (absSum <= k && nAbsSum <= k) {
              addOrigamiEdge(i, j, i+1, j);
            }
          }
          if (origamiVertexMap.has(`${i},${j+1}`)) {
            const nAbsSum = Math.abs(i) + Math.abs(j+1);
            if (absSum <= k && nAbsSum <= k) {
              addOrigamiEdge(i, j, i, j+1);
            }
          }
        }

        // Boundary rhombus
        addOrigamiEdge(k+1, 0, 0, k+1);
        addOrigamiEdge(0, k+1, -(k+1), 0);
        addOrigamiEdge(-(k+1), 0, 0, -(k+1));
        addOrigamiEdge(0, -(k+1), k+1, 0);

        // External corners to alpha
        addOrigamiEdge(k+1, 0, k, 0);
        addOrigamiEdge(-(k+1), 0, -k, 0);
        addOrigamiEdge(0, k+1, 0, k);
        addOrigamiEdge(0, -(k+1), 0, -k);

        // Diagonal boundary
        for (let s = 0; s < k; s++) {
          addOrigamiEdge(k-s, s, k-s-1, s+1);
          addOrigamiEdge(-s, k-s, -(s+1), k-s-1);
          addOrigamiEdge(-(k-s), -s, -(k-s-1), -(s+1));
          addOrigamiEdge(s, -(k-s), s+1, -(k-s-1));
        }

        // Origami vertices
        for (const v of origamiData.vertices) {
          const p = toScreen(v.re, v.im);
          svgElements.push(`<circle cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="${origamiRadius.toFixed(2)}" fill="${origamiColor}"/>`);
        }
      }
    }

    // Checkerboard overlay (if enabled) - draw first so it's behind everything
    // Use same logic as canvas rendering: black/white, only fill parity=1 faces
    if (showCheckerboard) {
      const checkerElements = [];
      const fillColor = 'rgba(0, 0, 0, 0.3)';
      const n = finalK + 2;  // n = k + 2

      const tips = {
        right: vertexMap.get(`${k+1},0`),
        left: vertexMap.get(`${-(k+1)},0`),
        top: vertexMap.get(`0,${k+1}`),
        bottom: vertexMap.get(`0,${-(k+1)}`)
      };

      // Interior faces: quadrilaterals and triangles
      const allFaces = [];
      for (let fi = -k; fi <= k; fi++) {
        for (let fj = -k; fj <= k; fj++) {
          const corners = [];
          const isInterior = [
            Math.abs(fi) + Math.abs(fj) <= k,
            Math.abs(fi+1) + Math.abs(fj) <= k,
            Math.abs(fi+1) + Math.abs(fj+1) <= k,
            Math.abs(fi) + Math.abs(fj+1) <= k
          ];
          const verts = [
            vertexMap.get(`${fi},${fj}`),
            vertexMap.get(`${fi+1},${fj}`),
            vertexMap.get(`${fi+1},${fj+1}`),
            vertexMap.get(`${fi},${fj+1}`)
          ];
          for (let i = 0; i < 4; i++) {
            if (isInterior[i] && verts[i]) corners.push(verts[i]);
          }
          if (corners.length >= 3) {
            allFaces.push({ corners, parity: (fi + fj + n) % 2 });
          }
        }
      }

      // 4 boundary faces
      if (tips.right && tips.top) {
        const neCorners = [tips.right, tips.top];
        for (let s = 0; s <= k; s++) {
          const v = vertexMap.get(`${s},${k-s}`);
          if (v) neCorners.push(v);
        }
        allFaces.push({ corners: neCorners, parity: (k + n) % 2 });
      }
      if (tips.top && tips.left) {
        const nwCorners = [tips.top, tips.left];
        for (let s = 0; s <= k; s++) {
          const v = vertexMap.get(`${-k+s},${s}`);
          if (v) nwCorners.push(v);
        }
        allFaces.push({ corners: nwCorners, parity: (k + 1 + n) % 2 });
      }
      if (tips.left && tips.bottom) {
        const swCorners = [tips.left, tips.bottom];
        for (let s = 0; s <= k; s++) {
          const v = vertexMap.get(`${-s},${-k+s}`);
          if (v) swCorners.push(v);
        }
        allFaces.push({ corners: swCorners, parity: (k + n) % 2 });
      }
      if (tips.bottom && tips.right) {
        const seCorners = [tips.bottom, tips.right];
        for (let s = 0; s <= k; s++) {
          const v = vertexMap.get(`${k-s},${-s}`);
          if (v) seCorners.push(v);
        }
        allFaces.push({ corners: seCorners, parity: (k + 1 + n) % 2 });
      }

      // Draw faces with parity 1
      for (const face of allFaces) {
        if (face.parity === 1) {
          const points = face.corners.map(v => {
            const p = toScreen(v.re, v.im);
            return `${p.x.toFixed(2)},${p.y.toFixed(2)}`;
          }).join(' ');
          checkerElements.push(`<polygon points="${points}" fill="${fillColor}" stroke="none"/>`);
        }
      }

      // Insert at beginning so faces are behind edges
      svgElements.unshift(...checkerElements);
    }

    // Dual graph overlay
    // Use purple/magenta for dual graph to distinguish from blue origami
    const dualColor = '#8B008B';  // Dark magenta
    const dualVertexSizeVal = parseFloat(document.getElementById('dual-vertex-size').value) || 3;
    const dualEdgeThicknessVal = parseFloat(document.getElementById('dual-edge-thickness').value) || 1.5;
    const dualEdgeWidth = Math.max(dualEdgeThicknessVal, scale / 300 * dualEdgeThicknessVal);
    const dualVertexRadius = Math.max(dualVertexSizeVal, scale / 300 * dualVertexSizeVal);
    const useNaiveEmbedding = document.getElementById('dual-naive-chk').checked;

    // Compute dual embedding - either naive (incenter) or proper (reflection-based)
    let dualEmbedding;
    if (useNaiveEmbedding) {
      dualEmbedding = computeIncenterEmbedding(vertexMap, k);
    } else {
      // Default position: centroid of NE diagonal chain vertices T(k,0), T(k-1,1), ..., T(0,k)
      let defaultRe = 0, defaultIm = 0;
      let defaultCount = 0;
      for (let s = 0; s <= k; s++) {
        const v = vertexMap.get(`${k-s},${s}`);
        if (v) {
          defaultRe += v.re;
          defaultIm += v.im;
          defaultCount++;
        }
      }
      if (defaultCount > 0) {
        defaultRe /= defaultCount;
        defaultIm /= defaultCount;
      }
      // Offset from default position
      const offsetRe = parseFloat(document.getElementById('dual-start-re').value) || 0;
      const offsetIm = parseFloat(document.getElementById('dual-start-im').value) || 0;
      dualEmbedding = computeDualEmbedding(vertexMap, k, defaultRe + offsetRe, defaultIm + offsetIm);
    }

    // Draw dual graph (if enabled)
    if (showDualGraph && dualEmbedding) {
      // Build edge-to-face adjacency and draw dual edges
      const edgeToFaces = new Map();
      const addFaceToEdge = (i1, j1, i2, j2, faceKey) => {
        const v1 = `${i1},${j1}`, v2 = `${i2},${j2}`;
        const edgeKey = v1 < v2 ? `${v1}|${v2}` : `${v2}|${v1}`;
        if (!edgeToFaces.has(edgeKey)) edgeToFaces.set(edgeKey, []);
        edgeToFaces.get(edgeKey).push(faceKey);
      };

      // Register faces with edges (simplified - quads and triangles)
      for (const [faceKey, c] of dualEmbedding) {
        if (faceKey.startsWith('q:')) {
          const m = faceKey.match(/q:(-?\d+),(-?\d+)/);
          if (m) {
            const i = parseInt(m[1]), j = parseInt(m[2]);
            addFaceToEdge(i, j, i+1, j, faceKey);
            addFaceToEdge(i+1, j, i+1, j+1, faceKey);
            addFaceToEdge(i+1, j+1, i, j+1, faceKey);
            addFaceToEdge(i, j+1, i, j, faceKey);
          }
        } else if (faceKey.startsWith('t:')) {
          const m = faceKey.match(/t:(-?\d+),(-?\d+)/);
          if (m) {
            const fi = parseInt(m[1]), fj = parseInt(m[2]);
            const c00 = vertexMap.has(`${fi},${fj}`);
            const c10 = vertexMap.has(`${fi+1},${fj}`);
            const c11 = vertexMap.has(`${fi+1},${fj+1}`);
            const c01 = vertexMap.has(`${fi},${fj+1}`);
            if (c00 && c10) addFaceToEdge(fi, fj, fi+1, fj, faceKey);
            if (c10 && c11) addFaceToEdge(fi+1, fj, fi+1, fj+1, faceKey);
            if (c11 && c01) addFaceToEdge(fi+1, fj+1, fi, fj+1, faceKey);
            if (c01 && c00) addFaceToEdge(fi, fj+1, fi, fj, faceKey);
            if (c10 && c01 && (c00 !== c11)) addFaceToEdge(fi+1, fj, fi, fj+1, faceKey);
            if (c00 && c11 && (c10 !== c01)) addFaceToEdge(fi, fj, fi+1, fj+1, faceKey);
          }
        } else if (faceKey === 'b:NE') {
          // Interior diagonal chain: (k,0) -> (k-1,1) -> ... -> (0,k)
          for (let s = 0; s < k; s++) addFaceToEdge(k-s, s, k-s-1, s+1, faceKey);
          // Spoke edges to tips (shared with adjacent boundary polygons)
          addFaceToEdge(k+1, 0, k, 0, faceKey);  // rightTip to (k,0) - shared with b:SE
          addFaceToEdge(0, k+1, 0, k, faceKey);  // topTip to (0,k) - shared with b:NW
        } else if (faceKey === 'b:NW') {
          // Interior diagonal chain: (0,k) -> (-1,k-1) -> ... -> (-k,0)
          for (let s = 0; s < k; s++) addFaceToEdge(-s, k-s, -s-1, k-s-1, faceKey);
          // Spoke edges to tips (shared with adjacent boundary polygons)
          addFaceToEdge(0, k+1, 0, k, faceKey);  // topTip to (0,k) - shared with b:NE
          addFaceToEdge(-(k+1), 0, -k, 0, faceKey);  // leftTip to (-k,0) - shared with b:SW
        } else if (faceKey === 'b:SW') {
          // Interior diagonal chain: (-k,0) -> (-k+1,-1) -> ... -> (0,-k)
          for (let s = 0; s < k; s++) addFaceToEdge(-k+s, -s, -k+s+1, -s-1, faceKey);
          // Spoke edges to tips (shared with adjacent boundary polygons)
          addFaceToEdge(-(k+1), 0, -k, 0, faceKey);  // leftTip to (-k,0) - shared with b:NW
          addFaceToEdge(0, -(k+1), 0, -k, faceKey);  // bottomTip to (0,-k) - shared with b:SE
        } else if (faceKey === 'b:SE') {
          // Interior diagonal chain: (0,-k) -> (1,-k+1) -> ... -> (k,0)
          for (let s = 0; s < k; s++) addFaceToEdge(s, -k+s, s+1, -k+s+1, faceKey);
          // Spoke edges to tips (shared with adjacent boundary polygons)
          addFaceToEdge(0, -(k+1), 0, -k, faceKey);  // bottomTip to (0,-k) - shared with b:SW
          addFaceToEdge(k+1, 0, k, 0, faceKey);  // rightTip to (k,0) - shared with b:NE
        }
      }

      // Draw dual edges
      const drawnEdges = new Set();
      for (const [edgeKey, faces] of edgeToFaces) {
        if (faces.length === 2) {
          const [f1, f2] = faces;
          const dualEdgeId = [f1, f2].sort().join('|');
          if (!drawnEdges.has(dualEdgeId)) {
            const c1 = dualEmbedding.get(f1);
            const c2 = dualEmbedding.get(f2);
            if (c1 && c2) {
              const p1 = toScreen(c1.re, c1.im);
              const p2 = toScreen(c2.re, c2.im);
              svgElements.push(`<line x1="${p1.x.toFixed(2)}" y1="${p1.y.toFixed(2)}" x2="${p2.x.toFixed(2)}" y2="${p2.y.toFixed(2)}" stroke="${dualColor}" stroke-width="${dualEdgeWidth.toFixed(2)}" stroke-linecap="round"/>`);
              drawnEdges.add(dualEdgeId);
            }
          }
        }
      }

      // Draw dual vertices (regular ones first)
      for (const [faceKey, c] of dualEmbedding) {
        if (faceKey === 'b:NE') continue;  // Draw w₀ last if not naive
        const p = toScreen(c.re, c.im);
        svgElements.push(`<circle cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="${dualVertexRadius.toFixed(2)}" fill="${dualColor}"/>`);
      }

      // Draw w₀ (starting face b:NE) highlighted - only for proper embedding
      if (!useNaiveEmbedding) {
        const w0 = dualEmbedding.get('b:NE');
        if (w0) {
          const p = toScreen(w0.re, w0.im);
          const w0Radius = dualVertexRadius * 4;
          svgElements.push(`<circle cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="${w0Radius.toFixed(2)}" fill="#E57200" stroke="#000" stroke-width="2"/>`);
        }
      } else {
        // For naive, just draw b:NE as a regular vertex
        const w0 = dualEmbedding.get('b:NE');
        if (w0) {
          const p = toScreen(w0.re, w0.im);
          svgElements.push(`<circle cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="${dualVertexRadius.toFixed(2)}" fill="${dualColor}"/>`);
        }
      }

      // Circle patterns (if enabled and not naive)
      const showCirclePatterns = document.getElementById('circle-pattern-chk').checked;
      if (showCirclePatterns && !useNaiveEmbedding) {
        const circlePatterns = computeCirclePatterns(vertexMap, dualEmbedding, k);
        const circleWidth = parseFloat(document.getElementById('circle-line-width').value) || 1.5;
        const circleLineWidth = Math.max(circleWidth, scale / 300 * circleWidth);

        for (const [vertexKey, circleData] of circlePatterns) {
          const { center, radius } = circleData;
          const p = toScreen(center.re, center.im);
          const svgRadius = radius * scale;
          if (svgRadius > 1 && svgRadius < 2000) {
            svgElements.push(`<circle cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="${svgRadius.toFixed(2)}" fill="none" stroke="#DAA520" stroke-width="${circleLineWidth.toFixed(2)}" opacity="0.7"/>`);
          }
        }
      }

    }

    // Double dimer XOR on T-graph (if active)
    if (tembDoubleDimerActive && tembDoubleDimerConfig1.length > 0 && tembDoubleDimerConfig2.length > 0) {
      const N = currentSimulationN;

      // Offset to align domino coords with T-graph face indices
      // Found empirically: X=0, Y=-2 works for various n values
      const xOffset = 0;
      const yOffset = -2;

      // Map Aztec diamond vertex (unit square center) to T-graph face lower-left corner
      function aztecVertexToFace(vx, vy) {
        const i = Math.floor(Math.round(vx + xOffset) / 2);
        const j = Math.floor(Math.round(vy + yOffset) / 2);
        return `${i},${j}`;
      }

      // Extract the two unit square centers covered by a domino
      function dominoToFaces(d) {
        const faces = [];
        if (d.w > d.h) {
          const cy = d.y + d.h / 2;
          const cx1 = d.x + d.w / 4;
          const cx2 = d.x + 3 * d.w / 4;
          faces.push(aztecVertexToFace(cx1, cy));
          faces.push(aztecVertexToFace(cx2, cy));
        } else {
          const cx = d.x + d.w / 2;
          const cy1 = d.y + d.h / 4;
          const cy2 = d.y + 3 * d.h / 4;
          faces.push(aztecVertexToFace(cx, cy1));
          faces.push(aztecVertexToFace(cx, cy2));
        }
        return faces;
      }

      // Create domino key for edge identification
      function dominoKey(d) {
        return `${d.x},${d.y},${d.w},${d.h}`;
      }

      // Build domino (edge) sets for both configurations
      const dominoSet1 = new Map();
      const dominoSet2 = new Map();
      for (const d of tembDoubleDimerConfig1) {
        dominoSet1.set(dominoKey(d), d);
      }
      for (const d of tembDoubleDimerConfig2) {
        dominoSet2.set(dominoKey(d), d);
      }

      // Check view mode: single (config1 only) or double (XOR)
      const viewMode = document.getElementById('dd-view-mode')?.value || 'double';
      let dominosToDraw;

      let doubleDominoes = [];  // edges appearing in both configs
      if (viewMode === 'single') {
        dominosToDraw = tembDoubleDimerConfig1;
      } else {
        // XOR: dominoes in exactly one configuration (symmetric difference)
        const xorDominoes = [];
        for (const [key, d] of dominoSet1) {
          if (dominoSet2.has(key)) {
            doubleDominoes.push(d);  // in both configs
          } else {
            xorDominoes.push(d);
          }
        }
        for (const [key, d] of dominoSet2) {
          if (!dominoSet1.has(key)) {
            xorDominoes.push(d);
          }
        }
        dominosToDraw = xorDominoes;
      }

      // Get face center from dual embedding
      // faceKey is "i,j" but dualEmbedding uses "q:i,j" for quads
      function getFaceCenter(faceKey) {
        return dualEmbedding.get(`q:${faceKey}`) || null;
      }

      // Get DD thickness
      const ddInput = document.getElementById('dd-edge-thickness');
      const ddThickness = ddInput ? parseFloat(ddInput.value) || 2 : 2;

      // Draw each XOR domino as a line between its two face barycenters
      for (const d of dominosToDraw) {
        const faces = dominoToFaces(d);
        if (faces.length !== 2) continue;

        const bary1 = getFaceCenter(faces[0]);
        const bary2 = getFaceCenter(faces[1]);
        if (!bary1 || !bary2) continue;

        const p1 = toScreen(bary1.re, bary1.im);
        const p2 = toScreen(bary2.re, bary2.im);

        svgElements.push(`<line x1="${p1.x.toFixed(2)}" y1="${p1.y.toFixed(2)}" x2="${p2.x.toFixed(2)}" y2="${p2.y.toFixed(2)}" stroke="#cc0000" stroke-width="${ddThickness}" stroke-linecap="round"/>`);
      }

      // Draw double edges (edges in both configs) in purple
      for (const d of doubleDominoes) {
        const faces = dominoToFaces(d);
        if (faces.length !== 2) continue;

        const bary1 = getFaceCenter(faces[0]);
        const bary2 = getFaceCenter(faces[1]);
        if (!bary1 || !bary2) continue;

        const p1 = toScreen(bary1.re, bary1.im);
        const p2 = toScreen(bary2.re, bary2.im);

        svgElements.push(`<line x1="${p1.x.toFixed(2)}" y1="${p1.y.toFixed(2)}" x2="${p2.x.toFixed(2)}" y2="${p2.y.toFixed(2)}" stroke="#8B008B" stroke-width="${ddThickness}" stroke-linecap="round"/>`);
      }
    }

    // Build SVG string
    const svgString = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${svgWidth}" height="${svgHeight.toFixed(0)}" viewBox="0 0 ${svgWidth} ${svgHeight.toFixed(0)}">
  <rect width="100%" height="100%" fill="white"/>
  ${svgElements.join('\n  ')}
</svg>`;

    return svgString;
  }

  // Export PDF (via SVG - vector quality, respects 2D controls)
  async function exportPdf() {
    const svgString = generateSVG();

    if (!svgString) {
      alert('No T-embedding data to export. Please compute a T-embedding first.');
      return;
    }

    try {
      // Load jspdf and svg2pdf.js dynamically if needed
      const loadScript = (src) => new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      });

      if (!window.jspdf) {
        await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
      }
      if (!window.svg2pdfLoaded) {
        await loadScript('/js/svg2pdf.umd.min.js');
        window.svg2pdfLoaded = true;
      }

      // Parse SVG
      const parser = new DOMParser();
      const svgElement = parser.parseFromString(svgString, 'image/svg+xml').documentElement;
      const width = parseFloat(svgElement.getAttribute('width'));
      const height = parseFloat(svgElement.getAttribute('height'));

      // Create PDF
      const { jsPDF } = window.jspdf;
      const orientation = width > height ? 'landscape' : 'portrait';
      const pdf = new jsPDF({ orientation, unit: 'pt', format: [width, height] });

      // Render SVG to PDF
      await pdf.svg(svgElement, { x: 0, y: 0, width, height });
      pdf.save(generateExportFilename('pdf'));
    } catch (e) {
      console.error('PDF export error:', e);
      alert('PDF export failed: ' + e.message);
    }
  }

  // Export PNG (canvas capture)
  function exportPng() {
    const quality = parseInt(document.getElementById('png-quality-slider').value) || 85;
    // Map quality 1-100 to scale factor 0.5-4.0
    const scale = 0.5 + (quality / 100) * 3.5;

    // Get the currently visible canvas
    const sourceCanvas = mainViewIs3D
      ? document.getElementById('main-temb-3d-canvas')
      : document.getElementById('main-temb-2d-canvas');

    if (!sourceCanvas) return;

    const rect = sourceCanvas.getBoundingClientRect();

    // Create export canvas at scaled resolution
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = rect.width * scale;
    exportCanvas.height = rect.height * scale;
    const exportCtx = exportCanvas.getContext('2d');

    // Draw white background
    exportCtx.fillStyle = '#ffffff';
    exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    // Draw the source canvas scaled
    exportCtx.drawImage(sourceCanvas, 0, 0, exportCanvas.width, exportCanvas.height);

    // Download
    const link = document.createElement('a');
    link.download = generateExportFilename('png');
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  }

  // Export OBJ (3D model with all faces, double-sided)
  function exportOBJ() {
    const n = parseInt(document.getElementById('n-input').value) || 6;
    const finalK = Math.max(0, n - 2);

    if (!wasmReady || !getTembeddingLevelJSON || !getOrigamiLevelJSON) {
      alert('WASM not ready. Please wait and try again.');
      return;
    }

    // Get T-embedding data
    let tembData;
    try {
      tembData = getParsedTembLevel(finalK);
    } catch (e) {
      alert('Error parsing T-embedding data');
      return;
    }

    // Get origami data
    let origamiData;
    try {
      origamiData = getParsedOrigamiLevel(finalK);
    } catch (e) {
      alert('Error parsing origami data');
      return;
    }

    if (!tembData.vertices || !origamiData.vertices || tembData.vertices.length === 0) {
      alert('No data to export. Please compute a T-embedding first.');
      return;
    }

    const k = tembData.k;

    // Build vertex maps
    const tembMap = new Map();
    for (const v of tembData.vertices) {
      tembMap.set(`${v.i},${v.j}`, v);
    }
    const origamiMap = new Map();
    for (const v of origamiData.vertices) {
      origamiMap.set(`${v.i},${v.j}`, v);
    }

    // Build 3D points: x = T.re, y = T.im, z = O.re
    const points3D = [];
    const vertexIndex = new Map(); // key -> 1-based index for OBJ
    let idx = 1;

    for (const v of tembData.vertices) {
      const key = `${v.i},${v.j}`;
      const origV = origamiMap.get(key);
      if (origV) {
        points3D.push({
          i: v.i, j: v.j,
          x: v.re,
          y: v.im,
          z: origV.re
        });
        vertexIndex.set(key, idx++);
      }
    }

    if (points3D.length === 0) {
      alert('No matching vertices between T-embedding and origami.');
      return;
    }

    // Build ALL faces
    const faces = [];

    // Helper to add a face if all vertices exist
    function tryAddFace(keys) {
      if (keys.every(k => vertexIndex.has(k))) {
        faces.push(keys.map(k => vertexIndex.get(k)));
      }
    }

    // 1. Interior quadrilateral faces
    for (let i = -k; i < k; i++) {
      for (let j = -k; j < k; j++) {
        // Standard quad: (i,j), (i+1,j), (i+1,j+1), (i,j+1)
        tryAddFace([`${i},${j}`, `${i+1},${j}`, `${i+1},${j+1}`, `${i},${j+1}`]);
      }
    }

    // 2. Boundary triangular faces - fan from external corners to diagonal
    // Right side
    for (let s = 0; s < k; s++) {
      tryAddFace([`${k+1},0`, `${k-s},${s}`, `${k-s-1},${s+1}`]);
    }
    tryAddFace([`${k+1},0`, `0,${k}`, `0,${k+1}`]);

    // Top side
    for (let s = 0; s < k; s++) {
      tryAddFace([`0,${k+1}`, `${-s},${k-s}`, `${-(s+1)},${k-s-1}`]);
    }
    tryAddFace([`0,${k+1}`, `${-k},0`, `${-(k+1)},0`]);

    // Left side
    for (let s = 0; s < k; s++) {
      tryAddFace([`${-(k+1)},0`, `${-(k-s)},${-s}`, `${-(k-s-1)},${-(s+1)}`]);
    }
    tryAddFace([`${-(k+1)},0`, `0,${-k}`, `0,${-(k+1)}`]);

    // Bottom side
    for (let s = 0; s < k; s++) {
      tryAddFace([`0,${-(k+1)}`, `${s},${-(k-s)}`, `${s+1},${-(k-s-1)}`]);
    }
    tryAddFace([`0,${-(k+1)}`, `${k},0`, `${k+1},0`]);

    // 3. Beta-beta-inner triangles
    for (let s = 1; s < k; s++) {
      tryAddFace([`${k-s-1},${s}`, `${k-s},${s}`, `${k-s-1},${s+1}`]);
    }
    for (let s = 1; s < k; s++) {
      tryAddFace([`${-s},${k-s-1}`, `${-s},${k-s}`, `${-(s+1)},${k-s-1}`]);
    }
    for (let s = 1; s < k; s++) {
      tryAddFace([`${-(k-s-1)},${-s}`, `${-(k-s)},${-s}`, `${-(k-s-1)},${-(s+1)}`]);
    }
    for (let s = 1; s < k; s++) {
      tryAddFace([`${s},${-(k-s-1)}`, `${s},${-(k-s)}`, `${s+1},${-(k-s-1)}`]);
    }

    // 4. Alpha-beta-inner triangles
    tryAddFace([`${k-1},0`, `${k},0`, `${k-1},1`]);
    tryAddFace([`0,${k-1}`, `0,${k}`, `-1,${k-1}`]);
    tryAddFace([`${-k+1},0`, `${-k},0`, `${-k+1},-1`]);
    tryAddFace([`0,${-k+1}`, `0,${-k}`, `1,${-k+1}`]);

    // Find min Z for base level
    let minZ = Infinity;
    for (const p of points3D) {
      minZ = Math.min(minZ, p.z);
    }
    const baseZ = minZ - 0.2;  // 0.2 below minimum surface for base thickness

    // External corner keys and their surface indices
    const extCornerKeys = [`${k+1},0`, `0,${k+1}`, `${-(k+1)},0`, `0,${-(k+1)}`];
    const extCornerSurfIdx = extCornerKeys.map(key => vertexIndex.get(key));
    const extCornerPoints = extCornerSurfIdx.map(idx => points3D[idx - 1]);

    // Generate OBJ string
    let obj = '# T-embedding 3D surface (solid for 3D printing)\n';
    obj += `# n=${n}, k=${k}\n`;
    obj += `# Surface vertices: ${points3D.length}\n\n`;

    // Surface vertices (swap y and z for standard 3D orientation: x=right, y=up, z=forward)
    for (const p of points3D) {
      obj += `v ${p.x.toFixed(6)} ${p.z.toFixed(6)} ${p.y.toFixed(6)}\n`;
    }

    // Add 4 base corner vertices (below external corners)
    const baseCornerStart = points3D.length + 1;
    for (const p of extCornerPoints) {
      obj += `v ${p.x.toFixed(6)} ${baseZ.toFixed(6)} ${p.y.toFixed(6)}\n`;
    }
    // Add base center vertex
    const baseCenterIdx = baseCornerStart + 4;
    obj += `v 0.000000 ${baseZ.toFixed(6)} 0.000000\n`;
    obj += '\n';

    // Surface faces (top)
    obj += '# Surface faces\n';
    for (const indices of faces) {
      obj += `f ${indices.join(' ')}\n`;
    }
    obj += '\n';

    // Side walls - 4 trapezoid quads connecting external corners to base corners
    obj += '# Side walls (4 trapezoids)\n';
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4;
      const top1 = extCornerSurfIdx[i];
      const top2 = extCornerSurfIdx[next];
      const bot1 = baseCornerStart + i;
      const bot2 = baseCornerStart + next;
      // Quad: top1 -> top2 -> bot2 -> bot1
      obj += `f ${top1} ${top2} ${bot2} ${bot1}\n`;
    }
    obj += '\n';

    // Base face (rhombus with 4 corners, triangulated from center)
    obj += '# Base\n';
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4;
      const v1 = baseCornerStart + i;
      const v2 = baseCornerStart + next;
      obj += `f ${baseCenterIdx} ${v1} ${v2}\n`;
    }

    // Download
    const blob = new Blob([obj], { type: 'text/plain' });
    const link = document.createElement('a');
    link.download = generateExportFilename('obj');
    link.href = URL.createObjectURL(blob);
    link.click();
    URL.revokeObjectURL(link.href);
  }

  // Export GIF (animated T-embeddings for n=1..maxN)
  async function exportGif() {
    if (!wasmReady) {
      alert('WASM not ready. Please wait and try again.');
      return;
    }

    const minN = Math.max(1, parseInt(document.getElementById('gif-min-n').value) || 1);
    const maxN = parseInt(document.getElementById('gif-max-n').value) || 50;
    if (maxN < minN || maxN > 100) {
      alert('Please enter valid n range (min < max, max <= 100).');
      return;
    }

    const gifBtn = document.getElementById('export-gif-btn');
    const progressEl = document.getElementById('gif-progress');

    // Disable button and show progress
    gifBtn.disabled = true;
    gifBtn.style.opacity = '0.6';
    progressEl.style.display = 'inline';
    progressEl.textContent = 'Loading GIF library...';

    // Get current display settings
    const showOrigami = document.getElementById('show-origami-chk').checked;
    const showCheckerboard = document.getElementById('show-checkerboard-chk').checked;
    const edgeThickness = parseFloat(document.getElementById('main-2d-edge-thickness').value) || 1.5;
    const vertexSize = parseFloat(document.getElementById('main-2d-vertex-size').value) || 1.5;
    const skipCount = Math.max(1, parseInt(document.getElementById('gif-skip').value) || 1);
    const showNLabel = document.getElementById('gif-show-n').checked;

    try {
      // Load gif.js dynamically
      if (!window.GIF) {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = '/js/gif.js';
          script.onload = resolve;
          script.onerror = reject;
          document.head.appendChild(script);
        });
      }

      // Create offscreen canvas (800x800 for good quality)
      const gifWidth = 800;
      const gifHeight = 800;
      const offCanvas = document.createElement('canvas');
      offCanvas.width = gifWidth;
      offCanvas.height = gifHeight;
      const offCtx = offCanvas.getContext('2d');

      // Initialize GIF encoder
      const gif = new GIF({
        workers: 2,
        quality: 2,
        width: gifWidth,
        height: gifHeight,
        workerScript: '/js/gif.worker.js'
      });

      // Save current state
      const savedN = currentSimulationN;

      // Calculate actual max n that will be rendered (accounting for skip)
      const actualMaxN = minN + Math.floor((maxN - minN) / skipCount) * skipCount;

      // IMPORTANT: Initialize graph ONCE for actualMaxN, apply weights, fold, then compute all levels
      // This ensures random weights are consistent across all frames
      progressEl.textContent = `Initializing for n=${actualMaxN}...`;
      await new Promise(r => setTimeout(r, 10));

      initAztecGraph(actualMaxN);
      applyMasterWeightsToGeometry(actualMaxN);
      clearTembLevels();
      clearParsedLevelCaches();

      // Run folding for non-uniform weights (once for the full graph)
      const preset = document.getElementById('weight-preset-select').value;
      if (preset !== 'all-ones' && preset !== 'uniform') {
        progressEl.textContent = `Folding...`;
        await new Promise(r => setTimeout(r, 10));
        while (canAztecStepDown()) {
          aztecGraphStepDown();
        }
        while (canAztecStepUp()) {
          aztecGraphStepUp();
        }
      }

      // Compute ALL T-embedding levels up to maxK = actualMaxN - 2
      progressEl.textContent = `Computing T-embedding levels...`;
      await new Promise(r => setTimeout(r, 10));
      const maxK = Math.max(0, actualMaxN - 2);
      for (let k = 0; k <= maxK; k++) {
        let ptr = getTembeddingLevelJSON(k);
        freeString(ptr);
      }

      // Now render frames for each requested n value
      for (let n = minN; n <= actualMaxN; n += skipCount) {
        progressEl.textContent = `Rendering n=${n}/${actualMaxN}...`;
        await new Promise(r => setTimeout(r, 10)); // Yield for UI update

        // Get T-embedding at level k = n - 2 (already computed)
        const frameK = Math.max(0, n - 2);

        // Render frame to offscreen canvas
        offCtx.fillStyle = '#fafafa';
        offCtx.fillRect(0, 0, gifWidth, gifHeight);

        // Get T-embedding data for this frame's level
        let ptr = getTembeddingLevelJSON(frameK);
        let json = Module.UTF8ToString(ptr);
        freeString(ptr);
        let data;
        try {
          data = JSON.parse(json);
        } catch (e) {
          continue;
        }

        if (!data.vertices || data.vertices.length === 0) continue;

        const k = data.k;

        // Build vertex map
        const vertexMap = new Map();
        for (const v of data.vertices) {
          vertexMap.set(`${v.i},${v.j}`, v);
        }

        // Compute bounds
        let minRe = Infinity, maxRe = -Infinity;
        let minIm = Infinity, maxIm = -Infinity;
        for (const v of data.vertices) {
          minRe = Math.min(minRe, v.re);
          maxRe = Math.max(maxRe, v.re);
          minIm = Math.min(minIm, v.im);
          maxIm = Math.max(maxIm, v.im);
        }

        const padding = 40;
        const rangeRe = maxRe - minRe || 1;
        const rangeIm = maxIm - minIm || 1;
        const scale = Math.min(
          (gifWidth - 2 * padding) / rangeRe,
          (gifHeight - 2 * padding) / rangeIm
        );

        const centerX = gifWidth / 2;
        const centerY = gifHeight / 2;
        const centerRe = (minRe + maxRe) / 2;
        const centerIm = (minIm + maxIm) / 2;

        // Transform: T-embedding coords -> canvas pixels
        function toCanvas(re, im) {
          return {
            x: centerX + (re - centerRe) * scale,
            y: centerY - (im - centerIm) * scale
          };
        }

        const uniformEdgeWidth = Math.max(edgeThickness, scale / 300 * edgeThickness);

        // Draw checkerboard if enabled (before edges so it's behind)
        if (showCheckerboard) {
          const fillColor = 'rgba(0, 0, 0, 0.3)';

          const tips = {
            right: vertexMap.get(`${k+1},0`),
            left: vertexMap.get(`${-(k+1)},0`),
            top: vertexMap.get(`0,${k+1}`),
            bottom: vertexMap.get(`0,${-(k+1)}`)
          };

          // Interior faces: quadrilaterals and triangles
          const allFaces = [];
          for (let fi = -k; fi <= k; fi++) {
            for (let fj = -k; fj <= k; fj++) {
              const corners = [];
              const isInterior = [
                Math.abs(fi) + Math.abs(fj) <= k,
                Math.abs(fi+1) + Math.abs(fj) <= k,
                Math.abs(fi+1) + Math.abs(fj+1) <= k,
                Math.abs(fi) + Math.abs(fj+1) <= k
              ];
              const verts = [
                vertexMap.get(`${fi},${fj}`),
                vertexMap.get(`${fi+1},${fj}`),
                vertexMap.get(`${fi+1},${fj+1}`),
                vertexMap.get(`${fi},${fj+1}`)
              ];
              for (let i = 0; i < 4; i++) {
                if (isInterior[i] && verts[i]) corners.push(verts[i]);
              }
              if (corners.length >= 3) {
                allFaces.push({
                  corners: corners,
                  parity: (fi + fj + n) % 2
                });
              }
            }
          }

          // 4 boundary faces: large polygons
          if (tips.right && tips.top) {
            const neCorners = [tips.right, tips.top];
            for (let s = 0; s <= k; s++) {
              const v = vertexMap.get(`${s},${k-s}`);
              if (v) neCorners.push(v);
            }
            allFaces.push({ corners: neCorners, parity: (k + n) % 2 });
          }

          if (tips.top && tips.left) {
            const nwCorners = [tips.top, tips.left];
            for (let s = 0; s <= k; s++) {
              const v = vertexMap.get(`${-k+s},${s}`);
              if (v) nwCorners.push(v);
            }
            allFaces.push({ corners: nwCorners, parity: (k + 1 + n) % 2 });
          }

          if (tips.left && tips.bottom) {
            const swCorners = [tips.left, tips.bottom];
            for (let s = 0; s <= k; s++) {
              const v = vertexMap.get(`${-s},${-k+s}`);
              if (v) swCorners.push(v);
            }
            allFaces.push({ corners: swCorners, parity: (k + n) % 2 });
          }

          if (tips.bottom && tips.right) {
            const seCorners = [tips.bottom, tips.right];
            for (let s = 0; s <= k; s++) {
              const v = vertexMap.get(`${k-s},${-s}`);
              if (v) seCorners.push(v);
            }
            allFaces.push({ corners: seCorners, parity: (k + 1 + n) % 2 });
          }

          // Draw all faces with parity 1
          for (const face of allFaces) {
            if (face.parity === 1) {
              const sc = face.corners.map(v => toCanvas(v.re, v.im));
              offCtx.fillStyle = fillColor;
              offCtx.beginPath();
              offCtx.moveTo(sc[0].x, sc[0].y);
              for (let i = 1; i < sc.length; i++) {
                offCtx.lineTo(sc[i].x, sc[i].y);
              }
              offCtx.closePath();
              offCtx.fill();
            }
          }
        }

        // Helper to draw edge
        function drawEdge(i1, j1, i2, j2, color) {
          const v1 = vertexMap.get(`${i1},${j1}`);
          const v2 = vertexMap.get(`${i2},${j2}`);
          if (v1 && v2) {
            const p1 = toCanvas(v1.re, v1.im);
            const p2 = toCanvas(v2.re, v2.im);
            offCtx.strokeStyle = color;
            offCtx.beginPath();
            offCtx.moveTo(p1.x, p1.y);
            offCtx.lineTo(p2.x, p2.y);
            offCtx.stroke();
          }
        }

        // Draw T-embedding edges
        offCtx.lineWidth = uniformEdgeWidth;
        for (const v of data.vertices) {
          const i = v.i, j = v.j;
          const absSum = Math.abs(i) + Math.abs(j);
          if (vertexMap.has(`${i+1},${j}`)) {
            const nAbsSum = Math.abs(i+1) + Math.abs(j);
            if (absSum <= k && nAbsSum <= k) drawEdge(i, j, i+1, j, '#333');
          }
          if (vertexMap.has(`${i},${j+1}`)) {
            const nAbsSum = Math.abs(i) + Math.abs(j+1);
            if (absSum <= k && nAbsSum <= k) drawEdge(i, j, i, j+1, '#333');
          }
        }

        // Boundary edges
        drawEdge(k+1, 0, 0, k+1, '#333');
        drawEdge(0, k+1, -(k+1), 0, '#333');
        drawEdge(-(k+1), 0, 0, -(k+1), '#333');
        drawEdge(0, -(k+1), k+1, 0, '#333');
        drawEdge(k+1, 0, k, 0, '#333');
        drawEdge(-(k+1), 0, -k, 0, '#333');
        drawEdge(0, k+1, 0, k, '#333');
        drawEdge(0, -(k+1), 0, -k, '#333');

        // Diagonal boundary edges
        for (let s = 0; s < k; s++) {
          drawEdge(k-s, s, k-s-1, s+1, '#333');
          drawEdge(-s, k-s, -(s+1), k-s-1, '#333');
          drawEdge(-(k-s), -s, -(k-s-1), -(s+1), '#333');
          drawEdge(s, -(k-s), s+1, -(k-s-1), '#333');
        }

        // Draw origami if enabled
        if (showOrigami && getOrigamiLevelJSON) {
          ptr = getOrigamiLevelJSON(frameK);
          json = Module.UTF8ToString(ptr);
          freeString(ptr);
          let origamiData;
          try { origamiData = JSON.parse(json); } catch (e) { origamiData = null; }

          if (origamiData && origamiData.vertices && origamiData.vertices.length > 0) {
            const origamiMap = new Map();
            for (const v of origamiData.vertices) {
              origamiMap.set(`${v.i},${v.j}`, v);
            }

            function drawOrigamiEdge(i1, j1, i2, j2) {
              const v1 = origamiMap.get(`${i1},${j1}`);
              const v2 = origamiMap.get(`${i2},${j2}`);
              if (v1 && v2) {
                const p1 = toCanvas(v1.re, v1.im);
                const p2 = toCanvas(v2.re, v2.im);
                offCtx.beginPath();
                offCtx.moveTo(p1.x, p1.y);
                offCtx.lineTo(p2.x, p2.y);
                offCtx.stroke();
              }
            }

            offCtx.strokeStyle = 'rgba(41, 98, 255, 0.5)';
            offCtx.lineWidth = uniformEdgeWidth * 0.7;
            for (const v of origamiData.vertices) {
              const i = v.i, j = v.j;
              const absSum = Math.abs(i) + Math.abs(j);
              if (origamiMap.has(`${i+1},${j}`)) {
                const nAbsSum = Math.abs(i+1) + Math.abs(j);
                if (absSum <= k && nAbsSum <= k) drawOrigamiEdge(i, j, i+1, j);
              }
              if (origamiMap.has(`${i},${j+1}`)) {
                const nAbsSum = Math.abs(i) + Math.abs(j+1);
                if (absSum <= k && nAbsSum <= k) drawOrigamiEdge(i, j, i, j+1);
              }
            }
          }
        }

        // Draw vertices
        offCtx.fillStyle = '#333';
        const radius = Math.max(vertexSize, scale / 800 * vertexSize);
        for (const v of data.vertices) {
          const p = toCanvas(v.re, v.im);
          offCtx.beginPath();
          offCtx.arc(p.x, p.y, radius, 0, 2 * Math.PI);
          offCtx.fill();
        }

        // Draw n label (if enabled)
        if (showNLabel) {
          offCtx.fillStyle = '#333';
          offCtx.font = 'bold 24px sans-serif';
          offCtx.textAlign = 'left';
          offCtx.fillText(`n = ${n}`, 20, 35);
        }

        // Add frame to GIF (700ms delay)
        gif.addFrame(offCtx, { copy: true, delay: 700 });
      }

      progressEl.textContent = 'Rendering GIF...';
      await new Promise(r => setTimeout(r, 10));

      // Render and download
      gif.on('finished', function(blob) {
        // Generate descriptive filename similar to other exports
        const weightPreset = document.getElementById('weight-preset-select').value || 'unknown';
        let weightStr = weightPreset;
        if (weightPreset === 'random-iid') {
          const distType = document.getElementById('iid-distribution-select').value;
          if (distType === 'uniform') {
            weightStr = `iid-uniform-${document.getElementById('iid-min').value}-${document.getElementById('iid-max').value}`;
          } else if (distType === 'bernoulli') {
            weightStr = `iid-bernoulli-${document.getElementById('iid-bernoulli-p').value}-${document.getElementById('iid-bernoulli-v1').value}-${document.getElementById('iid-bernoulli-v2').value}`;
          } else if (distType === 'exponential') {
            weightStr = `iid-exp1`;
          } else if (distType === 'pareto') {
            weightStr = `iid-pareto-${document.getElementById('iid-pareto-alpha').value}-${document.getElementById('iid-pareto-xmin').value}`;
          } else if (distType === 'geometric') {
            weightStr = `iid-geom-${document.getElementById('iid-geom-p').value}`;
          }
        } else if (weightPreset === 'random-gamma') {
          weightStr = `gamma-${document.getElementById('gamma-alpha').value}-${document.getElementById('gamma-beta').value}`;
        } else if (weightPreset === 'gamma-periodic-2x2') {
          weightStr = `gamma-periodic-2x2-seed-${document.getElementById('gamma-periodic-seed').value}`;
        } else if (weightPreset === 'random-layered') {
          const regime = document.querySelector('input[name="layered-regime"]:checked');
          weightStr = `layered-${regime ? regime.value : '?'}`;
        } else if (weightPreset === 'periodic') {
          weightStr = `periodic-${document.getElementById('periodic-k').value}x${document.getElementById('periodic-l').value}`;
        } else if (weightPreset === 'all-ones') {
          weightStr = 'uniform';
        }

        const link = document.createElement('a');
        link.download = `t-embedding-n${minN}-${actualMaxN}-${weightStr}.gif`;
        link.href = URL.createObjectURL(blob);
        link.click();
        URL.revokeObjectURL(link.href);

        // Restore state
        initAztecGraph(savedN);
        currentSimulationN = savedN;
        clearParsedLevelCaches();

        progressEl.style.display = 'none';
        gifBtn.disabled = false;
        gifBtn.style.opacity = '1';
      });

      gif.render();

    } catch (e) {
      console.error('GIF export error:', e);
      alert('GIF export failed: ' + e.message);
      progressEl.style.display = 'none';
      gifBtn.disabled = false;
      gifBtn.style.opacity = '1';
    }
  }

  // Export button event listeners
  document.getElementById('export-pdf-btn').addEventListener('click', exportPdf);
  document.getElementById('export-png-btn').addEventListener('click', exportPng);
  document.getElementById('export-obj-btn').addEventListener('click', exportOBJ);
  document.getElementById('export-gif-btn').addEventListener('click', exportGif);

  // PNG quality slider value display
  document.getElementById('png-quality-slider').addEventListener('input', (e) => {
    document.getElementById('png-quality-value').textContent = e.target.value;
  });

  // Copy to clipboard buttons
  function copyToClipboard(elementId, btn) {
    const el = document.getElementById(elementId);
    const text = el.textContent || el.innerText;
    navigator.clipboard.writeText(text).then(() => {
      const orig = btn.textContent;
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = orig; }, 1000);
    }).catch(err => {
      console.error('Copy failed:', err);
    });
  }

  document.getElementById('copy-face-weights-btn').addEventListener('click', function() {
    copyToClipboard('face-weights-output', this);
  });
  document.getElementById('copy-mathematica-btn').addEventListener('click', function() {
    copyToClipboard('mathematica-output', this);
  });

  // Recompute buttons
  document.getElementById('recompute-face-weights-btn').addEventListener('click', function() {
    updateFaceWeightsOutput();
    this.textContent = 'Done!';
    setTimeout(() => { this.textContent = 'Recompute'; }, 1000);
  });
  document.getElementById('recompute-mathematica-btn').addEventListener('click', function() {
    clearTembLevels();  // Clear T-embedding cache to force recomputation
    clearParsedLevelCaches();
    renderStepwiseTemb();  // Recompute T from stored face weights
    updateMathematicaOutput();
    updateVerifyOutput();
    this.textContent = 'Done!';
    setTimeout(() => { this.textContent = 'Recompute'; }, 1000);
  });

  // Resize handler
  window.addEventListener('resize', () => {
    renderStepwiseTemb();
    renderAztecGraph();
  });

  // ========== BENCHMARK FUNCTIONS ==========

  function fitPowerLaw(results) {
    // Linear regression on log-log scale: log(t) = log(c) + alpha * log(n)
    // Returns { alpha, c } where t(n) ~ c * n^alpha
    if (results.length < 2) return { alpha: 0, c: 0 };

    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    let count = 0;
    for (const r of results) {
      if (r.time <= 0) continue;
      const x = Math.log(r.n);
      const y = Math.log(r.time);
      sumX += x;
      sumY += y;
      sumXY += x * y;
      sumX2 += x * x;
      count++;
    }
    if (count < 2) return { alpha: 0, c: 0 };

    const alpha = (count * sumXY - sumX * sumY) / (count * sumX2 - sumX * sumX);
    const logC = (sumY - alpha * sumX) / count;
    const c = Math.exp(logC);
    return { alpha, c };
  }

  function plotBenchmarkResults(results, alpha, c) {
    const canvas = document.getElementById('benchmark-canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const padding = 50;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, W, H);

    if (results.length === 0) return;

    // Find ranges
    const nMin = 10, nMax = 40;
    const times = results.map(r => r.time).filter(t => t > 0);
    if (times.length === 0) return;
    const tMin = Math.min(...times) * 0.8;
    const tMax = Math.max(...times) * 1.2;

    // Log scale for y-axis
    const logTMin = Math.log10(Math.max(tMin, 1));
    const logTMax = Math.log10(tMax);

    // Map functions
    const mapX = n => padding + (n - nMin) / (nMax - nMin) * (W - 2 * padding);
    const mapY = t => H - padding - (Math.log10(Math.max(t, 1)) - logTMin) / (logTMax - logTMin) * (H - 2 * padding);

    // Draw axes
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padding, padding);
    ctx.lineTo(padding, H - padding);
    ctx.lineTo(W - padding, H - padding);
    ctx.stroke();

    // Axis labels
    ctx.fillStyle = '#333';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('n', W / 2, H - 10);
    ctx.save();
    ctx.translate(15, H / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('time (ns)', 0, 0);
    ctx.restore();

    // X-axis ticks
    for (let n = 10; n <= 40; n += 5) {
      const x = mapX(n);
      ctx.beginPath();
      ctx.moveTo(x, H - padding);
      ctx.lineTo(x, H - padding + 5);
      ctx.stroke();
      ctx.fillText(n.toString(), x, H - padding + 18);
    }

    // Y-axis ticks (log scale)
    ctx.textAlign = 'right';
    for (let logT = Math.ceil(logTMin); logT <= Math.floor(logTMax); logT++) {
      const t = Math.pow(10, logT);
      const y = mapY(t);
      if (y > padding && y < H - padding) {
        ctx.beginPath();
        ctx.moveTo(padding - 5, y);
        ctx.lineTo(padding, y);
        ctx.stroke();
        // Format nanoseconds: 1e9 ns = 1s, 1e6 ns = 1ms, 1e3 ns = 1μs
        let label;
        if (t >= 1e9) label = (t/1e9).toFixed(0) + 's';
        else if (t >= 1e6) label = (t/1e6).toFixed(0) + 'ms';
        else if (t >= 1e3) label = (t/1e3).toFixed(0) + 'μs';
        else label = t.toFixed(0) + 'ns';
        ctx.fillText(label, padding - 8, y + 4);
      }
    }

    // Draw fit line if we have alpha and c
    if (alpha && c && results.length >= 2) {
      ctx.strokeStyle = 'rgba(255, 0, 0, 0.5)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      for (let n = nMin; n <= nMax; n++) {
        const t = c * Math.pow(n, alpha);
        const x = mapX(n);
        const y = mapY(t);
        if (n === nMin) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Draw data points
    ctx.fillStyle = '#2196F3';
    for (const r of results) {
      if (r.time <= 0) continue;
      const x = mapX(r.n);
      const y = mapY(r.time);
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, 2 * Math.PI);
      ctx.fill();
    }
  }

  async function runBenchmark() {
    const btn = document.getElementById('benchmark-btn');
    const status = document.getElementById('benchmark-status');
    const resultsDiv = document.getElementById('benchmark-results');
    const fitDiv = document.getElementById('benchmark-fit');

    if (!wasmReady) {
      status.textContent = 'WASM not ready yet. Please wait...';
      return;
    }

    btn.disabled = true;
    resultsDiv.style.display = 'block';

    const results = [];

    try {
      for (let n = 10; n <= 40; n++) {
        status.textContent = `Running n=${n}...`;
        await delay(50);  // Yield to UI

        // Set n and run full computation
        document.getElementById('n-input').value = n;
        setN(n);

        // Generate graph with current weight selection
        generateAztecGraph(n);

        // Run all reduction steps
        while (canAztecStepDown()) {
          aztecGraphStepDown();
        }
        while (canAztecStepUp()) {
          aztecGraphStepUp();
        }

        // Get compute time in nanoseconds for more readable constant
        const timeMs = getComputeTimeMs();
        const timeNs = timeMs * 1e6;
        results.push({ n, time: timeNs });

        // Update plot
        const fit = fitPowerLaw(results);
        plotBenchmarkResults(results, fit.alpha, fit.c);
        fitDiv.textContent = results.length >= 3
          ? `Fit: t(n) = ${fit.c.toFixed(1)} ns * n^${fit.alpha.toFixed(2)} (${results.length} points)`
          : 'Collecting data...';
      }

      // Final fit
      const fit = fitPowerLaw(results);
      plotBenchmarkResults(results, fit.alpha, fit.c);
      fitDiv.textContent = `Fit: t(n) = ${fit.c.toFixed(1)} ns * n^${fit.alpha.toFixed(2)}`;
      status.textContent = 'Done!';
    } catch (err) {
      status.textContent = `Error: ${err.message}`;
      console.error('Benchmark error:', err);
    }

    btn.disabled = false;
  }

  const benchmarkBtn = document.getElementById('benchmark-btn');
  if (benchmarkBtn) {
    benchmarkBtn.addEventListener('click', runBenchmark);
  }

  // Initialize - load both WASM modules in parallel
  loadAllWasmModules();
})();
</script>
