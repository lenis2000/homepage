/**
 * Slide Engine 2 for Interactive Presentations
 *
 * Loaded by _layouts/slides.html for talks with `engine: 2` in the front matter.
 * Older talks stay on js/slide-engine.js, which this file was forked from.
 *
 * Features:
 * - Arrow key navigation
 * - Hash-based routing (#slide-N)
 * - Jump menu with slide thumbnails and search over titles and text (press G)
 * - Presenter view in a second window, in sync with the talk window (press S)
 * - Print view with every slide in its final build (?print), or with one page
 *   per build stage (?print=steps)
 * - Fullscreen toggle (press F)
 * - List of keys and hints (press ?)
 * - Build order overlay (press P) - shows all slides with fragments/simulations,
 *   and flags slides whose content overflows
 * - Simulation pause/resume on slide transitions
 * - Touch swipe support
 *
 * Usage:
 *   const engine = new SlideEngine();
 *   engine.init();
 */

class SlideEngine {
    constructor(options = {}) {
        this.options = {
            hashPrefix: '',           // e.g., 'slide-' for #slide-1
            showProgress: true,
            showNav: true,
            swipeThreshold: 50,
            duration: 0,              // planned length of the talk in minutes (presenter timer)
            ...options
        };

        this.slides = [];
        this.current = 0;
        this.currentFragment = 0;     // Current fragment index within slide
        this.currentSimStep = 0;      // Current simulation step within slide
        this.simulations = new Map(); // slideId -> array of {sim, step}
        this.slideHistory = new Map(); // slideId -> {fragment, simStep} - remembers state per slide
        this.jumpMenuOpen = false;
        this.buildOverlayOpen = false;
        this.helpOpen = false;
        this.touchStartX = 0;
        this.touchStartY = 0;
        this.mode = 'main';           // 'main' (talk window), 'presenter', 'mirror' or 'print'
        this.stateListeners = [];     // called after every change of slide or build step
        this.thumbnails = new Set();  // thumbnails kept at the size of their box
        this.staleThumbnails = new Set();   // slides left since their thumbnail was made
        this.printStageCopies = new Map();  // slide index -> frozen copies of its build stages
        this.printEntered = new Set();      // simulations entered by a build-stage pass
        this.pendingState = null;     // state to reach once the slide's simulations register
    }

    init() {
        // Gather all slides
        this.slides = Array.from(document.querySelectorAll('.slide'));
        if (this.slides.length === 0) {
            console.warn('SlideEngine: No slides found');
            return;
        }
        // Slides with data-appendix stand after the end of the talk: the counter, the
        // progress bar and the End key leave them out, the slide picker lists them
        this.talkLength = this.slides.filter(slide => !('appendix' in slide.dataset)).length;

        // Add accessibility attributes to slides
        this.slides.forEach((slide, index) => {
            slide.setAttribute('role', 'region');
            slide.setAttribute('aria-roledescription', 'slide');
            slide.setAttribute('aria-label', slide.dataset.title || `Slide ${index + 1}`);
            slide.setAttribute('aria-hidden', 'true');
        });

        const params = new URLSearchParams(window.location.search);
        this.mode = ['print', 'presenter', 'mirror'].find(mode => params.has(mode)) || 'main';
        if (this.mode === 'print') {
            this.initPrintView();
            return;
        }
        // A mirror is a frame of the presenter view: the slides alone, following the talk window
        const mirror = this.mode === 'mirror';
        if (mirror) {
            this.options.showProgress = false;
            this.options.showNav = false;
            // 0: the slide of the talk window; 1: the slide after it
            this.mirrorOffset = Number(params.get('offset')) || 0;
        }

        // Create live region for announcements
        this.liveRegion = document.createElement('div');
        this.liveRegion.setAttribute('role', 'status');
        this.liveRegion.setAttribute('aria-live', 'polite');
        this.liveRegion.setAttribute('aria-atomic', 'true');
        this.liveRegion.className = 'sr-only';
        document.body.appendChild(this.liveRegion);

        // Build UI components
        this.buildProgressBar();
        this.buildNavigation();
        if (!mirror) {
            this.buildJumpMenu();
            this.buildBuildOverlay();
            this.buildHelpOverlay();
        }

        // Bind events
        if (!mirror) {
            this.bindKeyboard();
            this.bindTouch();
        }
        if (this.mode === 'main') this.bindHashChange();
        this.bindClick();

        if (this.mode === 'presenter') {
            // The presenter window shows no slides of its own: it steers the talk window
            // and shows mirrors of it
            document.body.classList.add('slide-presenter-mode');
            this.presenter = new SlidePresenter(this);
        } else if (window.location.hash) {
            // Handle initial hash or show first slide
            this.handleHashChange();
        } else {
            this.goTo(0, { updateHash: true });
        }

        // Update UI
        this.updateProgress();
        this.updateCounter();

        this.bindPeers();

        // Prepare the thumbnails of the jump menu once the page has settled
        if (this.mode === 'main') {
            const prepare = () => setTimeout(() => this.fillJumpThumbnails(false), 1000);
            if (document.readyState === 'complete') prepare();
            else window.addEventListener('load', prepare);
        }
    }

    // Print view: all slides stacked in their final build, one per printed page.
    // With ?print=steps, every earlier build stage of a slide gets a page before it.
    initPrintView() {
        document.body.classList.add('slide-print');
        this.printStages = new URLSearchParams(window.location.search).get('print') === 'steps';
        this.slides.forEach(slide => {
            slide.classList.add('active');
            slide.setAttribute('aria-hidden', 'false');
            this.showFragmentsUpTo(slide, this.printStages ? 0 : Infinity);
        });
        this.buildPrintBar();
        if (this.printStages) {
            // Simulations register shortly after the page has loaded
            const build = () => setTimeout(() => this.buildPrintStages(), 500);
            if (document.readyState === 'complete') build();
            else window.addEventListener('load', build);
        }
    }

    // Toolbar of the print view (not printed): what is shown, and the print button
    buildPrintBar() {
        const bar = document.createElement('div');
        bar.className = 'slide-print-bar';
        const choice = (label, query, current) => current
            ? `<strong>${label}</strong>`
            : `<a href="${window.location.pathname}${query}">${label}</a>`;
        bar.innerHTML = `
            <span class="slide-print-count"></span>
            ${choice('All build stages', '?print=steps', this.printStages)}
            ${choice('Final builds only', '?print', !this.printStages)}
            <button type="button">Print or save as PDF</button>
            <span>In the print dialog, turn off "Headers and footers".</span>
        `;
        this.printButton = bar.querySelector('button');
        this.printButton.disabled = this.printStages;
        this.printButton.addEventListener('click', () => window.print());
        document.body.prepend(bar);
        this.printCount = bar.querySelector('.slide-print-count');
        this.updatePrintCount();
    }

    updatePrintCount() {
        const pages = this.slides.length + document.querySelectorAll('.slide-print-stage').length;
        this.printCount.textContent = this.printStages && !this.printStagesBuilt
            ? 'Preparing the build stages...'
            : `${pages} pages`;
    }

    buildPrintStages() {
        this.slides.forEach((_, index) => this.buildSlideStages(index));
        this.printStagesBuilt = true;
        this.printButton.disabled = false;
        this.updatePrintCount();
    }

    // Step a slide through its builds (fragments, then simulation steps) and put a frozen
    // copy of every stage but the last before the slide, which ends in its final build.
    // The steps run in one task, right after onSlideEnter, as when the engine restores a
    // slide on the way back: a simulation then draws each step without animating it.
    buildSlideStages(index) {
        const slide = this.slides[index];
        (this.printStageCopies.get(index) || []).forEach(copy => copy.remove());
        const copies = [];
        const sims = this.getSimsForSlide(slide.id);
        // Enter the slide as goTo does on a jump. A second pass first leaves it and
        // clears what the earlier pass drew, for the simulations that pass had entered;
        // this comes before the entry, which may draw the first build.
        sims.forEach(({ sim }) => {
            if (!this.printEntered.has(sim)) return;
            if (typeof sim.onSlideLeave === 'function') sim.onSlideLeave();
            if (typeof sim.pause === 'function') sim.pause();
            if (typeof sim.printReset === 'function') sim.printReset();
        });
        sims.forEach(({ sim }) => this.printEntered.add(sim));
        this.notifySlideEnter(slide.id);
        this.resetAllSimulations(slide.id);
        this.pauseAllSimulations(slide.id);
        // Counted after the entry, which may add fragments
        const fragments = this.getFragments(slide).length;
        const stages = fragments + this.getMaxSimStep(slide.id);
        for (let stage = 0; stage <= stages; stage++) {
            if (stage <= fragments) {
                this.showFragmentsUpTo(slide, stage);
            } else {
                this.stepPrintSimulations(sims, stage - fragments);
            }
            if (stage < stages) {
                const copy = this.createThumbnail(index, Math.min(stage, fragments));
                copy.className = 'slide-print-stage';
                this.scaleThumbnail(copy, 1);
                slide.before(copy);
                copies.push(copy);
            }
        }
        this.printStageCopies.set(index, copies);
    }

