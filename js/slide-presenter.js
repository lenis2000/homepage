/**
 * Presenter view for Slide Engine 2
 *
 * A second window of the same talk (URL with ?presenter=<pair id>, opened with S from
 * the talk window). It steers the talk window and shows what only the speaker should
 * see: the next slide, notes and a timer. The current and the next slide are mirrors:
 * frames of the same talk (?mirror=<pair id>) with the exact size of the talk window,
 * scaled down, so that each slide is laid out as it is on the projector.
 *
 * Markup read from the slides:
 *   <aside class="notes">...</aside>   speaker notes of a slide
 *   data-time="25"                     planned minute at which the slide starts
 * The planned length of the talk is `duration:` (minutes) in the front matter.
 */

class SlidePresenter {
    constructor(engine) {
        this.engine = engine;
        this.startedAt = null;    // timestamp while the timer runs
        this.elapsedBefore = 0;   // ms counted before the last start
        this.autoStart = true;    // start when the talk leaves its first slide
        this.lastIndex = null;    // slide of the previous update
        this.notesShown = -1;
        this.marks = engine.slides
            .map((slide, index) => ({
                index,
                minutes: parseFloat(slide.dataset.time),
                title: slide.dataset.title || `Slide ${index + 1}`
            }))
            .filter(mark => !isNaN(mark.minutes));

        this.build();
        engine.stateListeners.push(() => this.update());
        setInterval(() => this.tick(), 500);
        this.update();
    }

    build() {
        const id = this.engine.pairId();
        const frame = (offset, title) => `
            <div class="slide-presenter-frame">
                <iframe src="${window.location.pathname}?mirror=${id}&offset=${offset}" title="${title}" tabindex="-1"></iframe>
            </div>`;
        const view = document.createElement('div');
        view.className = 'slide-presenter';
        view.innerHTML = `
            <div class="slide-presenter-main">
                ${frame(0, 'Current slide')}
                <div class="slide-presenter-time">
                    <span class="slide-presenter-timer">0:00</span>
                    <span class="slide-presenter-total"></span>
                    <button type="button" class="slide-presenter-toggle">Start</button>
                    <button type="button" class="slide-presenter-reset">Reset</button>
                    <span class="slide-presenter-clock"></span>
                </div>
                <div class="slide-presenter-mark"></div>
                <div class="slide-presenter-position">Waiting for the talk window</div>
            </div>
            <div class="slide-presenter-side">
                <div class="slide-presenter-label"></div>
                ${frame(1, 'Next slide')}
                <div class="slide-presenter-notes"></div>
            </div>
        `;
        document.body.appendChild(view);
        this.view = view;
        this.frames = Array.from(view.querySelectorAll('.slide-presenter-frame'));
        new ResizeObserver(() => this.fitFrames()).observe(view);

        const find = (name) => document.querySelector(`.slide-presenter-${name}`);
        this.label = find('label');
        this.notes = find('notes');
        this.timer = find('timer');
        this.total = find('total');
        this.toggle = find('toggle');
        this.clock = find('clock');
        this.mark = find('mark');
        this.position = find('position');

        // Buttons give the keyboard back to the slides
        this.toggle.addEventListener('click', () => {
            this.autoStart = false;
            if (this.startedAt === null) this.start(); else this.pause();
            this.toggle.blur();
        });
        find('reset').addEventListener('click', (e) => {
            this.pause();
            this.elapsedBefore = 0;
            this.autoStart = true;
            this.tick();
            e.currentTarget.blur();
        });

        const duration = this.engine.options.duration;
        if (duration > 0) this.total.textContent = `/ ${this.format(duration * 60000)}`;
    }

    // ==================== Timer ====================

    elapsed() {
        return this.elapsedBefore + (this.startedAt === null ? 0 : Date.now() - this.startedAt);
    }

    start() {
        if (this.startedAt === null) this.startedAt = Date.now();
        this.tick();
    }

