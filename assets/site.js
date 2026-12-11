/* Nardy Atelier home: drives the scroll scenes in home.css. No dependencies, no requests.
   For each [data-scene] it writes --p, the scroll progress through the scene (0 when its stage
   pins, 1 when it lets go). Everything else is CSS. With reduced motion it does nothing and the
   page stays a plain, complete page. */
(() => {
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const scenes = [...document.querySelectorAll("[data-scene]")];
  const hero = document.querySelector(".hero");
  const hs = [...document.querySelectorAll("[data-hscroll]")];

  // Split a text into word spans, so each word can light up on its own. Words stay whole, so
  // Arabic and Armenian keep their shaping; the spaces stay text nodes.
  for (const el of document.querySelectorAll("[data-words]")) {
    const parts = el.textContent.trim().split(/(\s+)/);
    el.textContent = "";
    let i = 0;
    for (const w of parts) {
      if (!w.trim()) { el.append(w); continue; }
      const s = document.createElement("span");
      s.className = "w";
      s.textContent = w;
      s.style.setProperty("--i", i++);
      el.append(s);
    }
    el.style.setProperty("--n", i);
  }

  let vh = innerHeight;
  let on = false;
  let queued = false;

  // Where the closed box starts: its lid's top edge a little below the hero text, whatever the
  // language or the screen, but never so low that less than an eighth of the screen shows it.
  function placeBox() {
    const box = hero && hero.querySelector(".box");
    const text = hero && hero.querySelector(".hero-text");
    if (!box || !text) return;
    if (!on) { box.style.removeProperty("--y0"); return; }
    const s0 = parseFloat(getComputedStyle(box).getPropertyValue("--s0")) || 0.5;
    const textBottom = text.offsetTop + text.offsetHeight;          // layout box, before any transform
    const centre = box.offsetTop + box.offsetHeight / 2;
    const lidHalf = (box.offsetHeight * s0) / 2;
    const gap = Math.max(28, vh * 0.045);
    const want = textBottom + gap - (centre - lidHalf);
    const most = vh * 0.88 - (centre - lidHalf);
    box.style.setProperty("--y0", `${Math.round(Math.min(want, most))}px`);
  }

  function size() {
    vh = innerHeight;
    placeBox();
    for (const s of hs) {
      const strip = s.querySelector(".skins");
      if (!on) {
        s.style.removeProperty("height");
        s.removeAttribute("data-hscroll-ready");
        continue;
      }
      s.setAttribute("data-hscroll-ready", "");
      // travel = the cards' full extent plus the gutter at both ends, minus the screen
      const items = strip.children;
      const first = items[0].getBoundingClientRect();
      const last = items[items.length - 1].getBoundingClientRect();
      const gutter = parseFloat(getComputedStyle(strip).paddingInlineStart) || 0;
      const extent = Math.max(first.right, last.right) - Math.min(first.left, last.left);
      const dx = Math.max(0, Math.round(extent + 2 * gutter - strip.clientWidth));
      s.style.setProperty("--dx", dx);
      // one pixel of sideways travel per pixel of scroll, plus a short hold at each end
      s.style.height = `${Math.round(vh * 1.5 + dx)}px`;
    }
    frame();
  }

  function frame() {
    queued = false;
    if (!on) return;
    for (const s of scenes) {
      const r = s.getBoundingClientRect();
      const span = r.height - vh;
      const p = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : r.top < 0 ? 1 : 0;
      s.style.setProperty("--p", p.toFixed(4));
    }
    if (hero) root.classList.toggle("past-hero", hero.getBoundingClientRect().bottom < vh * 0.6);
  }

  function request() {
    if (!queued) { queued = true; requestAnimationFrame(frame); }
  }

  // Rise-in for .rv elements, once each.
  const io = "IntersectionObserver" in window
    ? new IntersectionObserver((entries) => {
        for (const en of entries) if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      }, { rootMargin: "0px 0px -12% 0px" })
    : null;

  function mode() {
    on = !calm.matches;
    root.classList.toggle("motion", on);
    if (!on) {
      for (const s of scenes) s.style.removeProperty("--p");
      root.classList.remove("past-hero");
    }
    for (const el of document.querySelectorAll(".rv")) {
      if (on && io) io.observe(el); else el.classList.add("in");
    }
    size();
  }

  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", size);
  calm.addEventListener?.("change", mode);
  // the strip's width is known only once its images have a size; they have width/height, but fonts can still move it
  addEventListener("load", size);
  document.fonts?.ready.then(size);
  mode();
})();