    // One simulation step outside nextSimStep (print view, late registration),
    // dispatched as nextSimStep does it
    stepPrintSimulations(sims, step) {
        sims.forEach(({ sim, step: registeredStep }) => {
            if (typeof sim.onStep === 'function') {
                sim.onStep(step);
            } else if (step === registeredStep && typeof sim.start === 'function') {
                sim.start();
            }
        });
    }

    // ==================== UI Building ====================

    buildProgressBar() {
        if (!this.options.showProgress) return;

        let progress = document.querySelector('.slide-progress');
        if (!progress) {
            progress = document.createElement('div');
            progress.className = 'slide-progress';
            progress.innerHTML = '<div class="slide-progress-bar"></div>';
            document.body.appendChild(progress);
        }
        this.progressBar = progress.querySelector('.slide-progress-bar');
    }

    buildNavigation() {
        if (!this.options.showNav) return;

        let nav = document.querySelector('.slide-nav');
        if (!nav) {
            nav = document.createElement('nav');
            nav.className = 'slide-nav';
            nav.setAttribute('aria-label', 'Slide navigation');
            document.body.appendChild(nav);
        }
        this.nav = nav;

        // Create dots container
        const dotsContainer = document.createElement('div');
        dotsContainer.className = 'slide-dots';

        // Create a dot for each slide
        this.slides.forEach((slide, index) => {
            const dot = document.createElement('div');
            dot.className = 'slide-dot';
            dot.setAttribute('role', 'button');
            dot.setAttribute('aria-label', `Go to slide ${index + 1}: ${slide.dataset.title || ''}`);
            dot.addEventListener('click', () => this.goTo(index));
            dotsContainer.appendChild(dot);
        });

        nav.appendChild(dotsContainer);

        // Add prev-slide button (direct slide skip)
        const prevSlideBtn = document.createElement('button');
        prevSlideBtn.className = 'slide-prev-direct';
        prevSlideBtn.setAttribute('aria-label', 'Previous slide');
        prevSlideBtn.innerHTML = '&#8676;'; // ⇤
        prevSlideBtn.addEventListener('click', () => this.goTo(this.current - 1));
        nav.appendChild(prevSlideBtn);

        // Add single-prev button (step, then slide - like arrow keys)
        const prevStepBtn = document.createElement('button');
        prevStepBtn.className = 'slide-prev-step';
        prevStepBtn.setAttribute('aria-label', 'Previous step');
        prevStepBtn.innerHTML = '&#9664;'; // ◀
        prevStepBtn.addEventListener('click', () => this.prev());
        nav.appendChild(prevStepBtn);

        // Add counter
        const counter = document.createElement('span');
        counter.className = 'slide-counter';
        counter.textContent = `1/${this.talkLength}`;
        nav.appendChild(counter);

        // Add single-next button (step, then slide - like arrow keys)
        const nextStepBtn = document.createElement('button');
        nextStepBtn.className = 'slide-next-step';
        nextStepBtn.setAttribute('aria-label', 'Next step');
        nextStepBtn.innerHTML = '&#9654;'; // ▶
        nextStepBtn.addEventListener('click', () => this.next());
        nav.appendChild(nextStepBtn);

        // Add next-slide button (direct slide skip)
        const nextSlideBtn = document.createElement('button');
        nextSlideBtn.className = 'slide-next-direct';
        nextSlideBtn.setAttribute('aria-label', 'Next slide');
        nextSlideBtn.innerHTML = '&#8677;'; // ⇥
        nextSlideBtn.addEventListener('click', () => this.goTo(this.current + 1));
        nav.appendChild(nextSlideBtn);

        // Add menu button
        const menuBtn = document.createElement('button');
        menuBtn.className = 'slide-menu';
        menuBtn.setAttribute('aria-label', 'Jump to slide');
        menuBtn.innerHTML = '&#9776;';
        menuBtn.addEventListener('click', () => this.toggleJumpMenu());
        nav.appendChild(menuBtn);

        // Add help button
        const helpBtn = document.createElement('button');
        helpBtn.className = 'slide-help-open';
        helpBtn.setAttribute('aria-label', 'Keys and hints');
        helpBtn.textContent = '?';
        helpBtn.addEventListener('click', () => this.toggleHelp());
        nav.appendChild(helpBtn);

        // Add print view button
        const printBtn = document.createElement('button');
        printBtn.className = 'slide-print-open';
        printBtn.setAttribute('aria-label', 'Print view');
        printBtn.title = 'Print view';
        printBtn.innerHTML = '&#9113;'; // ⎙
        printBtn.addEventListener('click', () => window.open(`${window.location.pathname}?print=steps`, '_blank'));
        nav.appendChild(printBtn);

        // Add presenter view button (talk window only)
        if (this.mode === 'main') {
            const presenterBtn = document.createElement('button');
            presenterBtn.className = 'slide-presenter-open';
            presenterBtn.setAttribute('aria-label', 'Open presenter view');
            presenterBtn.innerHTML = '&#9635;'; // ▣
            presenterBtn.addEventListener('click', () => this.openPresenter());
            nav.appendChild(presenterBtn);
        }

        // Add clock (minutes only, for speaker)
        const clock = document.createElement('span');
        clock.className = 'slide-clock';
        clock.textContent = String(new Date().getMinutes()).padStart(2, '0');
        nav.appendChild(clock);
        setInterval(() => {
            clock.textContent = String(new Date().getMinutes()).padStart(2, '0');
        }, 60000);

        this.dotsContainer = dotsContainer;
        this.counter = counter;
    }