    pause() {
        this.elapsedBefore = this.elapsed();
        this.startedAt = null;
        this.tick();
    }

    format(ms) {
        const seconds = Math.floor(ms / 1000);
        const pad = (n) => String(n).padStart(2, '0');
        const hours = Math.floor(seconds / 3600);
        const rest = `${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;
        return hours > 0 ? `${hours}:${rest}` : rest.replace(/^0/, '');
    }

    tick() {
        const elapsed = this.elapsed();
        const duration = this.engine.options.duration * 60000;
        this.timer.textContent = this.format(elapsed);
        this.timer.classList.toggle('over', duration > 0 && elapsed > duration);
        this.toggle.textContent = this.startedAt === null ? 'Start' : 'Pause';

        const now = new Date();
        this.clock.textContent = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;

        // Next time mark: the first slide ahead that has a planned minute
        const mark = this.marks.find(m => m.index > this.engine.current);
        if (mark) {
            const left = mark.minutes * 60000 - elapsed;
            this.mark.textContent = left >= 0
                ? `${mark.title} at ${this.format(mark.minutes * 60000)}, in ${this.format(left)}`
                : `${mark.title} at ${this.format(mark.minutes * 60000)}, late by ${this.format(-left)}`;
            this.mark.classList.toggle('late', left < 0);
        } else {
            this.mark.textContent = '';
        }
    }

    // ==================== Slide State ====================

    // Give each mirror the size of the talk window, scaled to the width of its box.
    // A mirror has no top bar, so a strip of the bar's height is cut off: at the
    // bottom, where the slide box of the talk window ends that much above the edge.
    fitFrames() {
        const { width, height } = this.engine.talkSize || { width: 1920, height: 1080 };
        const bar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--footer-height')) || 0;
        const stage = document.body.classList.contains('slide-stage');
        this.view.style.setProperty('--talk-ratio', width / (height - bar));
        this.frames.forEach(box => {
            const mirror = box.querySelector('iframe');
            box.style.aspectRatio = `${width} / ${height - bar}`;
            mirror.style.width = `${width}px`;
            mirror.style.height = `${height}px`;
            const scale = box.clientWidth / width;
            mirror.style.transform = `scale(${scale})`;
            // On the fixed stage the slide lies below the bar, so the strip to cut is on top
            mirror.style.top = stage ? `${-bar * scale}px` : '0';
        });
    }

    update() {
        const engine = this.engine;
        if (!engine.talkSize) return;
        const index = engine.current;
        const slide = engine.slides[index];
        // Start on leaving the first slide, or when the view opens later in the talk;
        // not on a mere update (a resize) after Reset
        if (this.autoStart && index > 0 && (this.lastIndex === null || this.lastIndex === 0)) {
            this.autoStart = false;
            this.start();
        }
        this.lastIndex = index;
        this.fitFrames();

        const steps = engine.getFragments(slide).length + engine.getMaxSimStep(slide.id);
        const step = engine.currentFragment + engine.currentSimStep;
        const title = slide.dataset.title || `Slide ${index + 1}`;
        this.position.textContent = `${index < engine.talkLength ? `${index + 1} / ${engine.talkLength}` : 'appendix'} · ${title}` +
            (steps > 0 ? ` · step ${step} of ${steps}` : '');

        const last = index + 1 >= engine.slides.length;
        const nextTitle = last ? 'end of talk' : engine.slides[index + 1].dataset.title || `Slide ${index + 2}`;
        this.label.textContent = step < steps
            ? `Next: step ${step + 1} of ${steps}, then ${nextTitle}`
            : `Next: ${nextTitle}`;
        this.frames[1].classList.toggle('end', last);

        if (index !== this.notesShown) {
            this.notesShown = index;
            const notes = slide.querySelector('aside.notes');
            this.notes.innerHTML = notes ? notes.innerHTML : '';
            this.notes.scrollTop = 0;
        }
        this.tick();
    }
}

window.SlidePresenter = SlidePresenter;
