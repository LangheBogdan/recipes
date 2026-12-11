import { filterAndSortRecipes } from "./search-core.mjs";
import { initConversionDialog } from "./conversions.mjs";
import { initAnalytics } from "./analytics.mjs";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const invLerp = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
const smoothstep = (a, b, v) => {
  const t = invLerp(a, b, v);
  return t * t * (3 - 2 * t);
};

// Transition windows (non-overlapping, continuous one-way physical wipes)
const T1 = { start: 0.15, end: 0.21 }; // S1 -> S2: Vertical oak pillar (Right -> Left)
const T2 = { start: 0.36, end: 0.42 }; // S2 -> S3: Horizontal oak counter (Bottom -> Top)
const T3 = { start: 0.58, end: 0.64 }; // S3 -> S4: Symmetrical oak shutters (Close & Part)
const T4 = { start: 0.80, end: 0.86 }; // S4 -> S5: Vertical oatmeal linen drape (Left -> Right)

const STAGE_OVERSCAN = 1.08;
const ASPECT_16_9 = 16 / 9;

function parseParams() {
  const sp = new URLSearchParams(window.location.search);
  const pRaw = sp.get("p");
  const pVal = pRaw !== null ? Number(pRaw) : null;
  return {
    forcedP: Number.isFinite(pVal) ? clamp(pVal, 0, 1) : null,
    screenshot: sp.get("screenshot") === "1",
    reducedMotionParam: sp.get("reducedMotion") === "1",
  };
}