    buildJumpMenu() {
        let menu = document.querySelector('.slide-jump-menu');
        if (!menu) {
            menu = document.createElement('div');
            menu.className = 'slide-jump-menu';
            menu.hidden = true;
            menu.tabIndex = -1; // a scrollable box would otherwise be a tab stop, also when closed
            document.body.appendChild(menu);
        }
        this.jumpMenu = menu;

        // Search input at top: slide number, title, or any text on a slide
        const inputWrapper = document.createElement('div');
        inputWrapper.className = 'slide-jump-input-wrapper';
        inputWrapper.innerHTML = `
            <label for="slide-jump-input">Find slide:</label>
            <input type="text" id="slide-jump-input" class="slide-jump-input" placeholder="title, text, or 1-${this.slides.length}" autocomplete="off" autocapitalize="off" spellcheck="false">
            <span class="slide-jump-status" role="status"></span>
        `;
        menu.appendChild(inputWrapper);

        this.jumpInput = inputWrapper.querySelector('input');
        this.jumpStatus = inputWrapper.querySelector('.slide-jump-status');
        this.jumpInput.addEventListener('input', () => this.updateJumpSearch());
        this.jumpInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const index = this.jumpMatches[this.jumpSelected];
                if (index !== undefined) {
                    this.goTo(index);
                    this.toggleJumpMenu(false);
                }
            } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                this.selectJumpMatch(this.jumpSelected + (e.key === 'ArrowDown' ? 1 : -1));
            } else if (e.key === 'Escape' || this.isJumpShortcut(e)) {
                e.preventDefault();
                this.toggleJumpMenu(false);
            }
            e.stopPropagation(); // Don't trigger slide navigation
        });

        // Grid container for slide items
        const grid = document.createElement('div');
        grid.className = 'slide-jump-grid';
        menu.appendChild(grid);
        this.jumpGrid = grid;

        // Populate with slide items
        this.jumpItems = this.slides.map((slide, index) => {
            const title = slide.dataset.title || `Slide ${index + 1}`;
            const item = document.createElement('div');
            item.className = /^Part [IVXLC\d]+\b/.test(title) ? 'slide-jump-item part-divider' : 'slide-jump-item';
            item.setAttribute('tabindex', '0');
            item.setAttribute('role', 'button');
            item.setAttribute('aria-label', `Go to slide ${index + 1}: ${title}`);
            item.innerHTML = `
                <div class="slide-jump-thumb"></div>
                <div class="slide-jump-number">${index + 1}</div>
                <div class="slide-jump-title">${title}</div>
                <div class="slide-jump-snippet" hidden></div>
            `;
            item.addEventListener('click', () => {
                this.goTo(index);
                this.toggleJumpMenu(false);
            });
            item.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    e.stopPropagation(); // Space would also advance the talk
                    this.goTo(index);
                    this.toggleJumpMenu(false);
                }
            });
            grid.appendChild(item);
            return item;
        });

        // Close on background click
        menu.addEventListener('click', (e) => {
            if (e.target === menu) {
                this.toggleJumpMenu(false);
            }
        });
        this.setJumpMenuTabbable(false);
    }

    // A closed menu is still laid out (see the CSS), so its controls leave the tab
    // order one by one; `inert` on the menu would restyle every thumbnail
    setJumpMenuTabbable(tabbable) {
        [this.jumpInput, ...this.jumpItems].forEach(control => {
            control.tabIndex = tabbable ? 0 : -1;
        });
    }

    // Keys and hints (press ?)
    buildHelpOverlay() {
        const sections = [
            ['Move', [
                ['→ ↓ Space PageDown', 'Next build step, then next slide'],
                ['← ↑ PageUp', 'Previous build step, then previous slide'],
                ['⌥→ ⌥←', 'Next or previous slide, at its first build'],
                ['Home ⌘←', 'First slide'],
                ['End ⌘→', 'Last slide (before any appendix)'],
                ['Swipe', 'Left for next, right for previous']
            ]],
            ['Slide picker', [
                ['G ⌘G', 'Open: thumbnails of all slides and a search field'],
                ['type', 'A slide number, a title, or any text on a slide; formulas by TeX source (n=17, beta=1, w_0)'],
                ['↑ ↓', 'Select among the matches; title matches come first'],
                ['Enter', 'Go to the selected slide'],
                ['Esc ⌘G', 'Close']
            ]],
            ['Views', [
                ['S', 'Presenter view in a second window: current and next slide, notes, timer. Keep it on the laptop; it steers the talk window.'],
                ['P', 'Build order of every slide, with a mark on slides whose content overflows'],
                ['F', 'Fullscreen'],
                ['?', 'This list'],
                ['Esc', 'Close any overlay']
            ]],
            ['Hints', [
                ['Print, PDF', '⎙ in the top bar opens the print view: one page per build stage of every slide, or final builds only. Its button prints or saves a PDF; turn off headers and footers in the dialog.'],
                ['⌘P', 'In the talk itself: prints the current slide'],
                ['Top bar', '⇤ ⇥ jump a slide, ◀ ▶ step, ☰ picker, ? this list, ⎙ print view, ▣ presenter view; the number at the right is the minute of the hour'],
                ['Timer', 'In the presenter view it starts when the talk leaves the first slide'],
                ['Reload', 'With the presenter view open, a reloaded talk window returns to its slide and build step']
            ]]
        ];

        const overlay = document.createElement('div');
        overlay.className = 'slide-help-overlay';
        overlay.hidden = true;
        overlay.innerHTML = `<div class="slide-help-content">
            <h2>Keys and hints <span>(press ? or Esc to close)</span></h2>
            <div class="slide-help-columns">${sections.map(([title, rows]) => `
                <section>
                    <h3>${title}</h3>
                    <dl>${rows.map(([keys, text]) => `<dt>${keys}</dt><dd>${text}</dd>`).join('')}</dl>
                </section>`).join('')}
            </div>
        </div>`;
        document.body.appendChild(overlay);
        this.helpOverlay = overlay;

        // Close on background click
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                this.toggleHelp(false);
            }
        });
    }

    toggleHelp(forceState) {
        this.helpOpen = forceState !== undefined ? forceState : !this.helpOpen;
        this.helpOverlay.hidden = !this.helpOpen;
        this.updateCovered();
    }

    // An overlay covers the top bar and the slide: while one is open, their controls
    // take no focus and no key
    updateCovered() {
        const covered = this.helpOpen || this.buildOverlayOpen || this.jumpMenuOpen;
        const areas = [this.nav, this.slides[0].parentElement, this.presenter && this.presenter.view];
        areas.filter(Boolean).forEach(area => {
            area.inert = covered;
            // inert moves the focus away only at the next frame: a key pressed before
            // that must not reach a covered button
            if (covered && area.contains(document.activeElement)) document.activeElement.blur();
        });
    }

    buildBuildOverlay() {
        let overlay = document.querySelector('.slide-build-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.className = 'slide-build-overlay';
            overlay.hidden = true;
            document.body.appendChild(overlay);
        }
        this.buildOverlay = overlay;

        // Close on background click
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                this.toggleBuildOverlay(false);
            }
        });

        // The overflow marks of an open overlay follow the window size
        window.addEventListener('resize', () => {
            if (!this.buildOverlayOpen || this.mode !== 'main') return;
            clearTimeout(this.overflowTimer);
            this.overflowTimer = setTimeout(() => this.measureOverflow(), 300);
        });
    }

    updateBuildOverlay() {
        if (!this.buildOverlay) return;

        let html = '<div class="slide-build-content">';
        html += '<h2>Build Order Overview <span style="font-weight:normal;font-size:0.7em">(press P to close)</span>';
        html += ' <a class="slide-build-print" href="?print=steps" target="_blank" rel="noopener">Print view, all builds</a>';
        html += ' <a class="slide-build-print" href="?print" target="_blank" rel="noopener">Print view</a></h2>';

        this.slides.forEach((slide, index) => {
            const slideId = slide.id || `slide-${index + 1}`;
            const title = slide.dataset.title || `Slide ${index + 1}`;
            const fragments = this.getFragments(slide);
            const sims = this.getSimsForSlide(slideId);

            // Collect all build steps for this slide
            const buildSteps = [];

            // Listed as they run: simulations that start with the slide, the fragments,
            // then the simulations of the numbered steps
            const simStep = ({ sim, step }) => ({
                type: 'simulation',
                label: `Sim step=${step === 0 ? 'auto' : step}${sim.steps ? ` (${sim.steps} phases)` : ''}`
            });
            buildSteps.push(...sims.filter(({ step }) => step === 0).map(simStep));
            fragments.forEach((frag, i) => {
                const text = frag.textContent.substring(0, 50).trim() || '(fragment)';
                const classes = Array.from(frag.classList).filter(c => c !== 'fragment' && c !== 'visible').join(' ');
                buildSteps.push({
                    type: 'fragment',
                    label: `Fragment ${i + 1}${classes ? ` [${classes}]` : ''}: "${text}${frag.textContent.length > 50 ? '...' : ''}"`
                });
            });
            buildSteps.push(...sims.filter(({ step }) => step > 0).map(simStep));

            const isCurrent = index === this.current;
            html += `<div class="slide-build-item${isCurrent ? ' current' : ''}">`;
            html += `<div class="slide-build-header" onclick="window.slideEngine.goTo(${index}); window.slideEngine.toggleBuildOverlay(false);">`;
            html += `<span class="slide-build-num">${index + 1}</span>`;
            html += `<span class="slide-build-title">${title}</span>`;
            html += `<span class="slide-build-id">#${slideId}</span>`;
            html += `<span class="slide-build-overflow" data-index="${index}"></span>`;
            html += '</div>';

            if (buildSteps.length > 0) {
                html += '<ul class="slide-build-steps">';
                buildSteps.forEach(step => {
                    const icon = step.type === 'fragment' ? '&#9654;' : '&#9881;';
                    const typeClass = step.type === 'fragment' ? 'fragment-step' : 'sim-step';
                    html += `<li class="${typeClass}"><span class="step-icon">${icon}</span> ${step.label}</li>`;
                });
                html += '</ul>';
            } else {
                html += '<div class="slide-build-empty">No fragments or simulations</div>';
            }

            html += '</div>';
        });

        html += '</div>';
        this.buildOverlay.innerHTML = html;
    }

    toggleBuildOverlay(forceState) {
        const shouldOpen = forceState !== undefined ? forceState : !this.buildOverlayOpen;
        this.buildOverlayOpen = shouldOpen;

        if (shouldOpen) {
            this.updateBuildOverlay();
            if (this.mode === 'main') this.measureOverflow();
        }
        this.buildOverlay.hidden = !shouldOpen;
        this.updateCovered();
    }

    // Lay out a hidden full-size copy of every slide, in its final build, and flag
    // in the build overlay the slides whose content does not fit
    measureOverflow() {
        if (this.overflowProbe) this.overflowProbe.remove();
        const probe = document.createElement('div');
        probe.className = 'slide-overflow-probe';
        this.overflowProbe = probe;
        const copies = this.slides.map((_, index) => {
            const thumb = this.createThumbnail(index);
            this.scaleThumbnail(thumb, 1);
            probe.appendChild(thumb);
            return thumb.shadowRoot.querySelector('.slide');
        });
        document.body.appendChild(probe);

        // Wait for the images of the copies before measuring
        setTimeout(() => {
            if (this.overflowProbe !== probe) return; // a newer measurement runs
            copies.forEach((copy, index) => {
                const excess = Math.max(copy.scrollWidth - copy.clientWidth, copy.scrollHeight - copy.clientHeight);
                const flag = this.buildOverlay.querySelector(`.slide-build-overflow[data-index="${index}"]`);
                if (flag) flag.textContent = excess > 2 ? `overflows by ${excess}px` : '';
            });
            probe.remove();
            this.overflowProbe = null;
        }, 300);
    }

    // ==================== Thumbnails ====================

    // A scaled copy of a slide with its first fragmentCount fragments shown. The copy
    // lives in a shadow root, so document queries, ids and simulations never see it.
    createThumbnail(index, fragmentCount = Infinity) {
        const source = this.slides[index];
        const host = document.createElement('div');
        host.className = 'slide-thumb';
        host.setAttribute('aria-hidden', 'true');
        host.inert = true; // links of the copy stay out of the tab order
        const root = host.attachShadow({ mode: 'open' });
        document.querySelectorAll('link[rel="stylesheet"], style').forEach(node => {
            root.appendChild(node.cloneNode(true));
        });

        const copy = source.cloneNode(true);
        copy.querySelectorAll('script, style, iframe, video, audio').forEach(node => node.remove());
        copy.classList.add('active');
        copy.querySelectorAll('.fragment').forEach((frag, i) => frag.classList.toggle('visible', i < fragmentCount));
        this.copyCanvases(source, copy);

        // The copy gets the ancestors of a real slide (body, slides container), so that
        // the page styles reach it as they reach the slide, wherever the thumbnail sits.
        // They are out of flow: the full-size copy must not give the thumbnail a size.
        const body = document.createElement('body');
        body.className = document.body.className.replace('slide-presenter-mode', '');
        const container = source.parentElement.cloneNode(false);
        container.appendChild(copy);
        body.appendChild(container);

        const style = document.createElement('style');
        style.textContent = `
            body {
                position: absolute;
                top: 0;
                left: 0;
                text-align: start;
                cursor: auto;
            }
            .slide {
                left: 0 !important;
                top: 0 !important;
                transform-origin: 0 0;
                overflow: hidden !important;
                pointer-events: none;
                will-change: transform;
            }`;
        root.append(body, style);
        this.scaleThumbnail(host, 0.1);
        return host;
    }

    // The scale is set on the copy itself: a custom property on the host would be
    // inherited by, and restyle, every element of the copy
    scaleThumbnail(host, scale) {
        host.shadowRoot.querySelector('.slide').style.transform = `scale(${scale})`;
    }

    // Give the canvases of a copy the pixels that those of the slide have now
    copyCanvases(source, copy) {
        const canvases = source.querySelectorAll('canvas');
        copy.querySelectorAll('canvas').forEach((canvas, i) => {
            try {
                canvas.width = canvases[i].width;
                canvas.height = canvases[i].height;
                canvas.getContext('2d').drawImage(canvases[i], 0, 0);
            } catch (e) {
                // An empty or unreadable canvas stays blank
            }
        });
    }

    // Keep a thumbnail at the width of its box
    observeThumbnail(host) {
        if (!this.thumbnailObserver) {
            this.thumbnailObserver = new ResizeObserver(entries => entries.forEach(entry => this.fitThumbnail(entry.target)));
            // The slides have the size of their container: refit when it has changed
            new ResizeObserver(() => this.fitThumbnails()).observe(this.slides[0].parentElement);
        }
        this.thumbnails.add(host);
        this.thumbnailObserver.observe(host);
    }

    fitThumbnails() {
        this.thumbnails.forEach(thumb => {
            if (thumb.isConnected) this.fitThumbnail(thumb);
            else this.thumbnails.delete(thumb);
        });
    }

    fitThumbnail(host) {
        const slide = this.slides[this.current];
        if (!slide.offsetWidth || !host.clientWidth) return;
        host.style.aspectRatio = `${slide.offsetWidth} / ${slide.offsetHeight}`;
        this.scaleThumbnail(host, host.clientWidth / slide.offsetWidth);
    }

    // Thumbnails of the jump menu. They are made one by one in idle time once the page
    // has loaded, so the menu opens complete; if it opens earlier (urgent), the rest
    // are made at once, a few per task.
    fillJumpThumbnails(urgent) {
        if (!this.thumbnailQueue) {
            this.thumbnailQueue = this.jumpItems.map((item, index) => () => {
                const thumb = this.createThumbnail(index);
                item.querySelector('.slide-jump-thumb').appendChild(thumb);
                this.observeThumbnail(thumb);
            });
        }
        const run = () => {
            this.thumbnailQueue.splice(0, this.thumbnailsUrgent ? 4 : 1).forEach(fill => fill());
            if (this.thumbnailQueue.length === 0) return;
            if (this.thumbnailsUrgent) setTimeout(run, 0);
            else if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 2000 });
            else setTimeout(run, 200);
        };
        if (urgent && !this.thumbnailsUrgent) {
            this.thumbnailsUrgent = true;
            run();
        } else if (!urgent && !this.thumbnailsStarted) {
            run();
        }
        this.thumbnailsStarted = true;
    }

    // A slide changes while it is shown (builds, simulations, canvases), so its thumbnail
    // is made again after the talk has left it: in idle time, or when the menu opens
    remakeThumbnail(index) {
        const old = this.jumpItems[index].querySelector('.slide-thumb');
        if (!old) return; // not made yet: the queue will make it from the current slide
        const thumb = this.createThumbnail(index);
        this.thumbnails.delete(old);
        this.thumbnailObserver.unobserve(old);
        old.replaceWith(thumb);
        this.observeThumbnail(thumb);
        this.fitThumbnail(thumb);
    }

    scheduleThumbnailRefresh() {
        if (this.thumbnailRefreshScheduled || !this.thumbnailsStarted) return;
        this.thumbnailRefreshScheduled = true;
        const refresh = () => {
            this.thumbnailRefreshScheduled = false;
            const index = [...this.staleThumbnails].find(i => i !== this.current);
            if (index === undefined) return;
            this.staleThumbnails.delete(index);
            this.remakeThumbnail(index);
            this.scheduleThumbnailRefresh();
        };
        if (window.requestIdleCallback) window.requestIdleCallback(refresh, { timeout: 2000 });
        else setTimeout(refresh, 500);
    }

    // On opening: the current slide and the slides not yet refreshed, and the sizes
    refreshJumpThumbnails() {
        this.staleThumbnails.add(this.current);
        this.staleThumbnails.forEach(index => this.remakeThumbnail(index));
        this.staleThumbnails.clear();
        this.fitThumbnails();
    }

    // ==================== Presenter Sync ====================

    openPresenter() {
        window.open(`${window.location.pathname}?presenter=${this.pairId()}${window.location.hash}`, 'slide-presenter', 'popup,width=1280,height=800');
    }

    // Id shared by a talk window, the presenter window it opened and the mirror frames
    // of that. The presenter and the mirrors have it in their URL. The talk window ties
    // it to window.name, which stays with the tab through reloads and navigation, and
    // which a tab opened from this one does not inherit: that tab is not in the group.
    // An unnamed tab is named after its id. A window opened under a name of its own
    // keeps that name, so that window.open with that target still finds it, and has
    // its id in session storage under that name.
    pairId() {
        if (this.mode !== 'main') {
            return new URLSearchParams(window.location.search).get(this.mode);
        }
        if (!this.pair) {
            const fresh = () => Math.random().toString(36).slice(2, 10);
            const kept = /^slide-talk-([a-z0-9]+)$/.exec(window.name);
            if (kept) {
                this.pair = kept[1];
            } else if (!window.name) {
                this.pair = fresh();
                window.name = `slide-talk-${this.pair}`;
            } else {
                const key = `slide-engine-pair:${window.name}`;
                this.pair = sessionStorage.getItem(key) || fresh();
                sessionStorage.setItem(key, this.pair);
            }
        }
        return this.pair;
    }

    bindPeers() {
        if (!('BroadcastChannel' in window)) return;
        this.channel = new BroadcastChannel(`slide-engine:${window.location.pathname}:${this.pairId()}`);
        this.channel.onmessage = ({ data }) => this.receive(data || {});
        // Mirrors take the size of the talk window
        if (this.mode === 'main') window.addEventListener('resize', () => this.postState());
        this.channel.postMessage({ type: 'hello', mode: this.mode });
        // A presenter that was opened first learns where the talk is
        if (this.mode === 'main') this.postState();
    }

    // The talk window alone moves through the talk and reports its state. The presenter
    // window sends it commands; the presenter and its mirrors follow the reported state.
    receive(data) {
        if (this.mode === 'main') {
            if (data.type === 'hello') {
                this.postState();
            } else if (data.type === 'command') {
                if (data.action === 'next') this.next();
                else if (data.action === 'prev') this.prev();
                else if (data.action === 'goTo') this.goTo(data.index, data.direction ? { direction: data.direction } : {});
                else if (data.action === 'restore') this.applyState(data);
            }
        } else if (data.type === 'state') {
            if (this.mode === 'mirror') this.applyMirrorState(data);
            else this.applyRemoteState(data);
        } else if (data.type === 'hello' && data.mode === 'main' && this.mode === 'presenter' && this.talkSize) {
            // The talk window was reloaded: put it back where it was
            this.sendCommand({
                action: 'restore',
                index: this.current,
                fragment: this.currentFragment,
                simStep: this.currentSimStep
            });
        }
    }

    sendCommand(command) {
        if (this.channel) this.channel.postMessage({ type: 'command', mode: this.mode, ...command });
    }

    postState() {
        if (!this.channel) return;
        this.channel.postMessage({
            type: 'state',
            mode: this.mode,
            index: this.current,
            fragment: this.currentFragment,
            // While a restore waits for a simulation, report its target, not the step
            // reached so far: the presenter must not forget the target
            simStep: this.pendingState ? this.pendingState.simStep : this.currentSimStep,
            width: window.innerWidth,
            height: window.innerHeight
        });
    }

    stateChanged() {
        this.stateListeners.forEach(listener => listener());
        if (this.mode === 'main') this.postState();
    }

    // Move to a given slide and build step
    applyState({ index, fragment, simStep }) {
        if (index < 0 || index >= this.slides.length) return;
        if (index !== this.current) this.goTo(index);
        const slide = this.slides[this.current];
        this.currentFragment = Math.min(fragment, this.getFragments(slide).length);
        this.showFragmentsUpTo(slide, this.currentFragment);
        while (this.currentSimStep < simStep && this.nextSimStep()) { /* step forward */ }
        while (this.currentSimStep > simStep && this.prevSimStep()) { /* step back */ }
        // Steps of simulations that have not registered yet are made up in registerSimulation
        this.pendingState = this.currentSimStep < simStep ? { index, fragment, simStep } : null;
        this.stateChanged();
    }

    // Mirror with ?offset=1: the slide after the talk's, at its first build and paused
    applyMirrorState(state) {
        if (this.mirrorOffset === 0) {
            this.applyState(state);
        } else if (state.index + this.mirrorOffset < this.slides.length) {
            this.goTo(state.index + this.mirrorOffset);
            this.pauseAllSimulations(this.slides[this.current].id);
        }
    }

    // Presenter window: record where the talk window is
    applyRemoteState({ index, fragment, simStep, width, height }) {
        this.current = index;
        this.currentFragment = fragment;
        this.currentSimStep = simStep;
        this.talkSize = { width, height };
        this.updateProgress();
        this.updateCounter();
        this.updateJumpMenuHighlight();
        this.stateChanged();
    }

    // ==================== Fragment Management ====================

    getFragments(slide) {
        return Array.from(slide.querySelectorAll('.fragment'));
    }

    getVisibleFragmentCount(slide) {
        return slide.querySelectorAll('.fragment.visible').length;
    }

    showFragmentsUpTo(slide, count) {
        const fragments = this.getFragments(slide);
        fragments.forEach((frag, i) => {
            frag.classList.toggle('visible', i < count);
        });
    }

    // Returns true if there was a fragment to show
    nextFragment() {
        const slide = this.slides[this.current];
        const fragments = this.getFragments(slide);
        const visible = this.getVisibleFragmentCount(slide);

        if (visible < fragments.length) {
            this.showFragmentsUpTo(slide, visible + 1);
            this.currentFragment = visible + 1;
            this.stateChanged();
            return true;
        }
        return false;
    }

    // Returns true if there was a fragment to hide
    prevFragment() {
        const slide = this.slides[this.current];
        const visible = this.getVisibleFragmentCount(slide);

        if (visible > 0) {
            this.showFragmentsUpTo(slide, visible - 1);
            this.currentFragment = visible - 1;
            this.stateChanged();
            return true;
        }
        return false;
    }

    // ==================== Navigation ====================

    next() {
        if (this.mode === 'presenter') {
            this.sendCommand({ action: 'next' });
            return;
        }
        this.pendingState = null;
        // First try to show next fragment
        if (this.nextFragment()) {
            return;
        }
        // Then try to advance simulation step
        if (this.nextSimStep()) {
            return;
        }
        // No more fragments or sim steps, go to next slide
        if (this.current < this.slides.length - 1) {
            this.goTo(this.current + 1);
        }
    }

    prev() {
        if (this.mode === 'presenter') {
            this.sendCommand({ action: 'prev' });
            return;
        }
        this.pendingState = null;
        // First try to go back simulation step
        if (this.prevSimStep()) {
            return;
        }
        // Then try to hide current fragment
        if (this.prevFragment()) {
            return;
        }
        // No sim steps or fragments to hide, go to previous slide
        if (this.current > 0) {
            this.goTo(this.current - 1, { direction: 'backward' });
        }
    }

    // Step within current slide only (no slide change)
    nextStep() {
        if (this.nextFragment()) return true;
        if (this.nextSimStep()) return true;
        return false;
    }

    // Step back within current slide only (no slide change)
    prevStep() {
        if (this.prevSimStep()) return true;
        if (this.prevFragment()) return true;
        return false;
    }

    goTo(index, options = {}) {
        if (this.mode === 'presenter') {
            this.sendCommand({ action: 'goTo', index, direction: options.direction });
            return;
        }
        this.pendingState = null;
        const opts = { updateHash: true, direction: 'jump', ...options };
        // direction: 'forward' (from prev slide), 'backward' (from next slide), 'jump' (menu/hash)
        if (index < 0 || index >= this.slides.length) return;
        if (index === this.current && this.slides[this.current].classList.contains('active')) return;

        const prevSlide = this.slides[this.current];
        const nextSlide = this.slides[index];
        const prevIndex = this.current;

        // Save current state before leaving
        if (prevSlide.id) {
            this.slideHistory.set(prevSlide.id, {
                fragment: this.currentFragment,
                simStep: this.currentSimStep
            });
        }

        // Notify simulations of slide leave, then pause
        this.notifySlideLeave(prevSlide.id);
        this.pauseAllSimulations(prevSlide.id);

        // Reset fragments on previous slide (hide all)
        this.showFragmentsUpTo(prevSlide, 0);

        // Update visibility and accessibility
        if (this.mode === 'main') {
            this.staleThumbnails.add(prevIndex);
            this.scheduleThumbnailRefresh();
        }
        prevSlide.classList.remove('active');
        prevSlide.setAttribute('aria-hidden', 'true');
        nextSlide.classList.add('active');
        nextSlide.setAttribute('aria-hidden', 'false');
        nextSlide.scrollTop = 0; // Start from top

        this.current = index;

        // Announce slide change to screen readers
        this.announce(`${index < this.talkLength ? `Slide ${index + 1} of ${this.talkLength}` : 'Appendix slide'}: ${nextSlide.dataset.title || ''}`);

        // Determine navigation direction if not explicitly set
        let direction = opts.direction;

        // Get saved state for this slide
        const savedState = this.slideHistory.get(nextSlide.id) || { fragment: 0, simStep: 0 };
        const fragments = this.getFragments(nextSlide);
        const maxSimStep = this.getMaxSimStep(nextSlide.id);

        // Notify simulations of slide enter (before stepping)
        this.notifySlideEnter(nextSlide.id);

        if (direction === 'forward') {
            // Coming from previous slide - fresh start
            this.showFragmentsUpTo(nextSlide, 0);
            this.currentFragment = 0;
            this.currentSimStep = 0;
            this.resetAllSimulations(nextSlide.id);
            this.pauseAllSimulations(nextSlide.id);
            // Start step-0 sims (auto-start)
            this.startSimulationsUpToStep(nextSlide.id, 0);
        } else if (direction === 'backward') {
            // Coming from next slide - restore the build the slide was left in; the full
            // build when it was left at its start or not visited. Simulation steps come
            // after all fragments, so the saved pair is taken as a whole.
            const resume = savedState.fragment > 0 || savedState.simStep > 0;
            const targetFragment = resume ? savedState.fragment : fragments.length;
            const targetSimStep = resume ? savedState.simStep : maxSimStep;

            this.showFragmentsUpTo(nextSlide, targetFragment);
            this.currentFragment = targetFragment;

            // Step through sims to target step using onStep calls
            this.currentSimStep = 0;
            this.startSimulationsUpToStep(nextSlide.id, 0);
            this.restoreSimStepsTo(nextSlide.id, targetSimStep);
        } else {
            // Jump (from menu/hash/Option+arrow) - always start fresh
            this.showFragmentsUpTo(nextSlide, 0);
            this.currentFragment = 0;
            this.currentSimStep = 0;
            this.resetAllSimulations(nextSlide.id);
            this.pauseAllSimulations(nextSlide.id);
            // Start step-0 sims (auto-start)
            this.startSimulationsUpToStep(nextSlide.id, 0);
        }

        // Update UI
        this.updateProgress();
        this.updateCounter();
        this.updateJumpMenuHighlight();

        // Update URL hash
        if (opts.updateHash && this.mode === 'main') {
            const slideId = nextSlide.id || `${this.options.hashPrefix}${index + 1}`;
            history.pushState(null, '', `#${slideId}`);
        }

        this.stateChanged();
    }

    // Restore sim steps by calling onStep sequentially from current to target
    restoreSimStepsTo(slideId, targetStep) {
        const sims = this.getSimsForSlide(slideId);
        while (this.currentSimStep < targetStep) {
            this.currentSimStep++;
            sims.forEach(({ sim, step: registeredStep }) => {
                if (typeof sim.onStep === 'function') {
                    sim.onStep(this.currentSimStep);
                } else if (this.currentSimStep === registeredStep && typeof sim.start === 'function') {
                    sim.start();
                }
            });
        }
    }

    // ==================== Accessibility ====================

    announce(message) {
        if (this.liveRegion) {
            this.liveRegion.textContent = message;
        }
    }

    // ==================== UI Updates ====================

    updateProgress() {
        if (!this.progressBar) return;
        const progress = Math.min(1, (this.current + 1) / this.talkLength) * 100;
        this.progressBar.style.width = `${progress}%`;
    }

    updateCounter() {
        // Update dots - highlight current
        if (this.dotsContainer) {
            const dots = this.dotsContainer.querySelectorAll('.slide-dot');
            dots.forEach((dot, index) => {
                dot.classList.toggle('active', index === this.current);
            });
        }
        // Update counter text
        if (this.counter) {
            this.counter.textContent = this.current < this.talkLength ? `${this.current + 1}/${this.talkLength}` : 'appendix';
        }
    }

    updateJumpMenuHighlight() {
        if (!this.jumpItems) return;
        this.jumpItems.forEach((item, index) => {
            item.classList.toggle('current', index === this.current);
        });
    }

    // ==================== Jump Menu ====================

    toggleJumpMenu(forceState) {
        const shouldOpen = forceState !== undefined ? forceState : !this.jumpMenuOpen;
        this.jumpMenuOpen = shouldOpen;
        this.updateCovered();
        this.jumpMenu.hidden = !shouldOpen;
        this.setJumpMenuTabbable(shouldOpen);

        if (shouldOpen) {
            this.updateJumpMenuHighlight();
            // Re-read the slides on each open: simulations can change their text
            this.jumpIndex = this.slides.map((slide, index) => this.getSlideSearchText(slide, index));
            // Thumbnails are laid out in this window, so they are right only in the talk window
            if (this.mode === 'main') {
                this.refreshJumpThumbnails();
                this.fillJumpThumbnails(true);
            }
            // Focus the input and clear it
            this.jumpInput.value = '';
            this.updateJumpSearch();
            setTimeout(() => {
                if (this.jumpMenuOpen) this.jumpInput.focus({ preventScroll: true });
            }, 50);
        } else if (this.jumpMenu.contains(document.activeElement)) {
            document.activeElement.blur();
        }
    }

    isJumpShortcut(e) {
        return (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'g';
    }

    getSlideSearchText(slide, index) {
        const headingEl = Array.from(slide.querySelectorAll('.slide-title, h1, h2'))
            .find(heading => !heading.closest('aside.notes'));
        const clean = (text) => text.replace(/\s+/g, ' ').trim();
        const entry = {
            title: slide.dataset.title || `Slide ${index + 1}`,
            heading: headingEl ? clean(this.extractText(headingEl)) : '',
            body: clean(this.extractText(slide, headingEl))
        };
        entry.folded = {
            title: this.foldText(entry.title),
            heading: this.foldText(entry.heading),
            body: this.foldText(entry.body)
        };
        return entry;
    }

    // Visible text of an element, also when it is hidden; formulas as simplified TeX
    extractText(node, skip = null) {
        if (node === skip) return ' ';
        if (node.nodeType === Node.TEXT_NODE) return node.data;
        if (node.nodeType !== Node.ELEMENT_NODE) return '';
        if (node.matches('script, style, template, noscript, .sr-only')) return '';
        // Speaker notes must not show in the search results of the talk window
        if (this.mode === 'main' && node.matches('aside.notes')) return '';
        if (node.matches('img')) return ` ${node.alt} `;
        if (node.matches('.katex')) {
            const tex = node.querySelector('annotation[encoding="application/x-tex"]');
            return tex ? this.simplifyTeX(tex.textContent) : '';
        }
        const text = Array.from(node.childNodes, child => this.extractText(child, skip)).join('');
        return node.matches('a, abbr, b, code, em, i, s, small, span, strong, sub, sup, tspan, u') ? text : ` ${text} `;
    }

    simplifyTeX(tex) {
        const symbols = {
            le: '≤', leq: '≤', ge: '≥', geq: '≥', lt: '<', gt: '>', ne: '≠', neq: '≠', to: '→', infty: '∞',
            in: '∈', times: '×', cdot: '·', dots: '…', ldots: '…', cdots: '…', sim: '∼', approx: '≈'
        };
        return tex
            .replace(/\\(begin|end)\{[^}]*\}/g, ' ')
            .replace(/\\[dt]?frac\s*(\d)\s*(\d)/g, '$1/$2')
            .replace(/\\(left|right|[bB]igg?[lrm]?|displaystyle|textstyle|limits|quad|qquad|text|textbf|textit|operatorname|math[a-z]+|boldsymbol|[dt]?frac|[dt]?binom)(?![a-zA-Z])\*?/g, ' ')
            .replace(/\\([a-zA-Z]+)/g, (_, name) => Object.hasOwn(symbols, name) ? symbols[name] : `${name} `)
            .replace(/\\[,;:!> ]|\\\\|[&~]/g, ' ')
            .replace(/\}\s*\{/g, '/')
            .replace(/[\\{}]/g, '')
            .replace(/\s+([_^=,)\]])/g, '$1')
            .replace(/([_^])\s+/g, '$1');
    }

    // Case-, accent- and dash-insensitive form with the same length as the input,
    // so that match positions carry over to the original text
    foldText(text) {
        return text.split('').map(ch => {
            if (/[\u2010-\u2015\u2212]/.test(ch)) return '-';
            if (/[\u2018\u2019]/.test(ch)) return "'";
            return ch.normalize('NFD')[0].toLowerCase()[0];
        }).join('');
    }

    // Pattern for folded text: spacing around operators is free, a space matches
    // a hyphen and vice versa, and Greek letters match their names
    searchPattern(folded) {
        const names = ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'zeta', 'eta', 'theta', 'iota', 'kappa', 'lambda',
            'mu', 'nu', 'xi', 'omicron', 'pi', 'rho', null, 'sigma', 'tau', 'upsilon', 'phi', 'chi', 'psi', 'omega'];
        const letter = (name) => String.fromCharCode(0x3b1 + names.indexOf(name));
        const source = folded
            .replace(/[α-ω]/g, ch => names[ch.charCodeAt(0) - 0x3b1] || ch)
            .split(/(\s*[=<>≤≥+,]\s*|[\s-]+)/)
            .map(part => {
                if (/^\s*[=<>≤≥+,]\s*$/.test(part)) return `\\s*${part.trim().replace('+', '\\+')}\\s*`;
                if (/^[\s-]+$/.test(part)) return '[\\s-]+';
                return part
                    .replace(/[.*?^${}()|[\]\\\/]/g, '\\$&')
                    .replace(new RegExp(names.filter(Boolean).join('|'), 'g'), name => `(?:${name}|${letter(name)})`);
            })
            .join('');
        return new RegExp(source, 'g');
    }

    // Sorted [start, end) ranges where the patterns match the folded text
    findRanges(folded, patterns) {
        return patterns
            .flatMap(pattern => Array.from(folded.matchAll(pattern), m => [m.index, m.index + m[0].length]))
            .filter(([start, end]) => end > start)
            .sort((a, b) => a[0] - b[0]);
    }

    // Fill an element with text, wrapping the (sorted) ranges in <mark>
    setMarkedText(element, text, ranges) {
        element.textContent = '';
        let pos = 0;
        ranges.forEach(([start, end]) => {
            start = Math.max(start, pos);
            if (end <= start) return;
            const mark = document.createElement('mark');
            mark.textContent = text.slice(start, end);
            element.append(text.slice(pos, start), mark);
            pos = end;
        });
        element.append(text.slice(pos));
    }

    // Passage of the text around its first match, or its beginning when there is none
    setSnippet(element, text, ranges) {
        const first = ranges[0] || [0, 0];
        let start = Math.max(0, first[0] - 70);
        let end = Math.min(text.length, first[0] + 170);
        if (start > 0) start = Math.min(text.indexOf(' ', start) + 1 || start, first[0]);
        if (end < text.length) end = Math.max(text.lastIndexOf(' ', end), first[1]);
        const prefix = start > 0 ? '… ' : '';
        const shown = ranges
            .filter(r => r[0] >= start && r[1] <= end)
            .map(r => r.map(x => x - start + prefix.length));
        this.setMarkedText(element, prefix + text.slice(start, end) + (end < text.length ? ' …' : ''), shown);
    }

    // Rank slides against the query: slide number, then title, then full text
    searchSlides(query) {
        const ascii = { '<=': '≤', '>=': '≥', '!=': '≠', '->': '→' };
        const folded = this.foldText(query).trim().replace(/<=|>=|!=|->/g, op => ascii[op]);
        const phrase = [this.searchPattern(folded)];
        const words = folded.replace(/\s*([=<>≤≥+,])\s*/g, '$1').split(/\s+/).map(word => this.searchPattern(word));
        const hits = (text, patterns) => patterns.every(pattern => this.findRanges(text, [pattern]).length > 0);

        return this.jumpIndex
            .map(({ folded: { title, heading, body } }, index) => {
                const all = `${title} ${heading} ${body}`;
                let rank = 0;
                if (/^\d+$/.test(folded) && Number(folded) === index + 1) rank = 5;
                else if (hits(title, phrase) || hits(heading, phrase)) rank = 4;
                else if (hits(`${title} ${heading}`, words)) rank = 3;
                else if (hits(body, phrase)) rank = 2;
                else if (hits(all, words)) rank = 1;
                const patterns = [title, heading, body].some(text => hits(text, phrase)) ? phrase : words;
                return { index, rank, patterns };
            })
            .filter(match => match.rank > 0)
            .sort((a, b) => b.rank - a.rank || a.index - b.index);
    }

    updateJumpSearch() {
        const query = this.jumpInput.value.trim();
        const matches = query ? this.searchSlides(query) : [];
        this.jumpMatches = matches.map(match => match.index);
        this.jumpGrid.classList.toggle('searching', query !== '');
        this.jumpStatus.textContent = !query ? '' :
            matches.length === 0 ? 'No matches' :
            `${matches.length} slide${matches.length === 1 ? '' : 's'}`;

        this.jumpItems.forEach((item, index) => {
            item.classList.remove('match', 'selected');
            item.querySelector('.slide-jump-title').textContent = this.jumpIndex[index].title;
            item.querySelector('.slide-jump-snippet').hidden = true;
        });

        matches.forEach(({ index, patterns }) => {
            const { title, heading, body, folded } = this.jumpIndex[index];
            const item = this.jumpItems[index];
            item.classList.add('match');

            const titleRanges = this.findRanges(folded.title, patterns);
            this.setMarkedText(item.querySelector('.slide-jump-title'), title, titleRanges);

            // Snippet: the matching passage of the slide text; the heading when only it matches
            const headingRanges = this.findRanges(folded.heading, patterns);
            const bodyRanges = this.findRanges(folded.body, patterns);
            const useHeading = bodyRanges.length === 0 && heading !== '' &&
                (headingRanges.length > 0 || this.foldText(heading) !== this.foldText(title));
            const snippet = item.querySelector('.slide-jump-snippet');
            this.setSnippet(snippet, useHeading ? heading : body, useHeading ? headingRanges : bodyRanges);
            snippet.hidden = snippet.textContent === '';
        });

        // Matches first, best on top; the other slides follow in talk order. The items
        // are reordered by CSS, not moved: moving one would lay out its thumbnail anew.
        const position = new Map(this.jumpMatches.map((index, i) => [index, i]));
        this.jumpItems.forEach((item, index) => {
            item.style.order = position.has(index) ? position.get(index) : this.jumpMatches.length + index;
        });

        this.jumpSelected = 0;
        if (query) {
            this.selectJumpMatch(0);
            this.jumpMenu.scrollTop = 0;
        } else {
            this.jumpItems[this.current].scrollIntoView({ block: 'center' });
        }
    }

    selectJumpMatch(position) {
        if (this.jumpMatches.length === 0) return;
        this.jumpSelected = Math.max(0, Math.min(position, this.jumpMatches.length - 1));
        this.jumpMatches.forEach((index, i) => {
            this.jumpItems[index].classList.toggle('selected', i === this.jumpSelected);
        });
        this.jumpItems[this.jumpMatches[this.jumpSelected]].scrollIntoView({ block: 'nearest' });
    }

    // ==================== Fullscreen ====================

    toggleFullscreen() {
        const doc = document.documentElement;

        if (!document.fullscreenElement && !document.webkitFullscreenElement && !document.msFullscreenElement) {
            if (doc.requestFullscreen) {
                doc.requestFullscreen();
            } else if (doc.webkitRequestFullscreen) {
                doc.webkitRequestFullscreen();
            } else if (doc.msRequestFullscreen) {
                doc.msRequestFullscreen();
            }
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen();
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            } else if (document.msExitFullscreen) {
                document.msExitFullscreen();
            }
        }
    }

    // ==================== Simulation Management ====================

    // Register simulation with optional step (1-based, 0 means start immediately)
    registerSimulation(slideId, simulation, step = 0) {
        if (!this.simulations.has(slideId)) {
            this.simulations.set(slideId, []);
        }
        this.simulations.get(slideId).push({ sim: simulation, step: step });
        // Sort by step
        this.simulations.get(slideId).sort((a, b) => a.step - b.step);

        if (this.mode === 'print') {
            const index = this.slides.findIndex(slide => slide.id === slideId);
            if (!this.printStages) {
                // Every slide in its final build
                if (typeof simulation.onSlideEnter === 'function') simulation.onSlideEnter();
                for (let s = 1; s <= Math.max(simulation.steps || 0, step); s++) {
                    this.stepPrintSimulations([{ sim: simulation, step }], s);
                }
            } else if (this.printStagesBuilt && index >= 0) {
                // Registered after the build pass: build the stages of its slide again.
                // Before the pass there is nothing to do: the pass enters every slide.
                this.buildSlideStages(index);
                this.updatePrintCount();
            }
            return;
        }

        // The presenter window runs no slides, but its panel counts their steps
        if (this.mode === 'presenter') {
            this.stateListeners.forEach(listener => listener());
            return;
        }

        // If this slide is already active, call onSlideEnter now
        // (handles case where simulation registers after initial goTo)
        const currentSlide = this.slides[this.current];
        if (currentSlide && currentSlide.id === slideId) {
            if (typeof simulation.onSlideEnter === 'function') {
                simulation.onSlideEnter();
            }
            // The slide may be past its first build: the simulation makes up those steps
            for (let s = 1; s <= this.currentSimStep; s++) {
                this.stepPrintSimulations([{ sim: simulation, step }], s);
            }
            // The preview of the next slide stays paused
            if (this.mode === 'mirror' && this.mirrorOffset > 0 && typeof simulation.pause === 'function') {
                simulation.pause();
            }
            // A state received before this simulation existed is completed now
            if (this.pendingState && this.pendingState.index === this.current) {
                this.applyState(this.pendingState);
            }
        }
    }

    getSimsForSlide(slideId) {
        return this.simulations.get(slideId) || [];
    }

    getMaxSimStep(slideId) {
        const sims = this.getSimsForSlide(slideId);
        if (sims.length === 0) return 0;
        // Consider both legacy 'step' (single step number) and new 'steps' (total step count)
        return Math.max(...sims.map(s => s.sim.steps || s.step || 0));
    }

    resetAllSimulations(slideId) {
        const sims = this.getSimsForSlide(slideId);
        sims.forEach(({ sim }) => {
            if (typeof sim.reset === 'function') {
                sim.reset();
            }
        });
    }

    pauseAllSimulations(slideId) {
        const sims = this.getSimsForSlide(slideId);
        sims.forEach(({ sim }) => {
            if (typeof sim.pause === 'function') {
                sim.pause();
            }
        });
    }

    notifySlideEnter(slideId) {
        const sims = this.getSimsForSlide(slideId);
        sims.forEach(({ sim }) => {
            if (typeof sim.onSlideEnter === 'function') {
                sim.onSlideEnter();
            }
        });
    }

    notifySlideLeave(slideId) {
        const sims = this.getSimsForSlide(slideId);
        sims.forEach(({ sim }) => {
            if (typeof sim.onSlideLeave === 'function') {
                sim.onSlideLeave();
            }
        });
    }

    startSimulationsUpToStep(slideId, step) {
        const sims = this.getSimsForSlide(slideId);
        sims.forEach(({ sim, step: simStep }) => {
            if (simStep <= step && simStep > 0) {
                if (typeof sim.start === 'function') sim.start();
            } else if (simStep === 0) {
                // Step 0 means auto-start on slide enter
                if (typeof sim.start === 'function') sim.start();
            } else {
                if (typeof sim.pause === 'function') sim.pause();
            }
        });
    }

    // Returns true if there was a simulation step to advance
    nextSimStep() {
        const slideId = this.slides[this.current].id;
        const maxStep = this.getMaxSimStep(slideId);

        if (this.currentSimStep < maxStep) {
            this.currentSimStep++;
            const sims = this.getSimsForSlide(slideId);

            sims.forEach(({ sim, step: registeredStep }) => {
                if (typeof sim.onStep === 'function') {
                    // New API: call onStep with current step number
                    sim.onStep(this.currentSimStep);
                } else {
                    // Legacy API: start sim when current step reaches its registered step
                    if (this.currentSimStep === registeredStep && typeof sim.start === 'function') {
                        sim.start();
                    }
                }
            });
            this.stateChanged();
            return true;
        }
        return false;
    }

    // Returns true if there was a simulation step to go back
    prevSimStep() {
        const slideId = this.slides[this.current].id;

        if (this.currentSimStep > 0) {
            const prevStep = this.currentSimStep;
            this.currentSimStep--;
            const sims = this.getSimsForSlide(slideId);

            sims.forEach(({ sim, step: registeredStep }) => {
                if (typeof sim.onStepBack === 'function') {
                    // New API: call onStepBack with current step number
                    sim.onStepBack(this.currentSimStep);
                } else {
                    // Legacy API: pause sim when going below its registered step
                    if (prevStep === registeredStep && typeof sim.pause === 'function') {
                        sim.pause();
                    }
                }
            });
            this.stateChanged();
            return true;
        }
        return false;
    }

    // ==================== Event Bindings ====================

    isInputFocused() {
        const active = document.activeElement;
        if (!active) return false;
        const tag = active.tagName.toLowerCase();
        return tag === 'input' || tag === 'textarea' || tag === 'select' || active.isContentEditable;
    }

    bindKeyboard() {
        document.addEventListener('keydown', (e) => {
            // Don't capture when typing in inputs
            if (this.isInputFocused()) return;

            // Close overlays on Escape
            if (e.key === 'Escape') {
                if (this.helpOpen) {
                    e.preventDefault();
                    this.toggleHelp(false);
                    return;
                }
                if (this.buildOverlayOpen) {
                    e.preventDefault();
                    this.toggleBuildOverlay(false);
                    return;
                }
                if (this.jumpMenuOpen) {
                    e.preventDefault();
                    this.toggleJumpMenu(false);
                    return;
                }
            }

            // Typing with the jump menu open goes to its search input
            if (this.jumpMenuOpen) {
                if (this.isJumpShortcut(e)) {
                    e.preventDefault();
                    this.toggleJumpMenu(false);
                } else if (e.key.length === 1 && e.key !== ' ' && !e.metaKey && !e.ctrlKey && !e.altKey) {
                    this.jumpInput.focus({ preventScroll: true });
                }
                return;
            }

            // Cmd/Ctrl+F, +P and +S belong to the browser
            const modified = e.metaKey || e.ctrlKey;

            // The list of keys closes with ? and takes no other key
            if (this.helpOpen) {
                if (e.key === '?') {
                    e.preventDefault();
                    this.toggleHelp(false);
                }
                return;
            }

            // Don't navigate when overlays are open (except Escape)
            if (this.buildOverlayOpen) {
                if (e.key.toLowerCase() === 'p' && !modified) {
                    e.preventDefault();
                    this.toggleBuildOverlay(false);
                }
                return;
            }

            switch (e.key) {
                case 'ArrowRight':
                    // Cmd+Right on Mac = End (go to last slide before the appendix)
                    if (e.metaKey) {
                        e.preventDefault();
                        this.goTo(this.talkLength - 1);
                        return;
                    }
                    // Option/Alt+Right = jump to next slide (always start at first build)
                    if (e.altKey) {
                        e.preventDefault();
                        this.goTo(this.current + 1, { direction: 'jump' });
                        return;
                    }
                    e.preventDefault();
                    this.next();
                    break;
                case 'ArrowDown':
                case ' ':
                case 'PageDown':
                    e.preventDefault();
                    this.next();
                    break;
                case 'ArrowLeft':
                    // Cmd+Left on Mac = Home (go to first slide)
                    if (e.metaKey) {
                        e.preventDefault();
                        this.goTo(0);
                        return;
                    }
                    // Option/Alt+Left = jump to previous slide (always start at first build)
                    if (e.altKey) {
                        e.preventDefault();
                        this.goTo(this.current - 1, { direction: 'jump' });
                        return;
                    }
                    e.preventDefault();
                    this.prev();
                    break;
                case 'ArrowUp':
                case 'PageUp':
                    e.preventDefault();
                    this.prev();
                    break;
                case 'Home':
                    e.preventDefault();
                    this.goTo(0);
                    break;
                case 'End':
                    e.preventDefault();
                    this.goTo(this.talkLength - 1);
                    break;
                case 'g':
                case 'G':
                    e.preventDefault();
                    this.toggleJumpMenu();
                    break;
                case 'f':
                case 'F':
                    if (modified) break;
                    e.preventDefault();
                    this.toggleFullscreen();
                    break;
                case 'p':
                case 'P':
                    if (modified) break;
                    e.preventDefault();
                    this.toggleBuildOverlay();
                    break;
                case 's':
                case 'S':
                    if (modified || this.mode !== 'main') break;
                    e.preventDefault();
                    this.openPresenter();
                    break;
                case '?':
                    if (modified) break;
                    e.preventDefault();
                    this.toggleHelp();
                    break;
            }

        });
    }

    bindTouch() {
        const container = document.querySelector('.slides-container') || document.body;

        container.addEventListener('touchstart', (e) => {
            this.touchStartX = e.touches[0].clientX;
            this.touchStartY = e.touches[0].clientY;
        }, { passive: true });

        container.addEventListener('touchend', (e) => {
            const dx = e.changedTouches[0].clientX - this.touchStartX;
            const dy = e.changedTouches[0].clientY - this.touchStartY;

            // Only trigger on primarily horizontal swipes
            if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > this.options.swipeThreshold) {
                if (dx > 0) {
                    this.prev();
                } else {
                    this.next();
                }
            }
        }, { passive: true });
    }

    bindClick() {
        // Click navigation disabled - use keyboard or nav buttons instead
    }

    bindHashChange() {
        window.addEventListener('hashchange', () => this.handleHashChange());
    }

    handleHashChange() {
        const hash = window.location.hash.substring(1);
        if (!hash) return;

        // Try to find slide by ID
        const index = this.slides.findIndex(slide => slide.id === hash);
        if (index >= 0) {
            this.goTo(index, { updateHash: false });
            return;
        }

        // Try to parse as slide number (e.g., #3 or #slide-3)
        const numMatch = hash.match(/(\d+)$/);
        if (numMatch) {
            const num = parseInt(numMatch[1]) - 1;
            if (num >= 0 && num < this.slides.length) {
                this.goTo(num, { updateHash: false });
            }
        }
    }
}

