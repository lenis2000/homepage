// Layout check of an engine-2 talk sized in --u with `stage: true`.
//
//   node tools/check-slide-units.mjs [--talk schubert] [--origin http://localhost:4000]
//                                    [--before DIR] [--json FILE]
//
// Needs the local Jekyll server, Node.js 22+ and Chrome. Every build stage of every
// slide (the ?print=steps view) is measured in headless Chrome. Checks:
//   source      no vw/vh/rem/vmin/vmax/clamp( left in the talk's slides and stylesheet
//   before      with --before DIR: on the 1920x1080 printed page, where 1u = 1vw, every
//               element has the box, font size, colours and visibility it has in the
//               earlier version. DIR holds
//               the earlier rendered files under their URL paths (talk/<name>/index.html,
//               css/..., js/...); files not in DIR come from the server
//   invariance  boxes and font sizes divided by --u agree in windows of several shapes
//   overflow    no slide content is larger than its slide
//   window      in the talk window every slide is the centered 16:9 box, and every build
//               stage has the layout, colours and visibility of the ?print=steps view
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? fallback : args[i + 1];
};
const talk = option("talk", "schubert");
const origin = option("origin", "http://localhost:4000");
const beforeDir = option("before", null);
const jsonFile = option("json", null);

const BEFORE_TOLERANCE = 1;       // px at 1920x1080: sizes in --u are rounded
const INVARIANCE_TOLERANCE = 2;   // px at 1920x1080, for x, width and font size: thin borders stay in px
const VERTICAL_TOLERANCE = 24;    // same for y and height: Chrome snaps each text line and table row to
                                  // whole px, which adds up; a line that wraps differently moves 28 px or more
const WINDOW_TOLERANCE = 1;       // px of the window: the slide starts at another fraction of a pixel
const OVERFLOW_TOLERANCE = 2;     // px, as in the overflow marks of the P overlay
const REFERENCE = [1920, 1080];
const WINDOWS = [[1440, 900], [1512, 982], [1280, 720], [1024, 768], [2560, 1080], [2560, 1440], [3840, 2160]];

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const report = {};
let failed = false;

function result(check, problems, summary) {
  report[check] = problems;
  if (problems.length) failed = true;
  console.log(`${problems.length ? "FAIL" : "ok  "} ${check}: ${problems.length ? `${problems.length} problems` : summary}`);
  problems.slice(0, 40).forEach(p => console.log(`       ${p}`));
  if (problems.length > 40) console.log(`       ... ${problems.length - 40} more`);
}