function createController() {
  const params = parseParams();
  const mqReduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mqCoarse = window.matchMedia("(pointer: coarse)");

  const isReducedMotion = () => params.reducedMotionParam || mqReduced.matches;
  const allowPointer = () => !isReducedMotion() && !mqCoarse.matches && !params.screenshot;

  const loader = document.getElementById("stage-loader");
  const header = document.getElementById("corner-header");
  const brandBtn = document.getElementById("brand-top-btn");
  const canvas = document.getElementById("stage-canvas");
  const scrollTrack = document.getElementById("scroll-track");

  const scenes = {
    1: document.getElementById("scene-1"),
    2: document.getElementById("scene-2"),
    3: document.getElementById("scene-3"),
    4: document.getElementById("scene-4"),
    5: document.getElementById("scene-5"),
  };

  const layers = {
    s1Scene: document.getElementById("s1-scene"),
    s1Mid: document.getElementById("s1-mid"),
    s1Near: document.getElementById("s1-near"),
    coverTitle: document.getElementById("cover-title-layer"),

    s2Scene: document.getElementById("s2-scene"),
    s2Mid: document.getElementById("s2-mid"),
    s2Near: document.getElementById("s2-near"),

    s3Scene: document.getElementById("s3-scene"),
    s3Mid: document.getElementById("s3-mid"),
    s3Near: document.getElementById("s3-near"),

    s4Scene: document.getElementById("s4-scene"),
    s4Mid: document.getElementById("s4-mid"),
    s4Near: document.getElementById("s4-near"),

    s5Scene: document.getElementById("s5-scene"),
    s5Mid: document.getElementById("s5-mid"),
    s5Near: document.getElementById("s5-near"),

    w1Pillar: document.getElementById("w1-pillar"),
    w2Counter: document.getElementById("w2-counter"),
    w3Left: document.getElementById("w3-shutter-left"),
    w3Right: document.getElementById("w3-shutter-right"),
    w4Linen: document.getElementById("w4-linen"),
  };

  const beats = {
    1: document.getElementById("beat-1"),
    2: document.getElementById("beat-2"),
    3: document.getElementById("beat-3"),
    4: document.getElementById("beat-4"),
    5: document.getElementById("beat-5"),
  };

  let targetP = params.forcedP ?? 0;
  let currentP = targetP;
  let ptrX = 0;
  let ptrY = 0;
  let curPtrX = 0;
  let curPtrY = 0;
  let rafId = 0;

  function sizeStageCanvas() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let w;
    let h;
    if (vw / vh >= ASPECT_16_9) {
      w = vw * STAGE_OVERSCAN;
      h = w / ASPECT_16_9;
    } else {
      h = vh * STAGE_OVERSCAN;
      w = h * ASPECT_16_9;
    }
    canvas.style.setProperty("--canvas-w", `${w.toFixed(1)}px`);
    canvas.style.setProperty("--canvas-h", `${h.toFixed(1)}px`);
  }

  function setLayerTransform(el, txPct, tyPct, scale = 1, blurPx = 0) {
    el.style.transform = `translate3d(${txPct.toFixed(3)}%, ${tyPct.toFixed(3)}%, 0) scale(${scale.toFixed(4)})`;
    if (blurPx > 0.05) {
      el.style.filter = `blur(${blurPx.toFixed(2)}px)`;
    } else if (el.style.filter && el.style.filter !== "none") {
      el.style.filter = "none";
    }
  }

  function setSceneActive(sceneNum, active, zIndex = 10, clipPath = "none") {
    const el = scenes[sceneNum];
    if (!active) {
      el.classList.remove("is-active");
      el.style.visibility = "hidden";
      el.style.zIndex = "";
      el.style.clipPath = "none";
      for (const img of el.querySelectorAll("img")) {
        img.style.willChange = "auto";
        if (img.style.filter && img.style.filter !== "none") {
          img.style.filter = "none";
        }
      }
      return;
    }
    el.classList.add("is-active");
    el.style.visibility = "visible";
    el.style.zIndex = String(zIndex);
    el.style.clipPath = clipPath;
    for (const img of el.querySelectorAll("img")) {
      img.style.willChange = "transform";
    }
  }

  function setWipeHidden(el) {
    el.style.visibility = "hidden";
    el.style.willChange = "auto";
  }

  function setBeatState(el, opacity, dyPx = 0) {
    const visible = opacity > 0.015;
    if (visible) {
      el.classList.add("is-visible");
      el.removeAttribute("inert");
      el.style.opacity = opacity.toFixed(3);
      el.style.marginTop = `${dyPx.toFixed(1)}px`;
    } else {
      el.classList.remove("is-visible");
      el.setAttribute("inert", "");
      el.style.opacity = "0";
      el.style.marginTop = "0px";
    }
  }

  function renderAt(p, px, py) {
    const reduced = isReducedMotion();
    const m = reduced ? 0 : 1;
    const pX = reduced ? 0 : px;
    const pY = reduced ? 0 : py;

    // 1. Minimal corner header: hidden at p = 0, reveals once scrolling begins
    const showHeader = p >= 0.032;
    if (showHeader) {
      header.classList.remove("is-hidden");
      header.removeAttribute("inert");
    } else {
      header.classList.add("is-hidden");
      header.setAttribute("inert", "");
    }

    // Adaptive light/dark ink theme based on active dominant scene
    const isDarkScene =
      (p >= (T2.start + T2.end) * 0.5 && p < (T3.start + T3.end) * 0.5) ||
      p >= (T4.start + T4.end) * 0.5;
    header.classList.toggle("is-dark-scene", isDarkScene);
    header.classList.toggle("is-light-scene", !isDarkScene);

    // 2. Determine active scenes and strict clip-paths (zero pre-wipe flashes)
    const t1 = invLerp(T1.start, T1.end, p);
    const t2 = invLerp(T2.start, T2.end, p);
    const t3 = invLerp(T3.start, T3.end, p);
    const t4 = invLerp(T4.start, T4.end, p);

    const inT1 = p > T1.start && p < T1.end;
    const inT2 = p > T2.start && p < T2.end;
    const inT3 = p > T3.start && p < T3.end;
    const inT4 = p > T4.start && p < T4.end;

    // Scene 1 active on [0, T1.end)
    const s1Active = p < T1.end;
    // Scene 2 active strictly inside T1 wipe through T2.end
    const s2Active = p > T1.start && p < T2.end;
    // Scene 3 active strictly inside T2 wipe through T3 midpoint
    const s3Midpoint = (T3.start + T3.end) * 0.5;
    const s3Active = p > T2.start && p < s3Midpoint;
    // Scene 4 active strictly from T3 midpoint (hidden behind closed oak shutters) through T4.end
    const s4Active = p >= s3Midpoint && p < T4.end;
    // Scene 5 active strictly inside T4 wipe through 1.0
    const s5Active = p > T4.start;

    // 3. Transition Wipe Geometry (verified against inspect-alpha solid spines)
    // T1: w1-pillar (solid X: 36.20%..64.43%, center 50.3%) Right -> Left
    let s2Clip = "none";
    if (inT1) {
      const tx = lerp(66, -66, t1);
      const seamPct = clamp(50.3 + tx, 0, 100);
      s2Clip = `inset(0 0 0 ${seamPct.toFixed(3)}%)`;
      layers.w1Pillar.style.visibility = "visible";
      layers.w1Pillar.style.willChange = "transform";
      layers.w1Pillar.style.transform = `translate3d(${tx.toFixed(3)}%, 0, 0) scale(1.04)`;
    } else {
      setWipeHidden(layers.w1Pillar);
    }

    // T2: w2-counter (solid Y: 33.56%..66.53%, center 50.0%) Bottom -> Top
    let s3Clip = "none";
    if (inT2) {
      const ty = lerp(68, -68, t2);
      const seamPct = clamp(50.0 + ty, 0, 100);
      s3Clip = `inset(${seamPct.toFixed(3)}% 0 0 0)`;
      layers.w2Counter.style.visibility = "visible";
      layers.w2Counter.style.willChange = "transform";
      layers.w2Counter.style.transform = `translate3d(0, ${ty.toFixed(3)}%, 0) scale(1.04)`;
    } else {
      setWipeHidden(layers.w2Counter);
    }

    // T3: Symmetrical parting oak shutters (each 25.36% wide; scaleX(2.08) -> 52.7% width)
    if (inT3) {
      let doorTravel;
      if (t3 < 0.44) {
        doorTravel = 1 - smoothstep(0, 0.44, t3); // 1 (offscreen) -> 0 (closed)
      } else if (t3 <= 0.56) {
        doorTravel = 0; // fully closed overlap across center seam
      } else {
        doorTravel = smoothstep(0.56, 1, t3); // 0 (closed) -> 1 (offscreen)
      }
      const leftTx = -56 * doorTravel;
      const rightTx = 56 * doorTravel;
      layers.w3Left.style.visibility = "visible";
      layers.w3Right.style.visibility = "visible";
      layers.w3Left.style.willChange = "transform";
      layers.w3Right.style.willChange = "transform";
      layers.w3Left.style.transform = `translate3d(${leftTx.toFixed(3)}%, 0, 0) scaleX(2.08)`;
      layers.w3Right.style.transform = `translate3d(${rightTx.toFixed(3)}%, 0, 0) scaleX(2.08)`;
    } else {
      setWipeHidden(layers.w3Left);
      setWipeHidden(layers.w3Right);
    }

    // T4: w4-linen (solid X: 31.30%..68.67%, center 50.0%) Left -> Right
    let s5Clip = "none";
    if (inT4) {
      const tx = lerp(-70, 70, t4);
      const seamPct = clamp(50.0 + tx, 0, 100);
      const rightInset = clamp(100 - seamPct, 0, 100);
      s5Clip = `inset(0 ${rightInset.toFixed(3)}% 0 0)`;
      layers.w4Linen.style.visibility = "visible";
      layers.w4Linen.style.willChange = "transform";
      layers.w4Linen.style.transform = `translate3d(${tx.toFixed(3)}%, 0, 0) scale(1.04)`;
    } else {
      setWipeHidden(layers.w4Linen);
    }

    // Apply scene visibility, stacking, and clip-paths
    setSceneActive(1, s1Active, 10, "none");
    setSceneActive(2, s2Active, inT1 ? 15 : 10, inT1 ? s2Clip : "none");
    setSceneActive(3, s3Active, inT2 ? 15 : 10, inT2 ? s3Clip : "none");
    setSceneActive(4, s4Active, 10, "none");
    setSceneActive(5, s5Active, inT4 ? 15 : 10, inT4 ? s5Clip : "none");

    // 4. Within-Scene Multi-Plane Depth Motion (distinct z-scene, z-mid, z-near speeds)

    // Scene 1: Sunlit Morning Kitchen Cover (p: 0.00 -> 0.16)
    if (s1Active) {
      const s1p = invLerp(0, T1.start, p);
      // z-scene: gentle push-in
      setLayerTransform(
        layers.s1Scene,
        (-0.8 * s1p + pX * 0.9) * m,
        (-0.5 * s1p + pY * 0.6) * m,
        1.04 + 0.05 * s1p * m,
      );
      // Monumental Z-sandwiched Cover Title: drifts upward and fades cleanly as Beat 1 arrives
      const titleFade = 1 - smoothstep(0.018, 0.052, p);
      layers.coverTitle.style.opacity = titleFade.toFixed(3);
      layers.coverTitle.style.visibility = titleFade > 0.01 ? "visible" : "hidden";
      layers.coverTitle.style.transform = `translate3d(${(-pX * 0.6 * m).toFixed(3)}%, ${(-9.5 * invLerp(0, 0.06, p) * m).toFixed(3)}%, 0)`;

      // z-mid: charcoal pitcher + tall herbs + stacked pancakes (in front of cover title!)
      // Grounded on table edge (y ~ +3% at p=0), drifts downward slightly as scroll proceeds
      setLayerTransform(
        layers.s1Mid,
        (-2.2 * s1p - pX * 1.6) * m,
        3.2 + (5.2 * s1p - pY * 1.1) * m,
        1.02 + 0.06 * s1p * m,
      );
      // z-near: terracotta lamp + olive branches (anchored right, top -> outward tuck allowed)
      const nearTx = Math.max(0, 4.5 + 14.0 * s1p * m - pX * 2.8 * m);
      const nearTy = Math.min(0, -1.5 - 6.0 * s1p * m - pY * 1.6 * m);
      const nearBlur = reduced ? 0 : smoothstep(0.45, 1.0, s1p) * 2.2;
      setLayerTransform(layers.s1Near, nearTx, nearTy, 1.04 + 0.08 * s1p * m, nearBlur);
    }

    // Scene 2: Morning Table (p: 0.15 -> 0.42)
    if (s2Active) {
      const s2p = invLerp(T1.end, T2.start, p);
      setLayerTransform(
        layers.s2Scene,
        (1.4 - 2.4 * s2p + pX * 0.9) * m,
        (-0.4 * s2p + pY * 0.6) * m,
        1.05 + 0.05 * s2p * m,
      );
      // z-mid: iced cappuccino freddo + figs (anchored right, bottom -> tuck down/right for copy clearance)
      const midTx = Math.max(0, 5.5 - 3.5 * s2p * m - pX * 1.7 * m);
      const midTy = Math.max(0, 7.5 - 2.2 * s2p * m - pY * 1.1 * m);
      setLayerTransform(layers.s2Mid, midTx, midTy, 0.96 + 0.05 * s2p * m);

      // z-near: linen window curtain + basil (anchored left, top, bottom -> outward tuck left)
      const nearTx = Math.min(0, -5.5 - 7.5 * s2p * m - pX * 2.6 * m);
      setLayerTransform(layers.s2Near, nearTx, (-pY * 1.1) * m, 1.04 + 0.06 * s2p * m);
    }

    // Scene 3: Cast Iron & Hearth (p: 0.36 -> 0.61)
    if (s3Active) {
      const s3p = invLerp(T2.end, T3.start, p);
      setLayerTransform(
        layers.s3Scene,
        (-1.2 + 2.2 * s3p + pX * 0.9) * m,
        (0.6 - 1.2 * s3p + pY * 0.6) * m,
        1.05 + 0.05 * s3p * m,
      );
      // z-mid: bone stock pot + roasted garlic (tucked down onto lower-left oak table below copy pocket)
      const midTx = (-3.5 + 3.0 * s3p - pX * 1.6) * m;
      const midTy = 13.5 + (-2.5 * s3p - pY * 1.0) * m;
      setLayerTransform(layers.s3Mid, midTx, midTy, 0.86 + 0.04 * s3p * m);

      // z-near: hanging copper pan + thyme/bay bundle (anchored right -> outward tuck right)
      const nearTx = Math.max(0, 3.0 + 7.5 * s3p * m - pX * 2.6 * m);
      const nearTy = (-2.0 - 4.0 * s3p - pY * 1.4) * m;
      const nearBlur = reduced ? 0 : smoothstep(0.55, 1.0, s3p) * 2.0;
      setLayerTransform(layers.s3Near, nearTx, nearTy, 1.02 + 0.07 * s3p * m, nearBlur);
    }

    // Scene 4: Romanian Bakery & Comfort (p: 0.61 -> 0.86)
    if (s4Active) {
      const s4p = invLerp(T3.end, T4.start, p);
      setLayerTransform(
        layers.s4Scene,
        (0.8 - 1.6 * s4p + pX * 0.8) * m,
        (-0.6 * s4p + pY * 0.5) * m,
        1.04 + 0.05 * s4p * m,
      );
      // z-mid: flour-dusted dough bowl + rolling pin (anchored left, bottom -> tucked outward left/down)
      const midTx = Math.min(0, -14.5 + 3.2 * s4p * m - pX * 1.7 * m);
      const midTy = Math.max(0, 12.0 - 2.0 * s4p * m - pY * 1.0 * m);
      setLayerTransform(layers.s4Mid, midTx, midTy, 0.90 + 0.04 * s4p * m);

      // z-near: fresh lemon halves + microplane zester + linen (anchored right, bottom -> tucked right/down)
      const nearTx = Math.max(0, 5.5 - 3.0 * s4p * m - pX * 2.5 * m);
      const nearTy = Math.max(0, 5.5 - 2.2 * s4p * m - pY * 1.4 * m);
      setLayerTransform(layers.s4Near, nearTx, nearTy, 0.98 + 0.06 * s4p * m);
    }

    // Scene 5: Finale Kitchen Notebook (p: 0.80 -> 1.00)
    if (s5Active) {
      const s5p = invLerp(T4.end, 1.0, p);
      setLayerTransform(
        layers.s5Scene,
        (-0.8 + 1.4 * s5p + pX * 0.8) * m,
        (-0.5 * s5p + pY * 0.5) * m,
        1.04 + 0.04 * s5p * m,
      );
      // z-mid: stoneware teapot + amber Earl Grey cup (anchored right, bottom)
      const midTx = Math.max(0, 3.5 - 2.5 * s5p * m - pX * 1.6 * m);
      const midTy = Math.max(0, 5.5 - 2.2 * s5p * m - pY * 1.0 * m);
      setLayerTransform(layers.s5Mid, midTx, midTy, 0.96 + 0.04 * s5p * m);

      // z-near: dark timber window mullion + sage & rosemary (anchored right, top)
      const nearTx = Math.max(0, 2.5 + 4.5 * s5p * m - pX * 2.4 * m);
      const nearTy = Math.min(0, -1.0 - 2.5 * s5p * m - pY * 1.3 * m);
      setLayerTransform(layers.s5Near, nearTx, nearTy, 1.03 + 0.05 * s5p * m);
    }

    // 5. Story Copy Beats (clean fade-in/out strictly inside rest windows)
    const b1Op = smoothstep(0.04, 0.058, p) * (1 - smoothstep(0.132, 0.148, p));
    const b2Op = smoothstep(0.212, 0.232, p) * (1 - smoothstep(0.342, 0.358, p));
    const b3Op = smoothstep(0.422, 0.442, p) * (1 - smoothstep(0.562, 0.578, p));
    const b4Op = smoothstep(0.642, 0.662, p) * (1 - smoothstep(0.782, 0.798, p));
    const b5Op = smoothstep(0.862, 0.885, p);

    setBeatState(beats[1], b1Op, (1 - b1Op) * 14 * m);
    setBeatState(beats[2], b2Op, (1 - b2Op) * 14 * m);
    setBeatState(beats[3], b3Op, (1 - b3Op) * 14 * m);
    setBeatState(beats[4], b4Op, (1 - b4Op) * 14 * m);
    setBeatState(beats[5], b5Op, (1 - b5Op) * 14 * m);
  }

  function readScrollP() {
    const maxScroll = Math.max(
      1,
      scrollTrack.offsetHeight - window.innerHeight,
    );
    return clamp(window.scrollY / maxScroll, 0, 1);
  }

  function tick() {
    rafId = 0;
    const smooth = !params.screenshot && !isReducedMotion();
    if (smooth) {
      currentP += (targetP - currentP) * 0.16;
      if (Math.abs(targetP - currentP) < 0.0002) currentP = targetP;
      curPtrX += (ptrX - curPtrX) * 0.1;
      curPtrY += (ptrY - curPtrY) * 0.1;
      if (Math.abs(ptrX - curPtrX) < 0.0005) curPtrX = ptrX;
      if (Math.abs(ptrY - curPtrY) < 0.0005) curPtrY = ptrY;
    } else {
      currentP = targetP;
      curPtrX = 0;
      curPtrY = 0;
    }

    renderAt(currentP, curPtrX, curPtrY);

    if (
      smooth &&
      (Math.abs(targetP - currentP) > 0.0002 ||
        Math.abs(ptrX - curPtrX) > 0.0005 ||
        Math.abs(ptrY - curPtrY) > 0.0005)
    ) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function scheduleTick() {
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  // Event listeners
  window.addEventListener(
    "scroll",
    () => {
      if (params.forcedP !== null && params.screenshot) return;
      targetP = readScrollP();
      scheduleTick();
    },
    { passive: true },
  );

  window.addEventListener("resize", () => {
    sizeStageCanvas();
    scheduleTick();
  });

  window.addEventListener(
    "pointermove",
    (ev) => {
      if (!allowPointer()) return;
      ptrX = clamp((ev.clientX / window.innerWidth) * 2 - 1, -1, 1);
      ptrY = clamp((ev.clientY / window.innerHeight) * 2 - 1, -1, 1);
      scheduleTick();
    },
    { passive: true },
  );

  brandBtn?.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: isReducedMotion() ? "auto" : "smooth",
    });
  });

  // Boot sequence: gate on visible images (complete && naturalWidth > 0) + fonts
  function waitForImages(imgs, timeoutMs = 12000) {
    return new Promise((resolve) => {
      let pending = 0;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        resolve();
      };
      const timer = setTimeout(finish, timeoutMs);

      const onSettle = () => {
        pending -= 1;
        if (pending <= 0) {
          clearTimeout(timer);
          finish();
        }
      };

      for (const img of imgs) {
        if (!img) continue;
        if (img.complete && img.naturalWidth > 0) continue;
        pending += 1;
        img.addEventListener("load", onSettle, { once: true });
        img.addEventListener("error", onSettle, { once: true });
      }
      if (pending === 0) {
        clearTimeout(timer);
        finish();
      }
    });
  }

  function warmDecodeOffscreen() {
    const all = Array.from(canvas.querySelectorAll("img"));
    for (const img of all) {
      if (typeof img.decode === "function") {
        img.decode().catch(() => {});
      }
    }
  }

  async function boot() {
    sizeStageCanvas();

    if (params.forcedP !== null) {
      const maxScroll = Math.max(
        1,
        scrollTrack.offsetHeight - window.innerHeight,
      );
      window.scrollTo(0, Math.round(params.forcedP * maxScroll));
      targetP = params.forcedP;
      currentP = params.forcedP;
    } else {
      targetP = readScrollP();
      currentP = targetP;
    }

    renderAt(currentP, 0, 0);

    // Collect currently visible images (active scenes + active wipes) + Beat 0
    const criticalImgs = new Set([layers.s1Scene, layers.s1Mid, layers.s1Near]);
    for (const img of canvas.querySelectorAll("img")) {
      const sceneParent = img.closest(".scene");
      const isVisibleWipe =
        img.classList.contains("layer--wipe") &&
        img.style.visibility === "visible";
      if ((sceneParent && sceneParent.classList.contains("is-active")) || isVisibleWipe) {
        criticalImgs.add(img);
      }
    }

    await waitForImages(Array.from(criticalImgs));
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready.catch(() => {});
    }

    if (params.screenshot) {
      loader?.classList.add("is-instant-hidden");
      renderAt(currentP, 0, 0);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.body.id = "screenshot-ready";
        });
      });
    } else {
      loader?.classList.add("is-ready");
      setTimeout(warmDecodeOffscreen, 250);
    }
  }

  boot();
}