/**
 * Helper to create and register a canvas simulation with minimal boilerplate.
 *
 * Usage:
 *   SlideSimulation.create({
 *       canvasId: 'my-canvas',
 *       slideId: 'my-slide',
 *       step: 1,  // 0 = auto-start, 1+ = starts on Nth arrow
 *       init(ctx, canvas) { ... },      // Called once on setup
 *       draw(ctx, canvas) { ... },      // Called every frame
 *       update(dt) { ... },             // Called every frame before draw
 *       reset() { ... }                 // Optional: called on reset
 *   });
 */
class SlideSimulation {
    static create(config) {
        const canvas = document.getElementById(config.canvasId);
        if (!canvas) {
            console.warn(`SlideSimulation: Canvas #${config.canvasId} not found`);
            return null;
        }

        const ctx = canvas.getContext('2d');
        const sim = {
            canvas,
            ctx,
            isRunning: false,
            animationId: null,
            lastTime: 0,
            // Merge any custom properties from config
            ...Object.fromEntries(
                Object.entries(config).filter(([k]) =>
                    !['canvasId', 'slideId', 'step', 'steps', 'init', 'draw', 'update', 'reset', 'onStart', 'onPause', 'onStep', 'onStepBack'].includes(k)
                )
            ),

            // Expose lifecycle methods so they can be called via this.draw(), this.init(), etc.
            init() {
                if (config.init) config.init.call(sim, ctx, canvas);
            },

            draw() {
                if (config.draw) config.draw.call(sim, ctx, canvas);
            },

            update(dt) {
                if (config.update) config.update.call(sim, dt);
            },

            start() {
                if (sim.isRunning) return;
                sim.isRunning = true;
                sim.lastTime = performance.now();
                sim.animate();
                if (config.onStart) config.onStart.call(sim);
            },

            pause() {
                sim.isRunning = false;
                if (sim.animationId) {
                    cancelAnimationFrame(sim.animationId);
                    sim.animationId = null;
                }
                if (config.onPause) config.onPause.call(sim);
            },

            toggle() {
                sim.isRunning ? sim.pause() : sim.start();
            },

            reset() {
                sim.pause();
                if (config.reset) config.reset.call(sim);
                sim.init();
                sim.draw();
            },

            animate() {
                if (!sim.isRunning) return;
                const now = performance.now();
                const dt = (now - sim.lastTime) / 1000;
                sim.lastTime = now;

                sim.update(dt);
                sim.draw();

                sim.animationId = requestAnimationFrame(() => sim.animate());
            }
        };

        // Initialize
        sim.init();
        sim.draw();

        // Click to toggle
        canvas.style.cursor = 'pointer';
        canvas.addEventListener('click', () => sim.toggle());

        // Auto-register with slide engine
        function register() {
            if (window.slideEngine && config.slideId !== undefined) {
                // Build simulation interface
                // No `reset` here: the engine would then reset the simulation on every
                // entry of its slide. The print view needs a clean first build when it
                // builds the stages of a slide again, and asks for it by this name.
                const simInterface = {
                    get isRunning() { return sim.isRunning; },
                    start: () => sim.start(),
                    pause: () => sim.pause(),
                    printReset: () => sim.reset()
                };

                // Add multi-step support if configured
                if (config.steps) {
                    simInterface.steps = config.steps;
                }
                if (config.onStep) {
                    simInterface.onStep = (step) => config.onStep.call(sim, step);
                }
                if (config.onStepBack) {
                    simInterface.onStepBack = (step) => config.onStepBack.call(sim, step);
                }
                if (config.onSlideEnter) {
                    simInterface.onSlideEnter = () => config.onSlideEnter.call(sim);
                }
                if (config.onSlideLeave) {
                    simInterface.onSlideLeave = () => config.onSlideLeave.call(sim);
                }

                window.slideEngine.registerSimulation(config.slideId, simInterface, config.step || 0);
            } else {
                // Retry shortly - slideEngine might not be initialized yet
                setTimeout(register, 50);
            }
        }

        // Try to register immediately or after a short delay
        setTimeout(register, 10);

        return sim;
    }
}

// Export for module systems
if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
    module.exports = { SlideEngine, SlideSimulation };
}

// Make available globally
window.SlideEngine = SlideEngine;
window.SlideSimulation = SlideSimulation;
