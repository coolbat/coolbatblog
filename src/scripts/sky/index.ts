import { createFlight, type Flight } from "./flight";
import { createRenderer } from "./renderer";
type Body = { name: string; en: string; icon: string };
const clamp = (n: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, n));
const ease = (n: number) => {
  n = clamp(n, 0, 1);
  return n * n * (3 - 2 * n);
};

function mount(root: HTMLElement) {
  const hero = root.closest<HTMLElement>(".home-hero")!;
  const art = root.querySelector<HTMLElement>(".planet-art")!;
  const canvas = art.querySelector<HTMLCanvasElement>(".globe")!;
  const starfield = hero.querySelector<HTMLCanvasElement>(".dust")!;
  const foreground = hero.querySelector<HTMLCanvasElement>(".transit")!;
  const far = starfield.getContext("2d"),
    near = foreground.getContext("2d");
  const image = art.querySelector<HTMLImageElement>("img")!;
  const night = hero.querySelector<HTMLImageElement>(".night-field img")!;
  const theater = hero.querySelector<HTMLButtonElement>(".theater")!;
  const control = root.querySelector<HTMLElement>(".sky-controls")!;
  const bodies: Body[] = JSON.parse(control.dataset.planets!);
  const live = root.querySelector<HTMLElement>('[role="status"]')!;
  const draggable = root.querySelector<HTMLButtonElement>(".pilot")!;
  const abort = new AbortController();
  const signal = abort.signal;
  const original = image.srcset;
  let expanded = false;
  const locked: HTMLElement[] = [];
  function panorama(open: boolean) {
    if (expanded === open) return;
    expanded = open;
    hero.toggleAttribute("data-panorama", open);
    theater.ariaPressed = String(open);
    theater.ariaLabel = theater.title = open ? "退出全景" : "全景观星";
    if (open) {
      hero.setAttribute("role", "dialog");
      hero.setAttribute("aria-modal", "true");
      hero.setAttribute("aria-label", "全景观星");
      hero.removeAttribute("aria-labelledby");
      document
        .querySelectorAll<HTMLElement>(
          ".home-header, .home-shell > :not(.home-hero), .site-footer"
        )
        .forEach(el => {
          if (!el.inert) {
            locked.push(el);
            el.inert = true;
          }
        });
    } else {
      hero.removeAttribute("role");
      hero.removeAttribute("aria-modal");
      hero.removeAttribute("aria-label");
      hero.setAttribute("aria-labelledby", "home-title");
      locked.splice(0).forEach(el => (el.inert = false));
    }
    mouseoverX = mouseoverY = 0;
    if (!signal.aborted) {
      resize();
      theater.focus({ preventScroll: true });
    }
  }
  theater.addEventListener("click", () => panorama(!expanded), { signal });
  document.addEventListener(
    "keydown",
    e => {
      if (!expanded) return;
      if (e.key === "Escape") panorama(false);
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        step(e.key === "ArrowLeft" ? -1 : 1);
      }
      if (e.key === "Tab") {
        const buttons = [
          ...hero.querySelectorAll<HTMLButtonElement>(
            "button:not([disabled]):not([hidden])"
          ),
        ];
        const first = buttons[0],
          end = buttons[buttons.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          end.focus();
        }
        if (!e.shiftKey && document.activeElement === end) {
          e.preventDefault();
          first.focus();
        }
      }
    },
    { signal }
  );
  const flight = createFlight();
  const prefersStatic = () =>
    document.documentElement.dataset.motionPaused !== "false";
  const model = { width: 0, height: 0, cx: 0, cy: 0, span: 0 };
  let renderer: ReturnType<typeof createRenderer> = null;
  let world = 0,
    target = 0;
  let t = 0,
    spin = 0,
    travel = 0.12,
    transition = -5,
    initial = true;
  let tilt = 0,
    velocity = 0,
    mouseoverX = 0,
    mouseoverY = 0,
    px = 0,
    py = 0;
  let lastX = 0,
    lastY = 0,
    travelled = 0,
    pointer = -1;
  let visible = false,
    reduced = prefersStatic();
  let timer = 0,
    last = 0,
    nextAt = 18,
    frames = 0,
    slowFrames = 0,
    detail = 1;
  let air = false,
    changing = false,
    loading = 0;
  const label = root.querySelector<HTMLElement>(".star-label")!;
  const latin = root.querySelector<HTMLElement>(".latin")!;
  const sign = root.querySelector<HTMLElement>(".planet-sign")!;
  const key = root.querySelector<HTMLElement>(".sky-label")!;
  const frame = root.querySelector<HTMLElement>(".world-frame")!;

  function resize() {
    const r = hero.getBoundingClientRect(),
      a = art.getBoundingClientRect();
    model.width = r.width;
    model.height = r.height;
    model.cx = a.left + a.width / 2 - r.left;
    model.cy = a.top + a.height / 2 - r.top;
    model.span = a.width;
    if (!r.width || !a.width) return;
    // Two sparse particle planes and a separate shader buffer. Cap pixel
    // count independently so large desktops never allocate three 4K buffers.
    const scale =
      Math.min(
        devicePixelRatio || 1,
        1.5,
        Math.sqrt(1050000 / (r.width * r.height))
      ) * Math.sqrt(detail);
    for (const layer of [starfield, foreground]) {
      layer.width = Math.ceil(r.width * scale);
      layer.height = Math.ceil(r.height * scale);
      layer.getContext("2d")?.setTransform(scale, 0, 0, scale, 0, 0);
    }
    const density =
      Math.min(devicePixelRatio || 1, 1.65, (expanded ? 1130 : 900) / a.width) *
      detail;
    canvas.width = Math.ceil(a.width * 1.18 * density);
    canvas.height = Math.ceil(a.height * 1.44 * density);
    if (visible) render(0);
  }
  function updatePoster(index: number) {
    const serial = ++loading;
    const poster = new Image();
    if (index === 0) {
      poster.sizes = image.sizes;
      poster.srcset = original;
    }
    poster.src = "/home/" + bodies[index].en.toLowerCase() + ".webp";
    poster
      .decode()
      .then(() => {
        if (serial !== loading || signal.aborted) return;
        image.srcset = poster.srcset;
        image.src = poster.src;
        if (!renderer) {
          labelWorld(index);
          if (reduced && visible) render(0);
        }
      })
      .catch(() => {
        if (serial === loading)
          live.textContent = "行星插画暂时无法加载，请稍后再试。";
      });
  }
  function labelWorld(index: number) {
    world = index;
    const body = bodies[index];
    label.textContent = body.name;
    latin.textContent = body.en;
    sign.textContent = body.icon;
    root.dataset.world = body.en;
    if (changing) live.textContent = body.name;
    changing = false;
  }
  function arrive() {
    if (renderer) labelWorld(target);
    else updatePoster(target);
  }
  function step(delta: number, manual = true) {
    target = (target + delta + bodies.length) % bodies.length;
    if (manual) {
      nextAt = Infinity;
      changing = true;
    } else nextAt = t + (target === 0 ? 18 : 12);
    transition = t;
    initial = false;
    air = true;
    velocity = 0;
    if (reduced || !visible) {
      air = false;
      transition = -5;
      arrive();
      render(0);
    }
  }

  function render(dt: number) {
    if (!model.span) return;
    const { width, height, span, cx, cy } = model;
    t += dt;
    if (
      t > nextAt &&
      pointer === -1 &&
      !reduced &&
      !root.contains(document.activeElement)
    )
      step(1, false);
    const since = t - transition;
    if (air && since >= 0.54) {
      air = false;
      arrive();
      tilt = 0;
    }
    const intro = initial && !reduced ? 1 - ease(t / 2) : 0;
    const warp = reduced
      ? 0
      : initial
        ? Math.pow(intro, 1.8)
        : ease(since / 0.54) * (1 - ease((since - 0.54) / 0.94));
    const speed = world === 1 ? 0.27 : world === 2 ? 0.32 : 0.24;
    spin += (speed + velocity + warp * 2.3) * dt;
    travel += (0.038 + 0.85 * warp) * dt;
    velocity *= Math.exp(-2.6 * dt);
    const inertia = 1 - Math.exp(-5 * dt);
    px += (mouseoverX - px) * inertia;
    py += (mouseoverY - py) * inertia;
    if (pointer === -1) {
      tilt *= Math.exp(-0.58 * dt);
    }
    const driftX = span * (0.012 * Math.sin(t * 0.46) + px * 0.027);
    const driftY = span * (0.018 * Math.cos(t * 0.64) + py * 0.019);
    const approach = initial ? 1 + 0.18 * intro : 1 - warp * 0.86;
    const scale = approach * (1 + 0.024 * Math.sin(t * 0.79));
    const axis = [0.377, -0.204, 0.376][world];
    const roll =
      axis +
      (renderer ? 0.107 : 0) * Math.sin(t * 0.536) +
      tilt * 0.38 -
      px * 0.058 -
      0.26 * intro +
      warp * 0.2;
    const inclination = clamp(
      [0.274, 0.142, 0.207][world] +
        0.084 * Math.sin(t * 0.79 - 0.2) +
        tilt +
        py * 0.055,
      0.103,
      0.53
    );
    const f: Flight = {
      width,
      height,
      world,
      roll,
      inclination,
      spin,
      time: t,
      radius: (span / [4.79, 4.28, 4.46][world]) * scale,
      x: cx + driftX,
      y: cy + driftY,
      travel,
      warp,
      panX: px,
      panY: py,
      panorama: expanded,
    };
    frame.style.transform = "translate3d(" + driftX + "px," + driftY + "px,0)";
    night.style.transform =
      "translate3d(" +
      (-px * 12 + Math.sin(t * 0.15) * 8) +
      "px," +
      (-py * 7 + Math.sin(t * 0.26) * 6) +
      "px,0) scale(" +
      (1.049 + 0.036 * warp) +
      ")";
    if (renderer) {
      renderer.draw(f, span * 1.18, span * 0.6 * 1.44);
      root.classList.add("rendered");
    } else {
      f.roll = axis;
      f.inclination = 0.275;
      image.style.transform = "scale(" + scale + ")";
      image.style.opacity = String(1 - warp * 0.85);
    }
    if (far && near) {
      far.clearRect(0, 0, width, height);
      near.clearRect(0, 0, width, height);
      flight.space(far, f);
      far.save();
      near.save();
      far.translate(f.x, f.y);
      near.translate(f.x, f.y);
      flight.orbits(far, f, false);
      flight.orbits(near, f, true);
      far.restore();
      near.restore();
    }
    key.style.setProperty(
      "--until",
      String(
        isFinite(nextAt)
          ? clamp(1 - (nextAt - t) / (world === 0 ? 18 : 12), 0, 1)
          : 1
      )
    );
  }

  function tick(now: number) {
    timer = 0;
    if (!visible || reduced || document.hidden || signal.aborted) return;
    const elapsed = last ? now - last : 0;
    if (!last || elapsed >= 1000 / 42 - 1) {
      if (elapsed > 49) slowFrames++;
      if (++frames === 75) {
        if (slowFrames > 24 && detail > 0.71) {
          detail = 0.7;
          resize();
        }
        frames = slowFrames = 0;
      }
      last = now;
      render(Math.min(elapsed / 1000, 0.086));
    }
    timer = requestAnimationFrame(tick);
  }
  function sync() {
    const playing = visible && !document.hidden && !signal.aborted;
    reduced = prefersStatic();
    hero.toggleAttribute("data-running", playing && !reduced);
    cancelAnimationFrame(timer);
    timer = 0;
    last = 0;
    if (!playing) return;
    if (reduced) {
      const settling = air || initial || t - transition < 1.48;
      initial = false;
      transition = -5;
      // Finish a flyby before pausing so the planet stays large enough to see.
      if (air) {
        air = false;
        arrive();
      }
      if (settling && (renderer || t > 0)) render(0);
      return;
    }
    if (!renderer && !root.hasAttribute("data-fallback")) {
      renderer = createRenderer(canvas);
      if (!renderer) root.dataset.fallback = "";
    }
    timer = requestAnimationFrame(tick);
  }

  function move(event: PointerEvent) {
    if (event.pointerType === "touch" || reduced || pointer !== -1) return;
    const r = hero.getBoundingClientRect();
    mouseoverX = clamp(((event.clientX - r.x) / r.width) * 2 - 1, -1, 1);
    mouseoverY = clamp(((event.clientY - r.y) / r.height) * 2 - 1, -1, 1);
  }
  hero.addEventListener("pointermove", move, { signal, passive: true });
  hero.addEventListener(
    "pointerleave",
    () => {
      mouseoverX = mouseoverY = 0;
    },
    { signal }
  );
  draggable.addEventListener(
    "pointerdown",
    event => {
      travelled = 0;
      if (reduced || pointer !== -1 || event.button !== 0) return;
      pointer = event.pointerId;
      lastX = event.clientX;
      lastY = event.clientY;
      velocity = 0;
      draggable.setPointerCapture(pointer);
    },
    { signal }
  );
  draggable.addEventListener(
    "pointermove",
    event => {
      if (event.pointerId !== pointer) return;
      const dx = event.clientX - lastX,
        dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      travelled += Math.abs(dx) + Math.abs(dy);
      spin += (dx * 6.5) / model.span;
      velocity = clamp(dx * 0.19, -3.2, 3.2);
      tilt = clamp(tilt + (dy * 1.5) / model.span, -0.21, 0.23);
      if (travelled > 6) nextAt = Infinity;
    },
    { signal }
  );
  draggable.addEventListener("lostpointercapture", () => (pointer = -1), {
    signal,
  });
  draggable.addEventListener(
    "click",
    event => {
      if (event.detail === 0 || travelled < 7 || reduced) step(1);
    },
    { signal }
  );
  control.addEventListener(
    "click",
    e => {
      const btn = (e.target as Element).closest("button");
      if (btn) step(Number(btn.dataset.step));
    },
    { signal }
  );
  canvas.addEventListener(
    "webglcontextlost",
    event => {
      event.preventDefault();
      renderer = null;
      root.dataset.fallback = "";
      root.classList.remove("rendered");
      updatePoster(world);
    },
    { signal }
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      delete root.dataset.fallback;
      sync();
    },
    { signal }
  );
  document.addEventListener("visibilitychange", sync, { signal });
  const motion = new MutationObserver(sync);
  motion.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-motion-paused"],
  });
  const onScreen = new IntersectionObserver(
    entries => {
      visible =
        entries[0].isIntersecting && entries[0].intersectionRatio >= 0.14;
      sync();
    },
    { threshold: [0, 0.14] }
  );
  const layout = new ResizeObserver(resize);
  onScreen.observe(hero);
  layout.observe(hero);
  layout.observe(art);
  resize();
  control.hidden = false;
  draggable.hidden = false;
  theater.hidden = false;
  return () => {
    abort.abort();
    panorama(false);
    motion.disconnect();
    onScreen.disconnect();
    layout.disconnect();
    cancelAnimationFrame(timer);
    renderer?.destroy();
  };
}

class PlanetView extends HTMLElement {
  stop?: () => void;
  connectedCallback() {
    this.stop?.();
    this.stop = mount(this);
  }
  disconnectedCallback() {
    this.stop?.();
  }
}
if (!customElements.get("planet-view"))
  customElements.define("planet-view", PlanetView);