function checkSource() {
  const index = fs.readFileSync(path.join(root, "talk", talk, "index.html"), "utf8");
  const files = [...index.matchAll(/\{%-?\s*include\s+(\S+?\.html)/g)].map(m => path.join("_includes", m[1]));
  files.push(...[...index.matchAll(/\/(css\/[\w-]+\.css)/g)].map(m => m[1]));
  const problems = [];
  if (!/^stage:\s*true\s*$/m.test(index)) problems.push(`talk/${talk}/index.html: no \`stage: true\` in the front matter`);
  for (const file of files) {
    fs.readFileSync(path.join(root, file), "utf8").split("\n").forEach((line, i) => {
      for (const m of line.matchAll(/(?<![\w#-])-?(?:\d+\.?\d*|\.\d+)(?:vw|vh|vmin|vmax|rem)\b|\bclamp\(/g)) {
        problems.push(`${file}:${i + 1}: ${m[0]}`);
      }
    });
  }
  result("source", problems, `${files.length} files`);
}

// Serves the files of a directory, and the rest from the Jekyll server, under one origin
function serveOverlay(directory) {
  const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript" };
  const server = http.createServer(async (request, response) => {
    try {
      const { pathname } = new URL(request.url, "http://localhost");
      const own = `http://localhost:${server.address().port}`;
      const file = path.join(directory, pathname.endsWith("/") ? `${pathname}index.html` : pathname);
      let body, type;
      if (fs.existsSync(file) && fs.statSync(file).isFile()) {
        body = fs.readFileSync(file);
        type = types[path.extname(file)] || "application/octet-stream";
      } else {
        const upstream = await fetch(origin + pathname);
        response.statusCode = upstream.status;
        body = Buffer.from(await upstream.arrayBuffer());
        type = upstream.headers.get("content-type") || "application/octet-stream";
      }
      if (/html|css/.test(type)) body = Buffer.from(body.toString("utf8").replaceAll(origin, own));
      response.setHeader("Content-Type", type);
      response.end(body);
    } catch (error) {
      response.statusCode = 502;
      response.end(String(error));
    }
  });
  return new Promise(resolve => server.listen(0, "localhost", () => resolve(server)));
}

function findBrowser() {
  const candidates = [
    process.env.CHROMIUM_BIN,
    process.env.CHROME_BIN,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/chromium",
    "/usr/bin/google-chrome"
  ].filter(Boolean);
  const found = candidates.find(candidate => fs.existsSync(candidate));
  if (!found) throw new Error("No Chrome or Chromium found; set CHROME_BIN.");
  return found;
}

async function startChrome() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "slide-units-"));
  const chrome = spawn(findBrowser(), [
    "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
    "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"
  ], { stdio: "ignore" });
  const portFile = path.join(profile, "DevToolsActivePort");
  for (let i = 0; i < 150 && !(fs.existsSync(portFile) && fs.readFileSync(portFile, "utf8").includes("\n")); i++) {
    if (chrome.exitCode !== null) throw new Error(`Chrome exited with code ${chrome.exitCode}`);
    await wait(100);
  }
  const port = fs.readFileSync(portFile, "utf8").split("\n")[0];
  return {
    port,
    async stop() {
      const exited = new Promise(resolve => chrome.once("exit", resolve));
      chrome.kill();
      await Promise.race([exited, wait(5000)]);
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
  };
}

async function openTab(port) {
  const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  const pending = new Map();
  let id = 0;
  ws.onmessage = event => {
    const message = JSON.parse(event.data);
    if (!pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    pending.set(++id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const { result: value, exceptionDetails } = await send("Runtime.evaluate",
      { expression, awaitPromise: true, returnByValue: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    return value.value;
  };
  const until = async (expression, what) => {
    for (let i = 0; i < 300; i++) {
      if (await evaluate(expression).catch(() => false)) return;
      await wait(100);
    }
    throw new Error(`Timed out waiting for ${what}`);
  };
  return { send, evaluate, until };
}

// A talk without formulas never gets a .katex element; unrendered TeX delimiters mean KaTeX has not run
const LOADED = String.raw`document.readyState === 'complete' && !!document.body && !!window.slideEngine &&
  (!!document.querySelector('.katex') || ![...document.querySelectorAll('.slide')].some(s => /\\[(\[]|\$/.test(s.textContent)))`;

async function load(tab, url, [width, height], media, density = 1) {
  await tab.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: density, mobile: false });
  await tab.send("Emulation.setEmulatedMedia", { media });
  await tab.send("Page.navigate", { url: "about:blank" });
  await tab.send("Page.navigate", { url });
  await tab.until(LOADED, url);
}

// Runs in the page: the boxes of all elements of a slide, relative to the slide, and their
// look: colours, effective visibility, and whether a picture or a canvas shows anything
function measureSlide(slide) {
  const origin = slide.getBoundingClientRect();
  const opacity = new Map();
  const drawn = canvas => {
    const small = new OffscreenCanvas(32, 32).getContext("2d");
    if (canvas.width && canvas.height) small.drawImage(canvas, 0, 0, 32, 32);
    return small.getImageData(0, 0, 32, 32).data.some(value => value > 0);
  };
  const elements = [slide, ...slide.querySelectorAll("*")]
    // KaTeX draws a root sign as a path far wider than the slide, cut off by its svg
    .filter(el => !el.closest("style, script, aside.notes, .katex-mathml") && !(el.ownerSVGElement && el.closest(".katex")))
    .map(el => {
      const r = el.getBoundingClientRect();
      const laidOut = el.getClientRects().length > 0;
      const style = getComputedStyle(el);
      // The font size of svg text is in the units of the viewBox, which the svg scales to the screen
      const ctm = el instanceof SVGTextContentElement ? el.getScreenCTM() : null;
      const fontScale = ctm ? Math.hypot(ctm.a, ctm.b) : 1;
      opacity.set(el, parseFloat(style.opacity) * (opacity.get(el.parentElement) ?? 1));
      const cls = typeof el.className === "string" && el.className ? `.${el.className.trim().split(/\s+/).join(".")}` : "";
      const visible = laidOut && style.visibility !== "hidden" && opacity.get(el) > 0.01;
      const look = !visible ? ["hidden"] : [
        `opacity ${opacity.get(el).toFixed(2)}`, `color ${style.color}`, `background ${style.backgroundColor}`,
        `border ${style.borderLeftColor} ${style.borderTopColor}`
      ];
      if (visible && el instanceof SVGElement) look.push(`fill ${style.fill}`, `stroke ${style.stroke}`);
      if (visible && el.tagName === "IMG") look.push(el.naturalWidth ? "picture loaded" : "picture missing");
      if (visible && el.tagName === "CANVAS") look.push(drawn(el) ? "canvas drawn" : "canvas blank");
      return {
        name: el.tagName.toLowerCase() + cls,
        math: !!el.closest(".katex"),
        shown: visible && r.width > 0 && r.height > 0 && !el.closest(".sr-only"),
        text: el.children.length ? "" : el.textContent.trim().slice(0, 30),
        look,
        box: laidOut ? [r.left - origin.left, r.top - origin.top, r.width, r.height, parseFloat(style.fontSize) * fontScale] : [0, 0, 0, 0, 0]
      };
    });
  return {
    id: slide.id,
    at: [origin.left, origin.top, origin.width, origin.height],
    width: origin.width, height: origin.height,
    excess: [slide.scrollWidth - slide.clientWidth, slide.scrollHeight - slide.clientHeight],
    elements
  };
}

// Runs in the page, in the ?print=steps view: all build stages
function measureStages() {
  const probe = document.createElement("div");
  probe.style.cssText = "position: absolute; width: calc(100 * var(--u))";
  document.body.appendChild(probe);
  const unit = probe.getBoundingClientRect().width / 100;
  probe.remove();
  const counts = {};
  const stages = [...document.querySelectorAll(".slide-print-stage, .slides-container > .slide")].map(node => {
    const slide = node.shadowRoot ? node.shadowRoot.querySelector(".slide") : node;
    counts[slide.id] = (counts[slide.id] ?? -1) + 1;
    return { ...measureSlide(slide), stage: counts[slide.id] };
  });
  return { unit, stages };
}

// Runs in the page, in the talk window: the same build stages. Each is entered as on the
// way back to a slide, where the engine restores the saved build without animating it.
function measureTalk() {
  const engine = window.slideEngine;
  const still = document.createElement("style");
  still.textContent = "*, *::before, *::after { transition: none !important; animation: none !important; }";
  document.head.appendChild(still);
  const bar = document.querySelector(".slide-nav").getBoundingClientRect().bottom;
  const width = Math.min(innerWidth, (innerHeight - bar) * 16 / 9), height = width * 9 / 16;
  const stages = [];
  engine.slides.forEach((slide, index) => {
    const away = index ? 0 : 1;
    engine.goTo(away);
    engine.goTo(index);
    const fragments = engine.getFragments(slide).length;
    const last = fragments + engine.getMaxSimStep(slide.id);
    for (let stage = 0; stage <= last; stage++) {
      if (stage) {
        engine.goTo(away);
        engine.slideHistory.set(slide.id, { fragment: Math.min(stage, fragments), simStep: Math.max(0, stage - fragments) });
        engine.goTo(index, { direction: "backward" });
      }
      stages.push({ ...measureSlide(slide), stage });
    }
  });
  return { stages, expected: [(innerWidth - width) / 2, bar + (innerHeight - bar - height) / 2, width, height] };
}

const READY = `(() => {
  const roots = [document, ...[...document.querySelectorAll('.slide-print-stage')].map(n => n.shadowRoot)];
  return window.slideEngine.printStagesBuilt && document.fonts.status === 'loaded'
    && roots.every(r => [...r.querySelectorAll('img')].every(i => i.complete)
      && [...r.querySelectorAll('link[rel=stylesheet]')].every(l => l.sheet));
})()`;

// The Jekyll server reloads the page when a file of the site changes: start over then
async function retry(task) {
  for (let i = 0; ; i++) {
    try {
      return await task();
    } catch (error) {
      if (i === 4 || !/navigated|context|slideEngine|of null/i.test(error.message)) throw error;
      await wait(2000);
    }
  }
}

const stagesOf = (...params) => retry(() => measureStagesOf(...params));
const checkWindow = (...params) => retry(() => measureWindow(...params));

async function measureStagesOf(tab, base, size, media, density) {
  await load(tab, `${base}/talk/${talk}/?print=steps`, size, media, density);
  await tab.until(READY, "the build stages");
  // Two equal measurements in a row: late fonts and images have settled
  let last = "";
  for (let i = 0; i < 40; i++) {
    await wait(400);
    const now = JSON.stringify(await tab.evaluate(`(() => { ${measureSlide}; return (${measureStages})(); })()`));
    if (now === last) return JSON.parse(now);
    last = now;
  }
  throw new Error(`The layout at ${size.join("x")} does not settle`);
}

const label = (stage, el) => `#${stage.id} build ${stage.stage} <${el.name}>${el.text ? ` "${el.text}"` : ""}`;
const FIELDS = ["x", "y", "width", "height", "font-size"];

// At most two lines per stage: the worst box and the first change of look. Boxes are multiplied by the scale of their side.
function compare(a, b, scaleA, scaleB, tolerance, vertical = tolerance) {
  const problems = [];
  const key = stage => `#${stage.id} build ${stage.stage}`;
  const others = new Map(b.map(stage => [key(stage), stage]));
  const extra = new Set(others.keys());
  a.forEach(stage => {
    const other = others.get(key(stage));
    extra.delete(key(stage));
    if (!other || other.elements.length !== stage.elements.length) {
      problems.push(`${key(stage)}: ${other ? "the elements differ" : "missing"}`);
      return;
    }
    let worst = null, count = 0, look = null, looks = 0;
    stage.elements.forEach((el, j) => {
      const twin = other.elements[j];
      if (el.look.join() !== twin.look.join()) {
        looks++;
        look ??= { el, was: el.look.filter(v => !twin.look.includes(v)), is: twin.look.filter(v => !el.look.includes(v)) };
      }
      el.box.forEach((value, k) => {
        const difference = twin.box[k] * scaleB - value * scaleA;
        if (Math.abs(difference) <= (k === 1 || k === 3 ? vertical : tolerance)) return;
        count++;
        if (!worst || Math.abs(difference) > Math.abs(worst.difference)) worst = { el, k, difference, value: value * scaleA };
      });
    });
    if (worst) {
      problems.push(`${label(stage, worst.el)} ${FIELDS[worst.k]} ${worst.value.toFixed(1)} ${worst.difference > 0 ? "+" : ""}${worst.difference.toFixed(1)} px (${count} values off)`);
    }
    if (look) {
      problems.push(`${label(stage, look.el)} looks different: ${look.was.join(", ") || "-"} against ${look.is.join(", ") || "-"} (${looks} elements)`);
    }
  });
  problems.push(...[...extra].map(stage => `${stage}: new`));
  return problems;
}

function overflows({ stages }, size) {
  const problems = [];
  for (const stage of stages) {
    const [right, bottom] = stage.excess;
    if (Math.max(right, bottom) > OVERFLOW_TOLERANCE) {
      problems.push(`${size.join("x")} #${stage.id} build ${stage.stage}: content larger than the slide by ${right} x ${bottom} px`);
    }
    for (const el of stage.elements) {
      const [x, y, w, h] = el.box;
      if (!el.shown || el.math) continue;
      const out = Math.max(-x, -y, x + w - stage.width, y + h - stage.height);
      if (out > OVERFLOW_TOLERANCE) {
        problems.push(`${size.join("x")} ${label(stage, el)} leaves the slide by ${out.toFixed(1)} px`);
        break;
      }
    }
  }
  return problems;
}

async function measureWindow(tab, size, printStages) {
  await load(tab, `${origin}/talk/${talk}/`, size, "screen");
  await tab.until("document.fonts.status === 'loaded' && [...document.images].every(image => image.complete)", "fonts and images");
  // Fonts used only on slides not yet shown are not loaded by themselves
  await tab.evaluate("Promise.all([...document.fonts].map(font => font.load().catch(() => {}))).then(() => true)");
  await wait(500); // simulations register after the page has loaded
  const { stages, expected } = await tab.evaluate(`(() => { ${measureSlide}; return (${measureTalk})(); })()`);
  const problems = stages
    .filter(stage => stage.at.some((value, k) => Math.abs(value - expected[k]) > 1))
    .map(stage => `#${stage.id} build ${stage.stage}: box ${stage.at.map(v => v.toFixed(1))}, expected ${expected.map(v => v.toFixed(1))}`);
  problems.push(...compare(printStages, stages, 1, 1, WINDOW_TOLERANCE));
  return [...problems.map(p => `${size.join("x")} ${p}`), ...overflows({ stages }, size)];
}

checkSource();
const chrome = await startChrome();
let server;
try {
  const tab = await openTab(chrome.port);
  await tab.send("Page.enable");
  const printed = await stagesOf(tab, origin, REFERENCE, "print");
  const total = printed.stages.reduce((sum, stage) => sum + stage.elements.length, 0);
  console.log(`${printed.stages.length} build stages, ${total} elements`);

  if (beforeDir) {
    server = await serveOverlay(path.resolve(beforeDir));
    const before = await stagesOf(tab, `http://localhost:${server.address().port}`, REFERENCE, "print");
    result("before", compare(before.stages, printed.stages, 1, 1, BEFORE_TOLERANCE),
      `same colours and visibility, boxes and font sizes within ${BEFORE_TOLERANCE} px on the 1920x1080 page`);
  }

  const invariance = [], overflow = overflows(printed, ["print"]), windows = [];
  for (const size of [REFERENCE, ...WINDOWS]) {
    const here = await stagesOf(tab, origin, size, "screen");
    invariance.push(...compare(printed.stages, here.stages, 1, printed.unit / here.unit, INVARIANCE_TOLERANCE, VERTICAL_TOLERANCE)
      .map(p => `${size.join("x")} ${p}`));
    overflow.push(...overflows(here, size));
    windows.push(...await checkWindow(tab, size, here.stages));
  }
  const shapes = [REFERENCE, ...WINDOWS].map(size => size.join("x")).join(", ");
  result("invariance", invariance, `same layout (sideways ${INVARIANCE_TOLERANCE} px, vertically ${VERTICAL_TOLERANCE} px of a 1920 px wide slide) at ${shapes}`);
  result("overflow", overflow, "no content leaves its slide");
  result("window", windows, "every slide is the centered 16:9 box, and every build looks as in the print view");
} finally {
  server?.close();
  await chrome.stop();
}
if (jsonFile) fs.writeFileSync(jsonFile, JSON.stringify(report, null, 2));
process.exit(failed ? 1 : 0);