function initQuickSearchDialog() {
  const dialog = document.getElementById("quick-search-dialog");
  if (!dialog) return;

  const input = dialog.querySelector("[data-quick-search-input]");
  const list = dialog.querySelector("[data-quick-search-list]");
  const empty = dialog.querySelector("[data-quick-search-empty]");
  const recipeLinkBase = document.body.dataset.recipeLinkBase || "./recipes/";

  let recipes = [];
  const embedded = document.getElementById("recipe-index-data");
  if (embedded?.textContent) {
    try {
      recipes = JSON.parse(embedded.textContent);
    } catch {
      recipes = [];
    }
  }

  function renderResults(query) {
    const filtered = filterAndSortRecipes(recipes, {
      query,
      category: "",
      tag: "",
      sort: query.trim() ? "relevance" : "newest",
    });

    list.innerHTML = "";
    const slice = filtered.slice(0, 12);
    for (const recipe of slice) {
      const li = document.createElement("li");
      li.className = "quick-search-item";

      const a = document.createElement("a");
      a.className = "quick-search-item__link";
      a.href = `${recipeLinkBase}${encodeURIComponent(recipe.slug)}.html`;

      const title = document.createElement("span");
      title.className = "quick-search-item__title";
      title.textContent = recipe.title;

      const meta = document.createElement("span");
      meta.className = "quick-search-item__meta tabular-nums";
      meta.textContent = recipe.category;

      a.append(title, meta);
      li.append(a);
      list.append(li);
    }

    if (empty) {
      empty.hidden = slice.length > 0;
    }
  }

  input?.addEventListener("input", () => {
    renderResults(input.value);
  });

  for (const trigger of document.querySelectorAll("[data-open-quick-search]")) {
    trigger.addEventListener("click", () => {
      renderResults(input?.value || "");
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
      input?.focus();
    });
  }
}

initAnalytics({ pageType: "home" });
initConversionDialog();
initQuickSearchDialog();
createController();
