class GrowthDeck extends HTMLElement {
  private controller?: AbortController;
  disconnectedCallback() {
    this.controller?.abort();
  }
  connectedCallback() {
    this.controller?.abort();
    this.controller = new AbortController();
    const { signal } = this.controller;
    const slides = Array.from(
      this.querySelectorAll<HTMLElement>("main > section")
    );
    const main = this.querySelector("main")!;
    const paging = this.querySelector<HTMLElement>(".paging")!;
    const menu = this.querySelector<HTMLDetailsElement>(".index")!;
    const toggle = this.querySelector<HTMLButtonElement>(".toggle")!;
    const full = this.querySelector<HTMLButtonElement>(".fullscreen")!;
    const back = this.querySelector<HTMLButtonElement>(".prev")!;
    const next = this.querySelector<HTMLButtonElement>(".next")!;
    const counter = this.querySelector(".counter")!;
    const copy = this.querySelector<HTMLButtonElement>(".copy")!;
    const switches = this.querySelectorAll<HTMLElement>(".metric-switch");
    let current = 0,
      reading = false,
      metric = 0;
    const updateMetric = (n: number) => {
      metric = n;
      switches.forEach(bar => {
        bar.hidden = reading;
        bar
          .querySelectorAll("button")
          .forEach((el, i) =>
            el.setAttribute("aria-pressed", String(i === metric))
          );
        bar
          .parentElement!.querySelectorAll<HTMLElement>(".board")
          .forEach((el, i) => (el.hidden = !reading && i !== metric));
      });
    };
    const show = (hash: string, reset = true) => {
      const target = document.getElementById(hash.slice(1));
      const slide = target?.closest("section");
      current = Math.max(
        0,
        slides.findIndex(s => s === slide)
      );
      slides.forEach((s, i) => (s.hidden = !reading && i !== current));
      menu.open = false;
      this.querySelectorAll("a[aria-current]").forEach(a =>
        a.removeAttribute("aria-current")
      );
      this.querySelectorAll('a[href="#p' + (current + 1) + '"]').forEach(a =>
        a.setAttribute("aria-current", "page")
      );
      this.querySelectorAll(".moments li").forEach(li =>
        li.classList.toggle("spot", li === target)
      );
      back.disabled = current === 0;
      next.textContent =
        current === slides.length - 1 ? "回到封面 ↑" : "下一页 →";
      next.setAttribute(
        "aria-label",
        current === slides.length - 1 ? "回到封面" : "下一页"
      );
      counter.textContent =
        String(current + 1).padStart(2, "0") + " / " + slides.length;
      if (reset) {
        if (reading || target?.matches(".moments li"))
          (target || slides[current]).scrollIntoView({
            block: reading ? "start" : "nearest",
          });
        else {
          window.scrollTo(0, 0);
          this.scrollTop = 0;
        }
      }
    };
    const move = (hash: string) => {
      if (location.hash !== hash) history.replaceState(history.state, "", hash);
      show(hash);
    };
    const step = (delta: number) => {
      if (current + delta >= 0)
        move("#p" + (((current + delta) % slides.length) + 1));
    };
    this.classList.add("enhanced");
    paging.hidden = toggle.hidden = copy.hidden = false;
    full.hidden = !document.fullscreenEnabled;
    updateMetric(metric);
    show(location.hash, !!location.hash);
    window.addEventListener("hashchange", () => show(location.hash), {
      signal,
    });
    this.addEventListener(
      "click",
      e => {
        const el = e.target;
        if (!(el instanceof Element)) return;
        const link = el.closest('a[href^="#"]');
        if (link && !e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
          e.preventDefault();
          e.stopPropagation();
          move(link.getAttribute("href")!);
          main.focus({ preventScroll: true });
        }
        const btn = el.closest<HTMLButtonElement>("button[data-metric]");
        if (btn) updateMetric(Number(btn.dataset.metric));
        if (!menu.contains(el)) menu.open = false;
      },
      { signal }
    );
    back.onclick = () => step(-1);
    next.onclick = () => step(1);
    toggle.onclick = () => {
      if (reading) {
        current = slides.reduce(
          (best, el, i) =>
            el.getBoundingClientRect().top < innerHeight * 0.45 ? i : best,
          0
        );
      }
      reading = !reading;
      this.classList.toggle("reading", reading);
      toggle.textContent = reading ? "逐页演示" : "连续阅读";
      paging.hidden = reading;
      updateMetric(metric);
      move("#p" + (current + 1));
    };
    full.onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await this.requestFullscreen();
      } catch {
        full.hidden = true;
      }
    };
    document.addEventListener(
      "fullscreenchange",
      () => {
        full.title = document.fullscreenElement ? "退出全屏" : "全屏";
        full.setAttribute("aria-label", full.title);
      },
      { signal }
    );
    copy.onclick = async () => {
      const text = this.querySelector("blockquote")!;
      const feedback = this.querySelector(".feedback")!;
      try {
        await navigator.clipboard.writeText(text.textContent!.trim());
        feedback.textContent = "已复制";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(text);
        getSelection()?.removeAllRanges();
        getSelection()?.addRange(range);
        feedback.textContent = "文本已选中，请手动复制";
      }
    };
    document.addEventListener(
      "keydown",
      e => {
        if (
          e.altKey ||
          e.ctrlKey ||
          e.metaKey ||
          e.shiftKey ||
          e.defaultPrevented
        )
          return;
        if (menu.open) {
          if (e.key === "Escape") {
            menu.open = false;
            menu.querySelector("summary")!.focus();
          }
          return;
        }
        if (reading) return;
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          step(e.key === "ArrowRight" ? 1 : -1);
        }
      },
      { signal }
    );
    let start: Touch | null = null;
    main.addEventListener(
      "touchstart",
      e => {
        start = e.touches.length === 1 ? e.touches[0] : null;
      },
      { passive: true, signal }
    );
    main.addEventListener(
      "touchend",
      e => {
        if (
          !start ||
          reading ||
          e.touches.length ||
          window.visualViewport?.scale !== 1
        )
          return;
        const dx = e.changedTouches[0].clientX - start.clientX,
          dy = e.changedTouches[0].clientY - start.clientY;
        if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy))
          step(dx < 0 ? 1 : -1);
        start = null;
      },
      { passive: true, signal }
    );
  }
}
if (!customElements.get("x-growth"))
  customElements.define("x-growth", GrowthDeck);
