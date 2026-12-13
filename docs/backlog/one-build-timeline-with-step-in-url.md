---
worth: yes
where: js/slide-engine-2.js:629
added: 2026-12-13
---
# one build timeline per slide, with the step in the URL

A slide has two separate step lists, fragments and simulation steps, and `next()` always exhausts the
fragments first. A simulation that must start before a text appears therefore needs the workaround in
`talk/CLAUDE.md` ("Fragment vs Simulation ordering": `opacity: 0` plus `onStep`). The URL stores only the
slide, so a reload or a hash link restarts the slide at step 0 (a presenter window, if open, restores the
step, since the two windows exchange slide, fragment and simulation step). Lifecycle hooks are called
without waiting (`onSlideEnter` in `goTo`, the loop in `restoreSimStepsTo`), which is the source of the
async pitfalls recorded in the project memory.

Proposed: one ordered list of steps per slide, a step being a fragment or a simulation step, in document
order or by an explicit `data-step="3"`; the URL becomes `#slide-id/3`; steps run through one queue with a
generation counter, so a fast jump cancels stale async work in one place. "Fragments first, then
simulation steps" stays the default order, so existing slides need no edit.

Deferred on 2026-12-13 (LP): it changes the core of `next`/`prev`/`goTo`, too close to the Schubert talk.
Engine 2 only; the old `js/slide-engine.js` is frozen.
