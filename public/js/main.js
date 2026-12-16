"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // src/client/swarm.ts
  var MODEL_AGENTS = [
    { name: "Claude Fable 5.2", color: "#F24E1E", ink: "#ffffff" },
    { name: "GPT-6.3 Astra", color: "#0ACF83", ink: "#061b12" },
    { name: "Gemini 4 Carbon", color: "#1ABCFE", ink: "#061822" },
    { name: "Claude Opus 5.5", color: "#FF7262", ink: "#1a0907" },
    { name: "Grok 4.7", color: "#FFC700", ink: "#171200" },
    { name: "DeepSeek V4 Pro", color: "#A259FF", ink: "#ffffff" },
    { name: "GPT-6.2 Sol", color: "#14AE5C", ink: "#ffffff" },
    { name: "Gemini 4 Neon", color: "#0D99FF", ink: "#ffffff" },
    { name: "Claude Sonnet 5.5", color: "#FF8A00", ink: "#170c00" },
    { name: "Qwen4-Max", color: "#9747FF", ink: "#ffffff" },
    { name: "Mistral Large 4", color: "#E8467C", ink: "#ffffff" },
    { name: "DeepSeek V4.1 Flash", color: "#00B5CE", ink: "#041a1e" },
    { name: "Gemini 3.8 Flash", color: "#38BDF8", ink: "#061822" },
    { name: "Llama 4 Maverick", color: "#6366F1", ink: "#ffffff" },
    { name: "GPT-6.1 Terra", color: "#34D399", ink: "#051c14" },
    { name: "Claude Haiku 5.5", color: "#FB923C", ink: "#1a0d04" }
  ];
  var BG_PRESETS = [
    { id: "white", name: "Blank White", sub: "#FFFFFF Dot Grid" },
    { id: "aurora", name: "Northern Aurora", sub: "Emerald \xB7 Cyan Mesh" },
    { id: "sunset", name: "Tokyo Dusk", sub: "Coral \xB7 Violet Glow" },
    { id: "nebula", name: "Cosmic Nebula", sub: "Indigo Starfield" },
    { id: "sakura", name: "Midnight Sakura", sub: "Velvet Rose Mist" },
    { id: "obsidian", name: "Obsidian Void", sub: "#090A0B Gate Void" },
    { id: "user-live", name: "Your Background", sub: "Custom Theme", badge: "YOUR BG" }
  ];
  var BLUE = "#0D99FF";
  var RED = "#F24822";
  var RULER = 20;
  var MAX_ITEMS = 700;
  var SVGNS = "http://www.w3.org/2000/svg";
  var ARROW_D = "M4.6 3.9 C4.2 3.1 4.9 2.4 5.7 2.8 L20.6 9.4 C21.5 9.8 21.4 11.1 20.4 11.3 L13.9 12.9 C13.4 13 13 13.4 12.9 13.9 L11.3 20.4 C11.1 21.4 9.8 21.5 9.4 20.6 Z";
  var HOT = {
    arrow: [5, 3.5],
    dup: [5, 3.5],
    pen: [3, 3],
    "pen-add": [3, 3],
    cross: [12, 12],
    ibeam: [12, 12],
    ew: [12, 12],
    ns: [12, 12]
  };
  var rand = (a, b) => a + Math.random() * (b - a);
  var clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  var easeInOut = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  var easeOut = (t) => 1 - Math.pow(1 - t, 3);
  var f1 = (n) => Math.round(n * 10) / 10;
  function cursorSVG(shape, c) {
    const st = 'stroke="#fff" stroke-width="1.5" stroke-linejoin="round"';
    switch (shape) {
      case "arrow":
        return `<path d="${ARROW_D}" fill="${c}" ${st}/>`;
      case "dup":
        return `<path d="${ARROW_D}" transform="translate(4 3.5)" fill="#fff" stroke="${c}" stroke-width="1.3" stroke-linejoin="round"/><path d="${ARROW_D}" fill="${c}" ${st}/>`;
      case "pen":
      case "pen-add": {
        let s = `<path d="M17.4 10.6 L20.6 13.8 L13.8 20.6 L10.6 17.4 Z" fill="${c}" ${st}/><path d="M3 3 L13.1 6.3 L17.4 10.6 L10.6 17.4 L6.3 13.1 Z" fill="${c}" ${st}/><path d="M3.6 3.6 L8.9 8.9" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/><circle cx="10.2" cy="10.2" r="1.75" fill="none" stroke="#fff" stroke-width="1.2"/>`;
        if (shape === "pen-add") {
          s += `<g stroke-linecap="round"><path d="M23 19.5 V26.5 M19.5 23 H26.5" stroke="#fff" stroke-width="3.4"/><path d="M23 19.5 V26.5 M19.5 23 H26.5" stroke="#1E1E1E" stroke-width="1.3"/></g>`;
        }
        return s;
      }
      case "cross":
        return `<g stroke-linecap="round"><path d="M12 3.5 V20.5 M3.5 12 H20.5" stroke="#fff" stroke-width="3.6"/><path d="M12 3.5 V20.5 M3.5 12 H20.5" stroke="${c}" stroke-width="1.5"/></g>`;
      case "ibeam": {
        const d = "M8.5 4.5 H10.5 Q12 4.5 12 6 Q12 4.5 13.5 4.5 H15.5 M12 6 V18 M8.5 19.5 H10.5 Q12 19.5 12 18 Q12 19.5 13.5 19.5 H15.5";
        return `<g fill="none" stroke-linecap="round"><path d="${d}" stroke="#fff" stroke-width="3.6"/><path d="${d}" stroke="${c}" stroke-width="1.5"/></g>`;
      }
      case "ew":
      case "ns":
        return `<path d="M2.5 12 L7 7.5 V10.4 H17 V7.5 L21.5 12 L17 16.5 V13.6 H7 V16.5 Z"${shape === "ns" ? ' transform="rotate(90 12 12)"' : ""} fill="${c}" ${st}/>`;
    }
  }
  var IMG_ICON = '<svg class="ph" viewBox="0 0 24 24" fill="none" stroke="#8A8A8A" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M4 18 L10 13 L14 16 L17 13.5 L21 17"/></svg>';
  var SKIP_TAGS = /* @__PURE__ */ new Set([
    "script",
    "style",
    "noscript",
    "template",
    "head",
    "meta",
    "link",
    "title",
    "base",
    "datalist",
    "area",
    "map",
    "source",
    "track",
    "param",
    "swarm-rebuild"
  ]);
  var DROP_IN_CLONE = /* @__PURE__ */ new Set(["script", "style", "noscript", "template", "iframe", "object", "embed", "link", "meta"]);
  var REPLACED = /* @__PURE__ */ new Set(["img", "svg", "video", "canvas", "iframe", "embed", "object", "picture"]);
  var FORMS = /* @__PURE__ */ new Set(["input", "textarea", "select"]);
  var ATOMIC = /* @__PURE__ */ new Set(["img", "svg", "video", "canvas", "input", "select", "textarea", "iframe", "picture", "button"]);
  var TEXT_PROPS = [
    "color",
    "font-family",
    "font-size",
    "font-weight",
    "font-style",
    "font-variant",
    "font-stretch",
    "font-feature-settings",
    "font-kerning",
    "line-height",
    "letter-spacing",
    "word-spacing",
    "text-transform",
    "text-align",
    "text-indent",
    "text-decoration-line",
    "text-decoration-color",
    "text-decoration-style",
    "text-shadow",
    "white-space",
    "overflow-wrap",
    "word-break",
    "-webkit-text-fill-color",
    "-webkit-text-stroke-width",
    "-webkit-text-stroke-color",
    "text-rendering",
    "-webkit-font-smoothing",
    "list-style-type",
    "list-style-position"
  ];
  var BOX_PROPS = [
    "display",
    "box-sizing",
    "width",
    "height",
    "min-width",
    "min-height",
    "max-width",
    "max-height",
    "padding-top",
    "padding-right",
    "padding-bottom",
    "padding-left",
    "margin-top",
    "margin-right",
    "margin-bottom",
    "margin-left",
    "border-top-width",
    "border-right-width",
    "border-bottom-width",
    "border-left-width",
    "border-top-style",
    "border-right-style",
    "border-bottom-style",
    "border-left-style",
    "border-top-color",
    "border-right-color",
    "border-bottom-color",
    "border-left-color",
    "border-top-left-radius",
    "border-top-right-radius",
    "border-bottom-right-radius",
    "border-bottom-left-radius",
    "background-color",
    "background-image",
    "background-size",
    "background-position",
    "background-repeat",
    "background-clip",
    "-webkit-background-clip",
    "box-shadow",
    "opacity",
    "vertical-align",
    "position",
    "top",
    "right",
    "bottom",
    "left",
    "flex-direction",
    "flex-wrap",
    "align-items",
    "justify-content",
    "gap",
    "flex-grow",
    "flex-shrink",
    "flex-basis",
    "align-self",
    "object-fit",
    "object-position",
    "overflow-x",
    "overflow-y",
    "text-overflow",
    "-webkit-line-clamp",
    "-webkit-box-orient",
    "visibility",
    "transform",
    "filter",
    "fill",
    "stroke",
    "clip-path",
    "mix-blend-mode",
    "-webkit-mask-image",
    "-webkit-mask-size",
    "-webkit-mask-position",
    "-webkit-mask-repeat"
  ];
  var ELEM_PROPS = [...TEXT_PROPS, ...BOX_PROPS];
  var SVG_PROPS = [
    "fill",
    "stroke",
    "stroke-width",
    "stroke-linecap",
    "stroke-linejoin",
    "stroke-dasharray",
    "stroke-dashoffset",
    "stroke-miterlimit",
    "fill-opacity",
    "stroke-opacity",
    "fill-rule",
    "clip-rule",
    "opacity",
    "color",
    "stop-color",
    "stop-opacity",
    "display",
    "visibility",
    "font-family",
    "font-size",
    "font-weight",
    "text-anchor",
    "dominant-baseline",
    "letter-spacing",
    "mix-blend-mode",
    "filter"
  ];
  var SVG_OUTER_PROPS = [
    "margin-top",
    "margin-right",
    "margin-bottom",
    "margin-left",
    "vertical-align",
    "display",
    "position",
    "top",
    "right",
    "bottom",
    "left",
    "transform",
    "transform-origin",
    "flex-shrink",
    "flex-grow",
    "align-self",
    "order",
    "overflow"
  ];
  var RECT_PROPS = [
    "background-color",
    "background-image",
    "background-size",
    "background-position",
    "background-repeat",
    "background-origin",
    "background-clip",
    "border-top-width",
    "border-right-width",
    "border-bottom-width",
    "border-left-width",
    "border-top-style",
    "border-right-style",
    "border-bottom-style",
    "border-left-style",
    "border-top-color",
    "border-right-color",
    "border-bottom-color",
    "border-left-color",
    "border-top-left-radius",
    "border-top-right-radius",
    "border-bottom-right-radius",
    "border-bottom-left-radius",
    "box-shadow",
    "backdrop-filter",
    "-webkit-backdrop-filter",
    "filter",
    "clip-path",
    "-webkit-mask-image",
    "-webkit-mask-size",
    "-webkit-mask-position",
    "-webkit-mask-repeat"
  ];
  function alphaOf(c) {
    if (!c || c === "transparent") return 0;
    const slash = c.match(/\/\s*([\d.]+%?)\s*\)/);
    if (slash) return slash[1].endsWith("%") ? parseFloat(slash[1]) / 100 : parseFloat(slash[1]);
    const m = c.match(/^rgba\(([^)]+)\)/);
    if (m) {
      const p = m[1].split(",");
      return p.length >= 4 ? parseFloat(p[3]) : 1;
    }
    return 1;
  }
  function intersect(a, b) {
    if (!a || !b) return null;
    const l = Math.max(a.l, b.l);
    const t = Math.max(a.t, b.t);
    const r = Math.min(a.r, b.r);
    const bt = Math.min(a.b, b.b);
    return r > l && bt > t ? { l, t, r, b: bt } : null;
  }
  var ltrb = (r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom });
  function bump(it) {
    it.v += 1;
  }
  function styleString(cs, props) {
    let s = "";
    for (const p of props) {
      const v = cs.getPropertyValue(p);
      if (v !== "") s += `${p}:${v};`;
    }
    return s;
  }
  function lhPx(cs) {
    const v = parseFloat(cs.lineHeight);
    return Number.isNaN(v) ? (parseFloat(cs.fontSize) || 16) * 1.2 : v;
  }
  function kidsOf(el) {
    if (el.shadowRoot) return [...el.shadowRoot.childNodes];
    if (el.localName === "slot") {
      const assigned = el.assignedNodes({ flatten: true });
      return assigned.length ? assigned : [...el.childNodes];
    }
    return [...el.childNodes];
  }
  function boxyStyle(st) {
    if (alphaOf(st.backgroundColor) > 0.02) return true;
    if (st.backgroundImage && st.backgroundImage !== "none") return true;
    if (st.boxShadow && st.boxShadow !== "none") return true;
    const sides = ["Top", "Right", "Bottom", "Left"];
    for (const s of sides) {
      const bw = parseFloat(st.getPropertyValue(`border-${s.toLowerCase()}-width`)) || 0;
      const bs = st.getPropertyValue(`border-${s.toLowerCase()}-style`);
      const bc = st.getPropertyValue(`border-${s.toLowerCase()}-color`);
      if (bw > 0 && bs !== "none" && alphaOf(bc) > 0.02) return true;
    }
    return false;
  }
  function sameColor(a, b) {
    return (a || "").replace(/\s/g, "") === (b || "").replace(/\s/g, "");
  }
  var inertDoc = null;
  var inert = () => inertDoc || (inertDoc = document.implementation.createHTMLDocument(""));
  function imgSrc(img) {
    let s = img.currentSrc || img.src || "";
    const lazy = img.getAttribute("data-src") || img.getAttribute("data-lazy-src") || img.getAttribute("data-original");
    if (lazy && (!s || s.startsWith("data:") || !img.complete || !img.naturalWidth)) {
      try {
        s = new URL(lazy, location.href).href;
      } catch {
      }
    }
    return s;
  }
  function videoPoster(el) {
    const attr = el.getAttribute("poster");
    if (attr) return attr;
    if (el.poster) return el.poster;
    if (el.id === "nguyenMascotVideo") return "/media/mascot-elaina-poster.png";
    if (el.videoWidth > 0 && el.videoHeight > 0) {
      try {
        const c = document.createElement("canvas");
        c.width = el.videoWidth;
        c.height = el.videoHeight;
        const g = c.getContext("2d");
        if (g) {
          g.drawImage(el, 0, 0);
          return c.toDataURL("image/png");
        }
      } catch {
      }
    }
    return "";
  }
  function canvasPixels(el) {
    try {
      const probe = document.createElement("canvas");
      probe.width = 12;
      probe.height = 12;
      const g = probe.getContext("2d");
      if (!g) return null;
      g.drawImage(el, 0, 0, 12, 12);
      const d = g.getImageData(0, 0, 12, 12).data;
      let a = 0;
      for (let i = 3; i < d.length; i += 4) a += d[i];
      return a > 0 ? el.toDataURL() : null;
    } catch {
      return null;
    }
  }
  function hasPseudoText(el) {
    for (const which of ["::before", "::after"]) {
      const ps = getComputedStyle(el, which);
      if (ps.display === "none" || ps.visibility !== "visible") continue;
      const str = ps.content.match(/^"((?:[^"\\]|\\.)*)"/);
      if (str && str[1].replace(/\\(.)/g, "$1").trim().length > 0) return true;
    }
    return false;
  }
  function pseudoClone(src, which) {
    const ps = getComputedStyle(src, which);
    const c = ps.content;
    if (!c || c === "none" || c === "normal" || ps.display === "none") return null;
    const sp = document.createElement("span");
    const str = c.match(/^"((?:[^"\\]|\\.)*)"/);
    if (str) {
      sp.textContent = str[1].replace(/\\(.)/g, "$1");
    } else if (/^url\(/.test(c)) {
      const u = c.match(/^url\(\s*["']?([^"')]+)["']?\s*\)/);
      if (u) {
        const im = document.createElement("img");
        im.src = u[1];
        im.setAttribute("style", "display:inline-block;vertical-align:middle;");
        sp.appendChild(im);
      }
    }
    sp.setAttribute("style", styleString(ps, ELEM_PROPS));
    if (str) {
      sp.style.width = "auto";
      sp.style.height = "auto";
      sp.style.position = "static";
    }
    return sp;
  }
  function addPseudos(src, dst) {
    const b = pseudoClone(src, "::before");
    if (b) dst.insertBefore(b, dst.firstChild);
    const a = pseudoClone(src, "::after");
    if (a) dst.appendChild(a);
  }
  function fixSvgRefs(dst) {
    for (const u of [...dst.querySelectorAll("use")]) {
      const href = u.getAttribute("href") || u.getAttribute("xlink:href");
      if (!href || href[0] !== "#") continue;
      const ref = document.getElementById(href.slice(1));
      if (!ref) continue;
      const isSym = ref.localName === "symbol";
      const g = document.createElementNS(SVGNS, isSym ? "svg" : "g");
      if (isSym) {
        for (const at of ["viewBox", "preserveAspectRatio"]) {
          const val = ref.getAttribute(at);
          if (val) g.setAttribute(at, val);
        }
        g.setAttribute("width", u.getAttribute("width") || "100%");
        g.setAttribute("height", u.getAttribute("height") || "100%");
        g.setAttribute("x", u.getAttribute("x") || "0");
        g.setAttribute("y", u.getAttribute("y") || "0");
        g.setAttribute("overflow", "visible");
      } else if (u.getAttribute("x") || u.getAttribute("y")) {
        g.setAttribute("transform", `translate(${u.getAttribute("x") || 0} ${u.getAttribute("y") || 0})`);
      }
      const us = u.getAttribute("style");
      if (us) g.setAttribute("style", us);
      for (const ch of [...ref.childNodes]) {
        if (ch.nodeType !== 1) g.appendChild(ch.cloneNode(true));
        else g.appendChild(cloneStyled(ch));
      }
      u.replaceWith(g);
    }
    const html = dst.outerHTML;
    const ids = /* @__PURE__ */ new Set();
    html.replace(/url\(\s*["']?#([^"')\s]+)["']?\s*\)/g, (_, id) => {
      ids.add(id);
      return _;
    });
    if (!ids.size) return;
    let defs = null;
    for (const id of ids) {
      if (dst.querySelector(`[id="${CSS.escape(id)}"]`)) continue;
      const ref = document.getElementById(id);
      if (!ref) continue;
      if (!defs) {
        defs = document.createElementNS(SVGNS, "defs");
        dst.insertBefore(defs, dst.firstChild);
      }
      defs.appendChild(ref.cloneNode(true));
    }
  }
  function prepClone(src, dst) {
    const tag = src.localName;
    if (DROP_IN_CLONE.has(tag)) {
      dst.remove();
      return null;
    }
    const cs = getComputedStyle(src);
    if (cs.display === "none") {
      dst.remove();
      return null;
    }
    const isSvg = src instanceof SVGElement;
    let st = styleString(cs, isSvg ? SVG_PROPS : ELEM_PROPS);
    if (isSvg && tag === "svg" && !src.ownerSVGElement) {
      const r = src.getBoundingClientRect();
      dst.setAttribute("width", String(src.clientWidth || r.width));
      dst.setAttribute("height", String(src.clientHeight || r.height));
      st += styleString(cs, SVG_OUTER_PROPS);
    }
    dst.setAttribute("style", st);
    for (const a of [...dst.attributes]) {
      const n = a.name;
      if (n.startsWith("on") || n === "contenteditable" || n === "tabindex" || n === "autofocus" || n === "srcset" || n === "sizes" || n === "loading") {
        dst.removeAttribute(n);
      }
    }
    if (tag === "img") {
      const im = dst;
      im.setAttribute("src", imgSrc(src));
      im.setAttribute("decoding", "async");
    }
    if (tag === "svg") fixSvgRefs(dst);
    if (tag === "audio") {
      dst.remove();
      return null;
    }
    if (tag === "video" || tag === "canvas" || !isSvg && tag.includes("-")) {
      let rep;
      if (tag === "video") {
        const poster = videoPoster(src);
        if (poster) {
          const img = document.createElement("img");
          img.setAttribute("src", poster);
          rep = img;
        } else {
          rep = document.createElement("span");
          st += "background:#1b1b1f;";
        }
      } else if (tag === "canvas") {
        const url = canvasPixels(src);
        if (url) {
          const img = document.createElement("img");
          img.setAttribute("src", url);
          rep = img;
        } else {
          rep = document.createElement("span");
          st += "background:#1b1b1f;";
        }
      } else {
        rep = document.createElement("span");
        while (dst.firstChild) rep.appendChild(dst.firstChild);
      }
      rep.setAttribute("style", st);
      if (dst.parentNode) dst.replaceWith(rep);
      dst = rep;
    }
    if (!isSvg && !REPLACED.has(tag) && !FORMS.has(tag) && tag !== "img") {
      addPseudos(src, dst);
    }
    return dst;
  }
  function cloneStyled(src) {
    const dst = inert().importNode(src, true);
    const a = [...src.querySelectorAll("*")];
    const b = [...dst.querySelectorAll("*")];
    const root = prepClone(src, dst) || document.createElement("span");
    for (let i = 0; i < a.length && i < b.length; i++) {
      prepClone(a[i], b[i]);
    }
    return root;
  }
  function cloneDescendantsStyled(src, dst) {
    const a = src.querySelectorAll("*");
    const b = dst.querySelectorAll("*");
    for (let i = 0; i < a.length && i < b.length; i++) {
      prepClone(a[i], b[i]);
    }
  }
  function shouldSkipEl(el) {
    const tag = el.localName;
    if (SKIP_TAGS.has(tag)) return true;
    const id = el.id;
    if (id === "bgContainer" || id === "welcomeOverlay" || id === "particleCanvas" || id === "siteToast" || id === "swarmRebuildHost") {
      return true;
    }
    if (el.hasAttribute("data-swarm-rebuild")) return true;
    if (el.classList.contains("background-container") || el.classList.contains("particle-canvas")) return true;
    return false;
  }
  function captureFullDocumentModel() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const sx = window.scrollX;
    const sy = window.scrollY;
    const html = document.documentElement;
    const body = document.body;
    const docW = Math.max(html.scrollWidth, vw);
    const bentoEl = document.getElementById("nguyenBento");
    const bentoBottom = bentoEl ? Math.ceil(bentoEl.getBoundingClientRect().bottom + sy) : 0;
    const docH = Math.max(html.scrollHeight, body ? body.scrollHeight : 0, bentoBottom, vh);
    const items = [];
    const roots = [];
    let order = 0;
    const csCache = /* @__PURE__ */ new Map();
    const css = (el) => {
      let c = csCache.get(el);
      if (!c) {
        c = getComputedStyle(el);
        csCache.set(el, c);
      }
      return c;
    };
    const inlineCache = /* @__PURE__ */ new Map();
    const fullWorldClip = { l: -16, t: -16, r: docW + 16, b: docH + 16 };
    const viewClip = { l: 0, t: 0, r: vw, b: vh };
    const hs = css(html);
    const pageBgColor = alphaOf(hs.backgroundColor) > 0.01 ? hs.backgroundColor : "rgb(5, 6, 8)";
    const conv = (r, layer) => layer === "world" ? { x: r.left + sx, y: r.top + sy, w: r.width, h: r.height } : { x: r.left, y: r.top, w: r.width, h: r.height };
    const convClip = (c, layer) => layer === "world" ? { l: c.l + sx, t: c.t + sy, r: c.r + sx, b: c.b + sy } : { ...c };
    const clipFor = (r, clip, layer) => {
      if (r.left >= clip.l - 0.5 && r.top >= clip.t - 0.5 && r.right <= clip.r + 0.5 && r.bottom <= clip.b + 0.5) return null;
      return convClip(clip, layer);
    };
    const inBounds = (b, layer) => b.w >= 1 && b.h >= 1 && (layer === "world" ? b.x + b.w > -16 && b.x < docW + 16 && b.y + b.h > -16 && b.y < docH + 16 : b.x + b.w > 0 && b.x < vw && b.y + b.h > 0 && b.y < vh);
    function add(partial) {
      const it = {
        ...partial,
        id: items.length,
        v: 1,
        rv: 0,
        vis: false,
        done: false,
        dx: 0,
        dy: 0,
        scale: 1,
        mode: "own"
      };
      items.push(it);
      return it;
    }
    function allInline(el) {
      const cached = inlineCache.get(el);
      if (cached !== void 0) return cached;
      let v = !el.shadowRoot;
      if (v) {
        for (const c of [...el.children]) {
          const tag = c.localName;
          if (SKIP_TAGS.has(tag) || tag === "br" || tag === "wbr") continue;
          if (c instanceof SVGElement) continue;
          const d = css(c).display;
          if (d === "none") continue;
          if (d === "inline") {
            if (!allInline(c)) {
              v = false;
              break;
            }
          } else if (!d.startsWith("inline")) {
            v = false;
            break;
          }
        }
      }
      inlineCache.set(el, v);
      return v;
    }
    function rootStyle(cs, isRun) {
      let s = styleString(cs, TEXT_PROPS);
      if (isRun) return s + "display:block;padding:0;margin:0;box-sizing:border-box;width:100%;height:100%;position:relative;";
      const pad = (side) => (parseFloat(cs.getPropertyValue(`padding-${side}`)) || 0) + (parseFloat(cs.getPropertyValue(`border-${side}-width`)) || 0);
      let d = cs.display;
      if (/flex/.test(d)) {
        d = "flex";
        s += styleString(cs, ["flex-direction", "flex-wrap", "align-items", "justify-content", "align-content", "row-gap", "column-gap"]);
      } else if (/grid/.test(d)) {
        d = "grid";
        s += styleString(cs, [
          "grid-template-columns",
          "grid-template-rows",
          "grid-auto-flow",
          "grid-auto-columns",
          "grid-auto-rows",
          "align-items",
          "justify-items",
          "justify-content",
          "align-content",
          "row-gap",
          "column-gap"
        ]);
      } else if (d === "list-item" || d === "-webkit-box") {
      } else {
        d = "block";
      }
      s += `display:${d};padding:${pad("top")}px ${pad("right")}px ${pad("bottom")}px ${pad("left")}px;`;
      if (cs.overflowX !== "visible" || cs.overflowY !== "visible" || cs.textOverflow === "ellipsis" || cs.webkitLineClamp && cs.webkitLineClamp !== "none") {
        s += styleString(cs, ["overflow-x", "overflow-y", "text-overflow", "-webkit-line-clamp", "-webkit-box-orient"]);
      }
      return s + "margin:0;box-sizing:border-box;width:100%;height:100%;position:relative;";
    }
    function textItem(base, root, tb, cs) {
      const fs = parseFloat(cs.fontSize) || 16;
      const text = (root.textContent || "").replace(/\s+/g, " ").trim();
      return add({
        kind: "text",
        ...base,
        tb,
        full: root,
        fs,
        lh: lhPx(cs),
        align: cs.textAlign,
        text,
        sig: text
      });
    }
    function emitLeaf(el, cs, r, ctx, key) {
      const root = document.createElement("div");
      root.setAttribute("style", rootStyle(cs, false));
      if (el.childNodes.length === 0) {
        root.style.display = "flex";
        root.style.alignItems = "center";
        root.style.justifyContent = "center";
        root.style.overflow = "visible";
      }
      const clone = inert().importNode(el, true);
      cloneDescendantsStyled(el, clone);
      while (clone.firstChild) root.appendChild(clone.firstChild);
      addPseudos(el, root);
      const rg = document.createRange();
      rg.selectNodeContents(el);
      const tr = rg.getBoundingClientRect();
      if (cs.display === "table-cell" && tr.height) root.style.paddingTop = Math.max(0, tr.top - r.top) + "px";
      const box = conv(r, ctx.layer);
      const tb = tr.width > 0 && tr.height > 0 ? conv(tr, ctx.layer) : { ...box };
      tb.x = clamp(tb.x, box.x - 4, box.x + box.w);
      tb.y = clamp(tb.y, box.y - 4, box.y + box.h);
      textItem(
        {
          ...box,
          layer: ctx.layer,
          key,
          op: ctx.op,
          clip: clipFor(r, ctx.clip, ctx.layer),
          parentBox: ctx.boxItem,
          blend: cs.mixBlendMode !== "normal" ? cs.mixBlendMode : ctx.blend || ""
        },
        root,
        tb,
        cs
      );
    }
    function emitRun(el, cs, run, ctx) {
      const rg = document.createRange();
      rg.setStartBefore(run[0]);
      rg.setEndAfter(run[run.length - 1]);
      const r = rg.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      if (!intersect(ltrb(r), ctx.clip)) return;
      const root = document.createElement("div");
      root.setAttribute("style", rootStyle(cs, true));
      const single = r.height < lhPx(cs) * 1.6;
      if (single) root.style.whiteSpace = "nowrap";
      for (const n of run) {
        if (n.nodeType === 3) root.appendChild(document.createTextNode(n.data));
        else root.appendChild(cloneStyled(n));
      }
      const box = conv(r, ctx.layer);
      if (!inBounds(box, ctx.layer)) return;
      box.w += 1;
      textItem(
        {
          ...box,
          layer: ctx.layer,
          key: ctx.key(),
          op: ctx.op,
          clip: clipFor(r, ctx.clip, ctx.layer),
          parentBox: ctx.boxItem,
          blend: ctx.blend || ""
        },
        root,
        { ...box },
        cs
      );
    }
    function lineItem(pts, stroke, sw, dash, ctx, key) {
      const xs = pts.map((p) => p.x);
      const ys = pts.map((p) => p.y);
      return add({
        kind: "line",
        layer: ctx.layer,
        x: Math.min(...xs),
        y: Math.min(...ys),
        w: Math.max(...xs) - Math.min(...xs),
        h: Math.max(...ys) - Math.min(...ys),
        pts,
        stroke,
        sw,
        dash,
        placed: 0,
        shut: false,
        edit: false,
        owner: null,
        key,
        op: ctx.op,
        clip: null,
        parentBox: ctx.boxItem,
        blend: "",
        sig: pts.length + stroke
      });
    }
    function emitBox(el, cs, r, ctx, key) {
      if (el === html || el === body) return null;
      if (el.id === "profileContainer" || el.classList.contains("nguyen-root") || el.classList.contains("nguyen-snap-section") || el.classList.contains("nguyen-bento-grid")) {
        return null;
      }
      const tag = el.localName;
      const bgc = cs.backgroundColor;
      const bgi = cs.backgroundImage;
      const bgVisible = alphaOf(bgc) > 0.01 && !sameColor(bgc, pageBgColor) || bgi !== "none";
      const sides = ["top", "right", "bottom", "left"].map((s) => {
        const w = parseFloat(cs.getPropertyValue(`border-${s}-width`)) || 0;
        const st = cs.getPropertyValue(`border-${s}-style`);
        const c = cs.getPropertyValue(`border-${s}-color`);
        return w > 0 && st !== "none" && st !== "hidden" && alphaOf(c) > 0.02 ? { s, w, st, c } : null;
      });
      const nb = sides.filter(Boolean).length;
      const shadow = cs.boxShadow && cs.boxShadow !== "none";
      const backdrop = cs.backdropFilter && cs.backdropFilter !== "none" || cs.getPropertyValue("-webkit-backdrop-filter") && cs.getPropertyValue("-webkit-backdrop-filter") !== "none";
      const b = conv(r, ctx.layer);
      if (tag === "hr") {
        const c = sides[0] ? sides[0].c : alphaOf(bgc) > 0.01 ? bgc : "rgb(200,200,200)";
        const y = b.y + b.h / 2;
        lineItem([{ x: b.x, y }, { x: b.x + b.w, y }], c, Math.max(1, Math.min(b.h, 2)), null, ctx, key);
        return null;
      }
      const sameAsPage = alphaOf(bgc) > 0.01 && sameColor(bgc, pageBgColor) && bgi === "none";
      if (!bgVisible && !shadow && !backdrop) {
        if (nb === 0) return null;
        if (nb < 4) {
          for (const sd of sides) {
            if (!sd) continue;
            const hw = sd.w / 2;
            let pts;
            if (sd.s === "top") pts = [{ x: b.x, y: b.y + hw }, { x: b.x + b.w, y: b.y + hw }];
            else if (sd.s === "bottom") pts = [{ x: b.x, y: b.y + b.h - hw }, { x: b.x + b.w, y: b.y + b.h - hw }];
            else if (sd.s === "left") pts = [{ x: b.x + hw, y: b.y }, { x: b.x + hw, y: b.y + b.h }];
            else pts = [{ x: b.x + b.w - hw, y: b.y }, { x: b.x + b.w - hw, y: b.y + b.h }];
            const dash = sd.st === "dashed" ? `${sd.w * 3} ${sd.w * 2}` : sd.st === "dotted" ? `${sd.w} ${sd.w * 1.5}` : null;
            lineItem(pts, sd.c, sd.w, dash, ctx, key);
          }
          return null;
        }
      }
      if (sameAsPage && nb === 0 && !shadow && !backdrop) return null;
      let cssText = styleString(cs, RECT_PROPS);
      if (el.classList.contains("nguyen-glass")) {
        cssText += "border:1px solid rgba(255,255,255,0.2);";
      }
      return add({
        kind: "rect",
        layer: ctx.layer,
        blend: cs.mixBlendMode !== "normal" ? cs.mixBlendMode : ctx.blend || "",
        big: b.w * b.h > vw * vh * 0.4,
        ...b,
        css: cssText,
        radius: cs.borderRadius,
        draw: null,
        styled: false,
        key,
        op: ctx.op,
        clip: clipFor(r, ctx.clip, ctx.layer),
        parentBox: ctx.boxItem,
        sig: cssText
      });
    }
    function emitPseudoBox(el, cs, r, ctx, which, empty) {
      const ps = getComputedStyle(el, which);
      const c = ps.content;
      if (!c || c === "none" || c === "normal" || ps.display === "none" || ps.visibility !== "visible") return;
      if (ps.getPropertyValue("mask-composite") === "exclude" || ps.getPropertyValue("-webkit-mask-composite") === "xor" || el.classList.contains("nguyen-glass")) {
        return;
      }
      const pop = parseFloat(ps.opacity);
      if (!(pop > 0.03)) return;
      const n = (v) => parseFloat(v) || 0;
      const w = parseFloat(ps.width);
      const h = parseFloat(ps.height);
      if (!(w > 0 && h > 0)) return;
      const pad = {
        l: r.left + n(cs.borderLeftWidth),
        t: r.top + n(cs.borderTopWidth),
        r: r.right - n(cs.borderRightWidth),
        b: r.bottom - n(cs.borderBottomWidth)
      };
      let L = pad.l;
      let T = pad.t;
      let bw = w;
      let bh = h;
      if (ps.position === "absolute") {
        if (cs.position === "static") return;
        bw = w + n(ps.paddingLeft) + n(ps.paddingRight) + n(ps.borderLeftWidth) + n(ps.borderRightWidth);
        bh = h + n(ps.paddingTop) + n(ps.paddingBottom) + n(ps.borderTopWidth) + n(ps.borderBottomWidth);
        L = ps.left !== "auto" ? pad.l + n(ps.left) : ps.right !== "auto" ? pad.r - n(ps.right) - bw : pad.l;
        T = ps.top !== "auto" ? pad.t + n(ps.top) : ps.bottom !== "auto" ? pad.b - n(ps.bottom) - bh : pad.t;
        const m = ps.transform.match(/^matrix\(([^)]+)\)$/);
        if (m) {
          const k = m[1].split(",").map(Number);
          L += k[4];
          T += k[5];
        }
      } else if (empty) {
        const cl = pad.l + n(cs.paddingLeft);
        const ct = pad.t + n(cs.paddingTop);
        const cw = pad.r - n(cs.paddingRight) - cl;
        const ch = pad.b - n(cs.paddingBottom) - ct;
        L = cl + Math.max(0, (cw - w) / 2);
        T = ct + Math.max(0, (ch - h) / 2);
      } else {
        return;
      }
      const fake = new DOMRect(L, T, bw, bh);
      if (!intersect(ltrb(fake), ctx.clip)) return;
      emitBox(document.createElement("span"), ps, fake, { ...ctx, op: ctx.op * pop }, ctx.key());
    }
    function mediaFor(el, cs) {
      const tag = el.localName;
      const fit = `object-fit:${cs.objectFit};object-position:${cs.objectPosition};`;
      if (tag === "img") {
        const src = imgSrc(el);
        if (!src) return null;
        const m = document.createElement("img");
        m.src = src;
        m.decoding = "async";
        m.setAttribute("style", fit + "display:block;width:100%;height:100%;");
        m.draggable = false;
        return { el: m, sig: src, transparentPh: el.classList.contains("nguyen-discord-decor") || el.classList.contains("avatar-frame") };
      }
      if (tag === "svg") {
        const m = cloneStyled(el);
        m.setAttribute("width", "100%");
        m.setAttribute("height", "100%");
        const mStyle = m.style;
        mStyle.display = "block";
        mStyle.overflow = "visible";
        mStyle.margin = "0";
        mStyle.position = "static";
        mStyle.transformOrigin = "50% 50%";
        const h = m.outerHTML;
        return { el: m, sig: h.length + ":" + h.slice(0, 160), transparentPh: true };
      }
      if (tag === "video") {
        const poster = videoPoster(el);
        if (poster) {
          const m = document.createElement("img");
          m.src = poster;
          m.setAttribute("style", "object-fit:contain;object-position:center;display:block;width:100%;height:100%;background:transparent;");
          m.draggable = false;
          return { el: m, sig: poster.slice(0, 140), transparentPh: true };
        }
        const d = document.createElement("div");
        d.setAttribute("style", "background:rgba(24,26,32,0.5);width:100%;height:100%;");
        return { el: d, sig: "video", transparentPh: false };
      }
      if (tag === "canvas") {
        const src = canvasPixels(el);
        if (src) {
          const m = document.createElement("img");
          m.src = src;
          m.setAttribute("style", "display:block;width:100%;height:100%;object-fit:contain;");
          return { el: m, sig: src.slice(0, 120) + src.length, transparentPh: true };
        }
      }
      return null;
    }
    function emitMedia(el, cs, r, ctx, key) {
      let src = el;
      let scs = cs;
      if (el.localName === "picture") {
        const innerImg = el.querySelector("img");
        if (!innerImg) return;
        src = innerImg;
        scs = css(innerImg);
      }
      const m = mediaFor(src, scs);
      if (!m) return;
      const b = conv(r, ctx.layer);
      add({
        kind: "image",
        layer: ctx.layer,
        ...b,
        blend: cs.mixBlendMode !== "normal" ? cs.mixBlendMode : ctx.blend || "",
        media: m.el,
        frame: styleString(cs, [
          "border-top-width",
          "border-right-width",
          "border-bottom-width",
          "border-left-width",
          "border-top-style",
          "border-right-style",
          "border-bottom-style",
          "border-left-style",
          "border-top-color",
          "border-right-color",
          "border-bottom-color",
          "border-left-color"
        ]),
        radius: cs.borderRadius,
        shadow: cs.boxShadow !== "none" ? cs.boxShadow : "",
        bg: alphaOf(cs.backgroundColor) > 0.01 ? cs.backgroundColor : "",
        transparentPh: m.transparentPh,
        draw: null,
        styled: false,
        key,
        op: ctx.op,
        clip: clipFor(r, ctx.clip, ctx.layer),
        parentBox: ctx.boxItem,
        sig: m.sig
      });
    }
    function emitForm(el, cs, r, ctx, key) {
      const tag = el.localName;
      const type = (el.getAttribute("type") || "").toLowerCase();
      if (type === "hidden") return;
      const b = conv(r, ctx.layer);
      const boxIt = emitBox(el, cs, r, ctx, key);
      let text = "";
      if (tag === "input" || tag === "textarea") {
        text = el.value || el.getAttribute("placeholder") || "";
      }
      if (!text.trim()) return;
      const root = document.createElement("div");
      root.setAttribute(
        "style",
        styleString(cs, TEXT_PROPS) + "display:flex;align-items:center;padding:4px 10px;margin:0;box-sizing:border-box;width:100%;height:100%;overflow:hidden;white-space:pre;"
      );
      root.textContent = text;
      textItem(
        { ...b, layer: ctx.layer, key: key + 0.5, op: ctx.op, clip: clipFor(r, ctx.clip, ctx.layer), parentBox: boxIt || ctx.boxItem, blend: ctx.blend || "" },
        root,
        { ...b },
        cs
      );
    }
    function walk(el, ctx, parent) {
      if (items.length >= MAX_ITEMS) return;
      if (shouldSkipEl(el)) return;
      const tag = el.localName;
      const cs = css(el);
      const disp = cs.display;
      if (disp === "none") return;
      const op = ctx.op * parseFloat(cs.opacity);
      if (!(op > 0.03) && el !== html && el !== body) return;
      if (disp === "contents") {
        const keyFn2 = () => (ctx.zTop || 0) * 1e7 + (ctx.posd ? 5e6 : 0) + order++;
        let run2 = [];
        const flushRun = () => {
          if (run2.some((n) => /\S/.test(n.data || ""))) {
            emitRun(el, cs, run2, { ...ctx, key: keyFn2 });
          }
          run2 = [];
        };
        for (const c of kidsOf(el)) {
          if (c.nodeType === 3) run2.push(c);
          else if (c.nodeType === 1) {
            flushRun();
            walk(c, ctx, parent);
          }
        }
        flushRun();
        return;
      }
      const r = el.getBoundingClientRect();
      const isRootShell = el === html || el === body;
      if (!isRootShell) {
        const clipsSelf = cs.overflowX !== "visible" && cs.overflowY !== "visible";
        if (clipsSelf && (r.width <= 2 || r.height <= 2)) return;
        if (cs.position === "absolute" && /rect\(0px,? 0px,? 0px,? 0px\)/.test(cs.clip)) return;
        if (/inset\(50%\)|circle\(0px/.test(cs.clipPath)) return;
      }
      let layer = ctx.layer;
      let clip = ctx.clip;
      let zTop = ctx.zTop;
      let posd = ctx.posd;
      const pos = cs.position;
      if (pos === "fixed" && layer !== "over") {
        layer = "over";
        clip = viewClip;
      }
      const pe = el.parentElement;
      const flexItem = pos === "static" && pe !== null && /flex|grid/.test(css(pe).display);
      if (pos !== "static" || flexItem) {
        if (cs.zIndex !== "auto") {
          if (zTop == null) zTop = parseInt(cs.zIndex, 10) || 0;
        } else if (pos !== "static") {
          posd = true;
        }
      }
      const keyFn = () => (zTop || 0) * 1e7 + (posd ? 5e6 : 0) + order++;
      const visible = cs.visibility === "visible";
      const box = conv(r, layer);
      const emit = !isRootShell && visible && inBounds(box, layer) && !!intersect(ltrb(r), clip);
      const node = {
        el,
        tag,
        cls: el.getAttribute && el.getAttribute("class") || "",
        layer,
        start: items.length,
        end: items.length,
        kids: [],
        box
      };
      (parent ? parent.kids : roots).push(node);
      if (REPLACED.has(tag) || FORMS.has(tag)) {
        if (emit) {
          if (FORMS.has(tag)) emitForm(el, cs, r, { ...ctx, layer, clip, op }, keyFn());
          else emitMedia(el, cs, r, { ...ctx, layer, clip, op }, keyFn());
        }
        node.end = items.length;
        return;
      }
      let boxItem = ctx.boxItem;
      if (emit) {
        const b = emitBox(el, cs, r, { ...ctx, layer, clip, op }, keyFn());
        if (b) boxItem = b;
      }
      let kidClip = clip;
      if (!isRootShell && (cs.overflowX !== "visible" || cs.overflowY !== "visible")) {
        const bl = parseFloat(cs.borderLeftWidth) || 0;
        const bt = parseFloat(cs.borderTopWidth) || 0;
        const br = parseFloat(cs.borderRightWidth) || 0;
        const bb = parseFloat(cs.borderBottomWidth) || 0;
        const clipped = intersect(clip, { l: r.left + bl, t: r.top + bt, r: r.right - br, b: r.bottom - bb });
        if (!clipped) {
          node.end = items.length;
          return;
        }
        kidClip = clipped;
      }
      const blend = cs.mixBlendMode !== "normal" ? cs.mixBlendMode : ctx.blend;
      const kctx = { op, layer, clip: kidClip, zTop, posd, boxItem, key: keyFn, blend };
      if (cs.contentVisibility === "hidden") {
        node.end = items.length;
        return;
      }
      const kids = kidsOf(el);
      const emptyEl = !kids.some((k) => k.nodeType === 3 && /\S/.test(k.data) || k.nodeType === 1);
      const directText = kids.some((n) => n.nodeType === 3 && /\S/.test(n.data));
      const kinds = [];
      let allRun = !el.shadowRoot;
      let anyText = directText || emptyEl && hasPseudoText(el);
      for (const n of kids) {
        if (n.nodeType === 3) {
          kinds.push(1);
          continue;
        }
        if (n.nodeType !== 1 || SKIP_TAGS.has(n.localName)) {
          kinds.push(0);
          continue;
        }
        const nel = n;
        const d = css(nel).display;
        if (d === "none") {
          kinds.push(0);
          continue;
        }
        let inl = false;
        const nt = nel.localName;
        if (nel.shadowRoot || nt === "slot") inl = false;
        else if (nt === "br" || nt === "wbr") inl = true;
        else if (d === "inline") inl = allInline(nel);
        else if (directText && d.startsWith("inline")) inl = true;
        if (inl && !anyText && /\S/.test(nel.textContent || "")) anyText = true;
        kinds.push(inl ? 1 : 2);
        if (!inl) allRun = false;
      }
      if (allRun && anyText && !isRootShell) {
        if (emit) emitLeaf(el, cs, r, kctx, keyFn());
        node.end = items.length;
        return;
      }
      if (emit) emitPseudoBox(el, cs, r, kctx, "::before", emptyEl);
      let run = [];
      const flush = () => {
        if (!run.length) return;
        const hasText = run.some((n) => n.nodeType === 3 ? /\S/.test(n.data) : /\S/.test(n.textContent || ""));
        if (hasText) {
          if (visible) emitRun(el, cs, run, kctx);
        } else {
          for (const n of run) if (n.nodeType === 1) walk(n, { ...kctx }, node);
        }
        run = [];
      };
      kids.forEach((n, i) => {
        if (kinds[i] === 1) run.push(n);
        else if (kinds[i] === 2) {
          flush();
          walk(n, { ...kctx }, node);
        }
      });
      flush();
      if (emit) emitPseudoBox(el, cs, r, kctx, "::after", emptyEl);
      node.end = items.length;
    }
    walk(html, { op: 1, layer: "world", clip: fullWorldClip, zTop: null, posd: false, boxItem: null, blend: "" }, null);
    const groups = [];
    const kindsSig = (n) => {
      let s = "";
      for (let i = n.start; i < n.end; i++) s += items[i].kind[0];
      return s;
    };
    const similar = (a, b, loose) => a.w > 0 && b.w > 0 && a.h > 0 && b.h > 0 && a.h / b.h < 1.8 && b.h / a.h < 1.8 && (loose || a.w / b.w < 1.6 && b.w / a.w < 1.6);
    function findGroups(node, inCopy) {
      if (inCopy) return;
      const buckets = /* @__PURE__ */ new Map();
      for (const k of node.kids) {
        const n = k.end - k.start;
        if (n < 1 || n > 28) continue;
        if (n === 1 && items[k.start].kind === "text" && (items[k.start].text || "").length > 40) continue;
        const sig = `${k.tag}|${k.cls}|${k.layer}|${kindsSig(k)}`;
        const list = buckets.get(sig) || [];
        list.push(k);
        buckets.set(sig, list);
      }
      const copies = /* @__PURE__ */ new Set();
      for (const list of buckets.values()) {
        if (list.length < 2) continue;
        const m = list[0];
        const loose = m.end - m.start === 1 && items[m.start].kind === "text";
        const members = list.filter((k) => similar(k.box, m.box, loose));
        if (members.length < 2) continue;
        const g = {
          id: groups.length,
          master: members[0],
          copies: members.slice(1),
          src: { items: [], box: members[0].box },
          dst: []
        };
        groups.push(g);
        for (const c of g.copies) copies.add(c);
      }
      for (const k of node.kids) findGroups(k, copies.has(k));
    }
    for (const r of roots) findGroups(r, false);
    for (const g of groups) {
      for (const c of g.copies) {
        for (let i = c.start; i < c.end; i++) {
          const it = items[i];
          if (it.copyOf) continue;
          it.copyOf = items[g.master.start + (i - c.start)];
          it.group = g;
        }
      }
    }
    const twinKey = /* @__PURE__ */ new Map();
    for (const it of items) {
      if (it.kind !== "text" || it.copyOf || !it.text || !it.tb) continue;
      const k = `${it.layer}|${Math.round(it.tb.x / 4)}|${Math.round(it.tb.y / 4)}|${it.text}`;
      const m = twinKey.get(k);
      if (m) it.twinOf = m;
      else twinKey.set(k, it);
    }
    const tasks = [];
    const mk = (y, spec, deps, layer) => {
      const t = { id: tasks.length, y, gate: y, layer, spec, deps, state: "wait", doneAt: 0 };
      tasks.push(t);
      return t;
    };
    for (const it of items) {
      if (it.copyOf) continue;
      if (it.twinOf) {
        it.final = it.twinOf.final;
        continue;
      }
      const deps = it.parentBox?.final ? [...it.parentBox.final] : [];
      const y = it.kind === "text" && it.tb ? it.tb.y : it.y;
      let spec;
      if (it.kind === "rect") spec = { type: "rect", it };
      else if (it.kind === "image") spec = { type: "image", it };
      else if (it.kind === "line") spec = { type: "line", it };
      else spec = { type: "text", it };
      it.task = mk(y, spec, deps, it.layer);
      it.final = [it.task];
    }
    for (let gi = groups.length - 1; gi >= 0; gi--) {
      const g = groups[gi];
      const mItems = items.slice(g.master.start, g.master.end);
      const masterFinals = [];
      for (const it of mItems) if (it.final) masterFinals.push(...it.final);
      if (g.master.start < g.master.end && items[g.master.start].parentBox?.final) {
        masterFinals.push(...items[g.master.start].parentBox?.final || []);
      }
      g.src = { items: mItems, box: g.master.box };
      g.dst = g.copies.map((c, k) => {
        const its = items.slice(c.start, c.end).filter((it) => it.group === g);
        const minY = Math.min(...its.map((it) => it.kind === "text" && it.tb ? it.tb.y : it.y));
        const task = mk(minY, { type: "dup", g, k }, masterFinals, c.layer);
        for (const it of its) {
          it.dupTask = task;
          it.final = [task];
          const m = it.copyOf;
          let type = null;
          if (m) {
            if (it.kind === "text" && it.sig !== m.sig) type = "edit";
            else if (it.kind === "image" && it.sig !== m.sig) type = "swap";
            else if (it.kind === "rect" && it.sig !== m.sig) type = "restyle";
          }
          if (type) {
            const editSpec = { type, it };
            it.editTask = mk(it.kind === "text" && it.tb ? it.tb.y : it.y, editSpec, [task], c.layer);
            it.final = [task, it.editTask];
          }
        }
        return { items: its, box: c.box, task };
      });
    }
    const guides = [];
    const texts = items.filter((it) => it.kind === "text" && it.task && it.layer === "world" && (it.fs || 0) >= 12 && it.tb && it.tb.w > 24);
    const BAND = 820;
    const bands = /* @__PURE__ */ new Map();
    for (const it of texts) {
      if (!it.tb) continue;
      const bk = Math.floor(it.tb.y / BAND);
      const list = bands.get(bk) || [];
      list.push(it);
      bands.set(bk, list);
    }
    for (const [, list] of [...bands.entries()].sort((a, b) => a[0] - b[0])) {
      if (guides.length >= 8) break;
      const byX = /* @__PURE__ */ new Map();
      for (const it of list) {
        if (!it.tb) continue;
        const x = Math.round(it.tb.x);
        const arr = byX.get(x) || [];
        arr.push(it);
        byX.set(x, arr);
      }
      let bestX = null;
      for (const [x, l] of byX) {
        if (l.length >= 2 && (!bestX || l.length > bestX[1].length)) bestX = [x, l];
      }
      if (bestX) {
        const members = [...bestX[1]].sort((a, b) => (b.fs || 0) - (a.fs || 0)).slice(0, 2);
        const gy = Math.max(0, Math.min(...members.map((m) => m.tb?.y || 0)) - 28);
        const dummyTask = mk(gy, { type: "rect", it: members[0] }, [], "world");
        const g = {
          axis: "x",
          layer: "world",
          pos: bestX[0],
          cur: bestX[0],
          op: 1,
          flash: 0,
          dragging: false,
          vis: false,
          shownAt: null,
          task: dummyTask,
          deps: []
        };
        dummyTask.spec = { type: "guide", g };
        guides.push(g);
        for (const m of members) {
          if (m.task && m.task.spec.type === "text" && m.tb) {
            m.task.spec.snap = g;
            m.task.spec.snapDx = m.tb.x - bestX[0];
            g.deps.push(m.task);
          }
        }
      }
      const byY = /* @__PURE__ */ new Map();
      for (const it of list) {
        if (!it.tb) continue;
        const y = Math.round(it.tb.y);
        const arr = byY.get(y) || [];
        arr.push(it);
        byY.set(y, arr);
      }
      let bestY = null;
      for (const [y, l] of byY) {
        if (l.length >= 2 && (!bestY || l.length > bestY[1].length)) bestY = [y, l];
      }
      if (bestY) {
        const m = bestY[1].find((it) => it.task && it.task.spec.type === "text" && !it.task.spec.snap);
        if (m && m.task && m.task.spec.type === "text") {
          const dummyTask = mk(Math.max(0, bestY[0] - 24), { type: "rect", it: m }, [], "world");
          const g = {
            axis: "y",
            layer: "world",
            pos: bestY[0],
            cur: bestY[0],
            op: 1,
            flash: 0,
            dragging: false,
            vis: false,
            shownAt: null,
            task: dummyTask,
            deps: [m.task]
          };
          dummyTask.spec = { type: "guide", g };
          guides.push(g);
          m.task.spec.snap = g;
        }
      }
    }
    for (const it of items) {
      if (it.kind === "text" && it.task && it.task.spec.type === "text" && (it.fs || 0) >= 28 && it.tb && it.tb.h < 400) {
        it.task.spec.grow = true;
      }
    }
    for (const t of tasks) t.gate = t.y;
    for (let i = tasks.length - 1; i >= 0; i--) {
      const t = tasks[i];
      for (const d of t.deps) {
        if (t.gate < d.gate) d.gate = t.gate;
      }
    }
    return { items, tasks, groups, guides, docW, docH };
  }
  function wsOf(n, root) {
    for (let e = n; e && e !== root.parentNode; e = e.parentNode) {
      if (e instanceof HTMLElement && e.style && e.style.whiteSpace) return e.style.whiteSpace;
    }
    return "normal";
  }
  function prepText(it) {
    if (!it.full) return;
    const live = it.full.cloneNode(true);
    const units = [];
    let seq = "";
    const boxes = [];
    (function rec(n, box) {
      for (const c of [...n.childNodes]) {
        if (c.nodeType === 3) {
          const txt = c;
          let s = txt.data;
          const ws = wsOf(n, live);
          if (!/^pre|break-spaces/.test(ws)) s = s.replace(/[\t\n\r ]+/g, " ");
          if (!s.length) {
            txt.remove();
            continue;
          }
          units.push({ t: txt, s, len: s.length, box });
          seq += s;
        } else if (c.nodeType === 1) {
          const cel = c;
          const cssSt = cel.style;
          if (ATOMIC.has(cel.localName) || cel instanceof SVGElement || !/\S/.test(cel.textContent || "") && cssSt && boxyStyle(cssSt)) {
            units.push({ e: cel, len: 1, box, on: true });
            seq += "\u25A1";
          } else {
            const isH = cel instanceof HTMLElement;
            const b = isH && cssSt && boxyStyle(cssSt) ? cel : box;
            if (isH && b === cel) boxes.push(cel);
            rec(cel, b);
          }
        }
      }
    })(live, null);
    for (const u of units) {
      if (u.t) u.t.data = "";
      else if (u.e && "style" in u.e) {
        u.e.style.visibility = "hidden";
        u.on = false;
      }
    }
    for (const b of boxes) {
      b.style.visibility = "hidden";
    }
    it.live = live;
    it.units = units;
    it.seq = seq;
    it.total = seq.length;
    it.shown = 0;
    it.rshown = 0;
  }
  function revealText(it, n) {
    if (!it.units || !it.live) return null;
    let left = n;
    let last = null;
    for (const u of it.units) {
      const k = left <= 0 ? 0 : left >= u.len ? u.len : left;
      left -= k;
      if (u.t && u.s !== void 0) {
        const want = k === u.len ? u.s : u.s.slice(0, k);
        if (u.t.data !== want) u.t.data = want;
        if (k) last = u.t;
      } else if (u.e && "style" in u.e) {
        const on = k > 0;
        if (u.on !== on) {
          u.e.style.visibility = on ? "" : "hidden";
          u.on = on;
        }
        if (on) last = u.e;
      }
      if (k && u.box) {
        for (let b = u.box; b && b !== it.live; b = b.parentNode) {
          if (b instanceof HTMLElement && b.style.visibility === "hidden") {
            b.style.visibility = "";
          }
        }
      }
    }
    return last;
  }
  var SHADOW_STYLE = `
:host{all:initial;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif}
*{box-sizing:border-box}
.canvas-bg{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.cbg-layer{position:absolute;inset:0;opacity:0;transition:opacity .48s cubic-bezier(.22,1,.36,1);pointer-events:none}
.cbg-layer.is-top{opacity:1;z-index:1}
.bg-white{background-color:#ffffff;background-image:radial-gradient(rgba(15,23,42,.08) 1px,transparent 1px);background-size:24px 24px}
.bg-aurora{background:radial-gradient(ellipse 90% 70% at 18% 20%,rgba(16,185,129,.42),transparent 58%),radial-gradient(ellipse 80% 75% at 85% 24%,rgba(14,165,233,.38),transparent 55%),radial-gradient(ellipse 75% 70% at 52% 88%,rgba(139,92,246,.34),transparent 62%),linear-gradient(160deg,#040812 0%,#071522 52%,#050711 100%)}
.bg-sunset{background:radial-gradient(ellipse 85% 65% at 78% 18%,rgba(244,63,94,.42),transparent 55%),radial-gradient(ellipse 75% 70% at 22% 78%,rgba(251,146,60,.34),transparent 58%),radial-gradient(ellipse 70% 60% at 50% 45%,rgba(168,85,247,.28),transparent 60%),linear-gradient(165deg,#13081c 0%,#1f0d24 52%,#0b0712 100%)}
.bg-nebula{background:radial-gradient(rgba(255,255,255,.32) 1px,transparent 1px),radial-gradient(ellipse 80% 70% at 26% 32%,rgba(99,102,241,.44),transparent 58%),radial-gradient(ellipse 75% 65% at 78% 72%,rgba(236,72,153,.35),transparent 58%),linear-gradient(165deg,#050614 0%,#0b0c24 55%,#04040a 100%);background-size:36px 36px,100% 100%,100% 100%,100% 100%}
.bg-sakura{background:radial-gradient(ellipse 80% 65% at 74% 26%,rgba(244,114,182,.38),transparent 56%),radial-gradient(ellipse 75% 70% at 24% 80%,rgba(192,132,252,.28),transparent 58%),linear-gradient(165deg,#0d0a1a 0%,#180f24 55%,#08070f 100%)}
.bg-dark{background-color:#090a0b;background-image:radial-gradient(ellipse 70% 45% at 50% 0%,rgba(255,255,255,.045),transparent 65%)}
.bg-scrim{background-color:rgba(5,6,8,.12)}
.layer,.port{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.world{position:absolute;left:0;top:0;will-change:transform}
.it{position:absolute;left:0;top:0;transform-origin:0 0}
.it.settle{transition:transform .3s cubic-bezier(.2,.8,.2,1)}
.r{background-color:#3B3D42;transition:background-color .22s ease,border-radius .22s ease}
.r.st{background-color:transparent}
.r>.f{position:absolute;inset:0;opacity:0;transition:opacity .22s ease,background-color .3s ease,border-radius .3s ease,box-shadow .3s ease,border-color .3s ease}
.r.st>.f{opacity:1}
.m{background-color:#3B3D42;overflow:hidden}
.m.trph{background-color:rgba(59,61,66,.45)}
.m>.ph{position:absolute;left:50%;top:50%;width:22px;height:22px;transform:translate(-50%,-50%);opacity:.7;transition:opacity .2s}
.m>.md{position:absolute;inset:0;width:100%;height:100%;opacity:0;clip-path:inset(0 0 100% 0);transition:opacity .35s ease,clip-path .55s cubic-bezier(.2,.75,.2,1)}
.m.sm>.md{transition:opacity .22s ease,clip-path .26s cubic-bezier(.2,.75,.2,1)}
.m.st{background-color:transparent;transition:background-color .3s ease .28s}
.m.st>.ph{opacity:0}
.m.st>.md{opacity:1;clip-path:inset(0 0 0 0)}
.m>.md.swap{animation:swap .45s ease}
@keyframes swap{from{opacity:0;filter:blur(6px)}}
.m>.fr{position:absolute;inset:0;pointer-events:none}
.l svg{position:absolute;left:0;top:0;overflow:visible}
.caret{display:inline-block;width:1.5px;height:1.1em;margin-left:1px;margin-right:-2.5px;vertical-align:text-bottom;background:currentColor;animation:blink 1s steps(1) infinite}
@keyframes blink{50%{opacity:0}}
.sa{background-color:rgba(13,153,255,.28)!important}
.ov{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.badges,.cursors{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.badge{position:absolute;transform:translate(-50%);padding:1px 5px;border-radius:3px;color:#fff;font:600 10.5px/16px Inter,system-ui,-apple-system,"Segoe UI",sans-serif;white-space:nowrap;font-variant-numeric:tabular-nums;box-shadow:0 2px 8px rgba(0,0,0,.35)}
.cursor{position:absolute;left:0;top:0;will-change:transform;pointer-events:none;z-index:5}
.cursor svg{position:absolute;left:0;top:0;overflow:visible;filter:drop-shadow(0 1.5px 2px rgba(0,0,0,.45))}
.cursor .tag{position:absolute;left:0;top:0;transform:translate(15px,16px);padding:2.5px 7px;border-radius:999px;font:700 10.5px/1.2 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.01em;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.42),0 0 0 1px rgba(255,255,255,.2)}
.rulers{position:absolute;inset:0;pointer-events:none}
.ruler{position:absolute;background:rgba(32,33,38,.92);pointer-events:none;backdrop-filter:blur(8px);transition:background .35s ease,border-color .35s ease}
.rulers.is-light .ruler{background:rgba(245,246,248,.96);border-color:#e2e5ea}
.rulers.is-light .ruler-corner{background:#f5f6f8;border-color:#e2e5ea}
.ruler svg{display:block}
.ruler-top{top:0;left:0;right:0;height:20px;border-bottom:1px solid #3a3a3a}
.ruler-left{top:0;left:0;bottom:0;width:20px;border-right:1px solid #3a3a3a}
.ruler-corner{position:absolute;top:0;left:0;width:20px;height:20px;background:rgba(32,33,38,.96);border-right:1px solid #3a3a3a;border-bottom:1px solid #3a3a3a;transition:background .35s ease}
.rtext{font:500 9px Inter,system-ui,-apple-system,sans-serif;fill:#8c8c8c}
.rulers.is-light .rtext{fill:#6b7280}
.rsel{fill:#0d99ff}

/* Glassmorphic Studio Horizontal Background Carousel Popup */
.bg-popup{position:fixed;top:44%;left:50%;width:min(560px,calc(100vw - 32px));padding:14px 14px 12px;border-radius:20px;background:rgba(14,16,22,.88);backdrop-filter:blur(22px) saturate(145%);-webkit-backdrop-filter:blur(22px) saturate(145%);border:1px solid rgba(255,255,255,.15);box-shadow:0 30px 76px rgba(0,0,0,.46),inset 0 1px 0 rgba(255,255,255,.16);color:#f8fafc;z-index:4;pointer-events:none;opacity:0;transform:translate(-50%,-46%) scale(.94);transition:opacity .26s cubic-bezier(.22,1,.36,1),transform .28s cubic-bezier(.22,1,.36,1)}
.bg-popup.is-open{opacity:1;transform:translate(-50%,-50%) scale(1)}
.bg-popup-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 2px 10px;border-bottom:1px solid rgba(255,255,255,.09);margin-bottom:12px}
.bg-popup-brand{display:flex;align-items:center;gap:8px;min-width:0}
.bg-popup-icon{width:22px;height:22px;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#0D99FF,#8B5CF6);color:#fff;font-size:11px;flex-shrink:0;box-shadow:0 3px 10px rgba(13,153,255,.35)}
.bg-popup-title{font:700 12.5px/1.2 Inter,system-ui,sans-serif;color:#ffffff;letter-spacing:-.01em}
.bg-popup-status{font:600 10.5px/1.2 Inter,system-ui,sans-serif;color:#7dd3fc;background:rgba(13,153,255,.14);border:1px solid rgba(13,153,255,.28);padding:3px 8px;border-radius:999px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px}
.bg-popup-pill{font:600 10px/1 Inter,system-ui,sans-serif;color:rgba(226,232,240,.78);background:rgba(255,255,255,.08);padding:4px 8px;border-radius:999px;flex-shrink:0}
.bg-carousel{position:relative;overflow:hidden;padding:4px 2px 6px;-webkit-mask-image:linear-gradient(90deg,transparent 0%,#000 5%,#000 95%,transparent 100%);mask-image:linear-gradient(90deg,transparent 0%,#000 5%,#000 95%,transparent 100%)}
.bg-track{display:flex;align-items:stretch;gap:12px;will-change:transform;transform:translate3d(0,0,0)}
.bg-card{position:relative;width:156px;height:102px;border-radius:13px;overflow:hidden;flex-shrink:0;border:1.5px solid rgba(255,255,255,.14);background:#0b0d13;transition:transform .2s cubic-bezier(.22,1,.36,1),border-color .18s ease,box-shadow .2s ease}
.bg-card.is-hovered{transform:translateY(-2px) scale(1.02);border-color:rgba(255,255,255,.45);box-shadow:0 12px 24px rgba(0,0,0,.45)}
.bg-card.is-selected{border-color:#0D99FF;box-shadow:0 0 0 2px rgba(13,153,255,.35),0 14px 28px rgba(13,153,255,.22)}
.bg-card-art{position:absolute;inset:0;background-size:cover;background-position:center}
.bg-card-art video{width:100%;height:100%;object-fit:cover;display:block}
.bg-card-grad{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.04) 22%,rgba(4,6,11,.84) 100%)}
.bg-card[data-bg-opt="white"] .bg-card-grad{background:linear-gradient(180deg,rgba(15,23,42,.02) 30%,rgba(15,23,42,.72) 100%)}
.bg-card-badge{position:absolute;top:7px;left:7px;padding:2px 6px;border-radius:999px;background:rgba(13,153,255,.92);color:#fff;font:700 8.5px/1.1 Inter,system-ui,sans-serif;letter-spacing:.04em;box-shadow:0 2px 8px rgba(0,0,0,.4)}
.bg-card-check{position:absolute;top:7px;right:7px;width:18px;height:18px;border-radius:999px;display:flex;align-items:center;justify-content:center;background:#0D99FF;color:#fff;font-size:10px;font-weight:700;opacity:0;transform:scale(.55);transition:opacity .16s ease,transform .18s ease;box-shadow:0 2px 8px rgba(0,0,0,.35)}
.bg-card.is-selected .bg-card-check{opacity:1;transform:scale(1)}
.bg-card-meta{position:absolute;left:9px;right:9px;bottom:8px;display:flex;flex-direction:column;gap:1px}
.bg-card-name{font:700 11.5px/1.2 Inter,system-ui,sans-serif;color:#ffffff;text-shadow:0 1px 3px rgba(0,0,0,.55)}
.bg-card-sub{font:500 9.5px/1.2 Inter,system-ui,sans-serif;color:rgba(226,232,240,.82);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bg-rail{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:8px;padding:2px 2px 0}
.bg-rail-track{position:relative;flex:1;height:4px;border-radius:999px;background:rgba(255,255,255,.12);overflow:hidden}
.bg-rail-thumb{position:absolute;top:0;left:0;height:100%;width:32%;border-radius:999px;background:linear-gradient(90deg,#38bdf8,#0D99FF);box-shadow:0 0 8px rgba(13,153,255,.55)}
.bg-rail-hint{font:500 9.5px/1 Inter,system-ui,sans-serif;color:rgba(203,213,225,.66);white-space:nowrap}

/* Welcome enter caption typed by AI */
.welcome-caption{position:fixed;left:50%;bottom:48px;transform:translateX(-50%);padding:6px 14px;border-radius:999px;background:rgba(16,18,22,.68);border:1px solid rgba(255,255,255,.12);color:rgba(244,244,246,.9);font:500 12.5px/1.3 Inter,system-ui,sans-serif;letter-spacing:.02em;pointer-events:none;opacity:0;transition:opacity .25s ease;backdrop-filter:blur(8px)}
.welcome-caption.on{opacity:1}

.skip-pill{all:unset;position:fixed;top:26px;left:28px;z-index:8;pointer-events:auto;cursor:pointer;display:none;align-items:center;gap:6px;padding:5px 11px;border-radius:999px;background:rgba(16,18,24,.78);border:1px solid rgba(255,255,255,.16);color:rgba(245,245,248,.92);font:600 11px/1 Inter,system-ui,-apple-system,sans-serif;backdrop-filter:blur(10px);box-shadow:0 6px 20px rgba(0,0,0,.45);transition:background .15s,border-color .15s}
.skip-pill.on{display:inline-flex}
.skip-pill:hover{background:rgba(36,40,52,.92);border-color:rgba(255,255,255,.35)}
@media (max-width:479px){
  .rulers{display:none!important}
  .skip-pill{top:14px;left:14px;padding:4px 9px;font-size:10px}
  .cursor .tag{font-size:9.5px;padding:2px 6px}
  .bg-popup{padding:11px 11px 10px;border-radius:16px}
  .bg-popup-status{display:none}
  .bg-card{width:136px;height:90px}
}
`;
  function bgClassFor(mode) {
    switch (mode) {
      case "white":
        return "bg-white";
      case "aurora":
        return "bg-aurora";
      case "sunset":
        return "bg-sunset";
      case "nebula":
        return "bg-nebula";
      case "sakura":
        return "bg-sakura";
      case "dark":
        return "bg-dark";
      case "scrim":
        return "bg-scrim";
      default:
        return "";
    }
  }
  function presetToBgMode(p) {
    switch (p) {
      case "white":
        return "white";
      case "aurora":
        return "aurora";
      case "sunset":
        return "sunset";
      case "nebula":
        return "nebula";
      case "sakura":
        return "sakura";
      case "obsidian":
        return "dark";
      case "user-live":
        return "scrim";
    }
  }
  var SwarmView = class {
    constructor(onSkip) {
      __publicField(this, "host");
      __publicField(this, "root");
      __publicField(this, "canvasBg");
      __publicField(this, "bgLayers");
      __publicField(this, "activeBgLayer", 0);
      __publicField(this, "port");
      __publicField(this, "world");
      __publicField(this, "over");
      __publicField(this, "bgPopup");
      __publicField(this, "bgCarousel");
      __publicField(this, "bgTrack");
      __publicField(this, "bgStatusEl");
      __publicField(this, "bgRailThumb");
      __publicField(this, "welcomeCaption");
      __publicField(this, "ov");
      __publicField(this, "badges");
      __publicField(this, "cursorsEl");
      __publicField(this, "rulers");
      __publicField(this, "skipBtn");
      __publicField(this, "W", window.innerWidth);
      __publicField(this, "H", window.innerHeight);
      __publicField(this, "lightRulers", false);
      __publicField(this, "carouselScroll", 0);
      __publicField(this, "cursorEls", /* @__PURE__ */ new Map());
      __publicField(this, "settleTimers", /* @__PURE__ */ new WeakMap());
      __publicField(this, "nodeSrc", /* @__PURE__ */ new WeakMap());
      __publicField(this, "nodeCss", /* @__PURE__ */ new WeakMap());
      __publicField(this, "lastOv", "");
      __publicField(this, "lastBadges", "");
      __publicField(this, "rulersOn", false);
      for (const old of document.querySelectorAll("[data-swarm-rebuild]")) old.remove();
      const host = document.createElement("div");
      host.id = "swarmRebuildHost";
      host.setAttribute("data-swarm-rebuild", "");
      host.style.cssText = "position:fixed;inset:0;z-index:120;pointer-events:none;opacity:1;transition:opacity .42s ease;";
      this.host = host;
      const cardsHtml = BG_PRESETS.map((p) => {
        const cls = bgClassFor(presetToBgMode(p.id)) || "bg-dark";
        return `<div class="bg-card${p.id === "white" ? " is-selected" : ""}" data-bg-opt="${p.id}">
        <div class="bg-card-art ${cls}" data-art="${p.id}"></div>
        <div class="bg-card-grad"></div>
        ${p.badge ? `<span class="bg-card-badge">${p.badge}</span>` : ""}
        <span class="bg-card-check">\u2713</span>
        <div class="bg-card-meta">
          <span class="bg-card-name">${p.name}</span>
          <span class="bg-card-sub" data-sub="${p.id}">${p.sub}</span>
        </div>
      </div>`;
      }).join("");
      const root = host.attachShadow({ mode: "open" });
      this.root = root;
      root.innerHTML = `<style>${SHADOW_STYLE}</style>
<div class="canvas-bg"><div class="cbg-layer is-top"></div><div class="cbg-layer"></div></div>
<div class="port"><div class="world"></div></div>
<div class="layer over"></div>
<div class="bg-popup" data-swarm-popup>
  <div class="bg-popup-head">
    <div class="bg-popup-brand">
      <span class="bg-popup-icon">\u2726</span>
      <span class="bg-popup-title">Background Studio</span>
    </div>
    <span class="bg-popup-status" data-popup-status>Previewing \xB7 Blank White</span>
    <span class="bg-popup-pill">${BG_PRESETS.length} Themes</span>
  </div>
  <div class="bg-carousel" data-bg-carousel>
    <div class="bg-track" data-bg-track>${cardsHtml}</div>
  </div>
  <div class="bg-rail">
    <div class="bg-rail-track"><div class="bg-rail-thumb" data-bg-thumb></div></div>
    <span class="bg-rail-hint">Drag to browse \xB7 Click to preview</span>
  </div>
</div>
<div class="welcome-caption"></div>
<svg class="ov"></svg>
<div class="badges"></div>
<div class="cursors"></div>
<div class="rulers"></div>
<button type="button" class="skip-pill" data-swarm-skip title="Skip animation (Esc)">Skip \xB7 Esc</button>`;
      this.canvasBg = root.querySelector(".canvas-bg");
      const layers = root.querySelectorAll(".cbg-layer");
      this.bgLayers = [layers[0], layers[1]];
      this.port = root.querySelector(".port");
      this.world = root.querySelector(".world");
      this.over = root.querySelector(".over");
      this.bgPopup = root.querySelector("[data-swarm-popup]");
      this.bgCarousel = root.querySelector("[data-bg-carousel]");
      this.bgTrack = root.querySelector("[data-bg-track]");
      this.bgStatusEl = root.querySelector("[data-popup-status]");
      this.bgRailThumb = root.querySelector("[data-bg-thumb]");
      this.welcomeCaption = root.querySelector(".welcome-caption");
      this.ov = root.querySelector(".ov");
      this.badges = root.querySelector(".badges");
      this.cursorsEl = root.querySelector(".cursors");
      this.rulers = root.querySelector(".rulers");
      this.skipBtn = root.querySelector("[data-swarm-skip]");
      this.skipBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        onSkip();
      });
      document.documentElement.appendChild(host);
      this.measure();
    }
    measure() {
      this.W = window.innerWidth;
      this.H = window.innerHeight;
    }
    setCanvasBg(mode, instant = false) {
      const cls = bgClassFor(mode);
      if (!cls || mode === "none") {
        this.bgLayers[0].classList.remove("is-top");
        this.bgLayers[1].classList.remove("is-top");
        return;
      }
      const prevIdx = this.activeBgLayer;
      const nextIdx = 1 - prevIdx;
      const nextEl = this.bgLayers[nextIdx];
      const prevEl = this.bgLayers[prevIdx];
      if (instant) {
        nextEl.style.transition = "none";
        prevEl.style.transition = "none";
      }
      nextEl.className = `cbg-layer ${cls} is-top`;
      prevEl.classList.remove("is-top");
      if (instant) {
        void nextEl.offsetHeight;
        nextEl.style.transition = "";
        prevEl.style.transition = "";
      }
      this.activeBgLayer = nextIdx;
    }
    setLightTheme(light) {
      this.lightRulers = light;
      this.rulers.classList.toggle("is-light", light);
    }
    setActiveBuildMode(active) {
      this.skipBtn.classList.toggle("on", active);
    }
    syncUserLivePreview() {
      const art = this.bgPopup.querySelector('[data-art="user-live"]');
      const sub = this.bgPopup.querySelector('[data-sub="user-live"]');
      if (!art || !sub) return;
      art.replaceChildren();
      art.style.backgroundImage = "";
      const bgVideo = document.getElementById("bgVideo");
      const videoSrc = bgVideo?.currentSrc || bgVideo?.querySelector("source")?.getAttribute("src") || "";
      if (bgVideo && videoSrc) {
        const mini = document.createElement("video");
        mini.src = videoSrc;
        mini.muted = true;
        mini.playsInline = true;
        mini.autoplay = true;
        mini.loop = true;
        mini.preload = "auto";
        mini.setAttribute("aria-hidden", "true");
        art.className = "bg-card-art bg-dark";
        art.appendChild(mini);
        void mini.play().catch(() => {
        });
        sub.textContent = "Live Video";
        return;
      }
      const bgImg = document.querySelector(".bg-image");
      const imgStyle = bgImg ? getComputedStyle(bgImg).backgroundImage : "";
      if (imgStyle && imgStyle !== "none") {
        art.className = "bg-card-art bg-dark";
        art.style.backgroundImage = imgStyle;
        sub.textContent = "Custom Image";
        return;
      }
      art.className = "bg-card-art bg-aurora";
      sub.textContent = "Active Theme";
    }
    setPopupOpen(open) {
      if (open) {
        this.syncUserLivePreview();
        this.setCarouselScroll(0);
      }
      this.bgPopup.classList.toggle("is-open", open);
      if (!open) this.setPopupHover(null);
    }
    setPopupStatus(text) {
      this.bgStatusEl.textContent = text;
    }
    setPopupHover(opt) {
      for (const el of this.bgPopup.querySelectorAll("[data-bg-opt]")) {
        el.classList.toggle("is-hovered", el.dataset.bgOpt === opt);
      }
    }
    setPopupSelected(opt) {
      for (const el of this.bgPopup.querySelectorAll("[data-bg-opt]")) {
        el.classList.toggle("is-selected", el.dataset.bgOpt === opt);
      }
    }
    getMaxCarouselScroll() {
      const sw = this.bgTrack.scrollWidth;
      const cw = this.bgCarousel.clientWidth;
      if (sw > cw) return Math.max(0, sw - cw);
      const estCardW = this.W < 480 ? 148 : 168;
      const estViewW = Math.min(530, this.W - 60);
      return Math.max(0, BG_PRESETS.length * estCardW - estViewW);
    }
    getCarouselScroll() {
      return this.carouselScroll;
    }
    setCarouselScroll(px) {
      const maxS = this.getMaxCarouselScroll();
      const clamped = clamp(px, 0, maxS);
      this.carouselScroll = clamped;
      this.bgTrack.style.transform = `translate3d(${f1(-clamped)}px,0,0)`;
      const ratio = maxS > 0 ? clamped / maxS : 0;
      const thumbW = maxS > 0 ? clamp(this.bgCarousel.clientWidth / Math.max(1, this.bgTrack.scrollWidth) * 100, 22, 65) : 100;
      this.bgRailThumb.style.width = `${f1(thumbW)}%`;
      this.bgRailThumb.style.left = `${f1((100 - thumbW) * ratio)}%`;
    }
    getCarouselScrollTargetFor(opt) {
      const el = this.bgPopup.querySelector(`[data-bg-opt="${opt}"]`);
      const maxS = this.getMaxCarouselScroll();
      if (el && this.bgCarousel.clientWidth > 0) {
        const centerTarget = el.offsetLeft + el.offsetWidth * 0.5 - this.bgCarousel.clientWidth * 0.5;
        return clamp(centerTarget, 0, maxS);
      }
      const idx = Math.max(
        0,
        BG_PRESETS.findIndex((p) => p.id === opt)
      );
      const step = maxS / Math.max(1, BG_PRESETS.length - 1);
      return clamp(idx * step, 0, maxS);
    }
    getCarouselDragAnchor(fracX) {
      const r = this.bgCarousel.getBoundingClientRect();
      if (r.width > 40 && r.height > 30) {
        return { x: r.left + r.width * fracX, y: r.top + r.height * 0.54 };
      }
      return { x: this.W * 0.5 + (fracX - 0.5) * Math.min(460, this.W * 0.7), y: this.H * 0.45 };
    }
    getPopupOptionCenter(opt) {
      const el = this.bgPopup.querySelector(`[data-bg-opt="${opt}"]`);
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.width > 10 && r.height > 10) {
          return { x: clamp(r.left + r.width * 0.52, 28, this.W - 28), y: r.top + r.height * 0.5 };
        }
      }
      return { x: this.W * 0.5, y: this.H * 0.45 };
    }
    setWelcomeCaption(text) {
      if (text === null) {
        this.welcomeCaption.classList.remove("on");
        this.welcomeCaption.textContent = "";
      } else {
        this.welcomeCaption.classList.add("on");
        this.welcomeCaption.textContent = text;
      }
    }
    syncWorld() {
      this.world.style.transform = `translate3d(${-window.scrollX}px,${-window.scrollY}px,0)`;
    }
    resetStage() {
      const miniVideo = this.bgPopup.querySelector("video");
      if (miniVideo) {
        miniVideo.pause();
        miniVideo.removeAttribute("src");
        miniVideo.load();
        miniVideo.remove();
      }
      this.world.replaceChildren();
      this.over.replaceChildren();
      this.ov.innerHTML = "";
      this.badges.innerHTML = "";
      this.rulers.innerHTML = "";
      this.setPopupOpen(false);
      this.setPopupSelected("white");
      this.setPopupStatus("Previewing \xB7 Blank White");
      this.setCarouselScroll(0);
      this.setWelcomeCaption(null);
      this.lastOv = "";
      this.lastBadges = "";
      this.rulersOn = false;
    }
    mount(model) {
      this.world.replaceChildren();
      this.over.replaceChildren();
      this.world.style.width = model.docW + "px";
      this.world.style.height = model.docH + "px";
      const byLayer = { world: [], over: [] };
      for (const it of model.items) byLayer[it.layer].push(it);
      for (const layer of ["world", "over"]) {
        const list = byLayer[layer].sort((a, b) => a.key - b.key);
        const frag = document.createDocumentFragment();
        for (const it of list) frag.appendChild(this.makeNode(it));
        (layer === "world" ? this.world : this.over).appendChild(frag);
      }
    }
    makeNode(it) {
      const n = document.createElement("div");
      n.style.display = "none";
      it.node = n;
      if (it.kind === "rect") {
        n.className = "it r";
        const f = document.createElement("div");
        f.className = "f";
        n.appendChild(f);
      } else if (it.kind === "image") {
        n.className = (it.transparentPh ? "it m trph" : "it m") + (it.w <= 48 && it.h <= 48 ? " sm" : "");
        n.innerHTML = IMG_ICON;
      } else if (it.kind === "text") {
        n.className = "it t";
        prepText(it);
      } else if (it.kind === "line") {
        n.className = "it l";
        n.innerHTML = '<svg width="1" height="1"><path fill="none"/></svg>';
      }
      if (it.op < 0.999) n.style.opacity = String(it.op);
      if (it.blend) n.style.mixBlendMode = it.blend;
      return n;
    }
    renderItem(it) {
      const tw = it.twinOf;
      if (tw && it.twinVer !== tw.v) {
        it.twinVer = tw.v;
        it.vis = tw.vis;
        it.shown = tw.total ? Math.round((tw.shown || 0) / tw.total * (it.total || 0)) : it.total;
        it.dx = tw.dx;
        it.dy = tw.dy;
        it.scale = tw.scale;
        it.done = tw.done;
        it.v += 1;
      }
      if (it.rv === it.v || !it.node) return;
      it.rv = it.v;
      const n = it.node;
      if (!it.vis) {
        if (n.style.display !== "none") n.style.display = "none";
        return;
      }
      if (n.style.display === "none") n.style.display = "";
      if (it.settle) {
        it.settle = false;
        n.classList.add("settle");
        const prev = this.settleTimers.get(n);
        if (prev) clearTimeout(prev);
        this.settleTimers.set(
          n,
          setTimeout(() => n.classList.remove("settle"), 340)
        );
      }
      if (it.kind === "line" && it.pts) {
        n.style.transform = `translate(${it.dx}px,${it.dy}px)`;
        const pts = it.pts.slice(0, it.placed || 0);
        const d = pts.map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ") + (it.shut ? " Z" : "");
        const path = n.firstChild?.firstChild;
        if (path) {
          path.setAttribute("d", d);
          path.setAttribute("stroke", it.stroke || "#fff");
          path.setAttribute("stroke-width", String(it.sw || 1));
          path.setAttribute("stroke-linecap", "square");
          if (it.dash) path.setAttribute("stroke-dasharray", it.dash);
        }
        return;
      }
      const w = it.draw ? it.draw.w : it.w;
      const h = it.draw ? it.draw.h : it.h;
      let tf = `translate(${it.x + it.dx}px,${it.y + it.dy}px)`;
      if (it.scale !== 1) tf += ` scale(${it.scale})`;
      n.style.transform = tf;
      n.style.width = w + "px";
      n.style.height = h + "px";
      const c = it.clip;
      n.style.clipPath = it.done && c ? `inset(${Math.max(0, c.t - it.y)}px ${Math.max(0, it.x + it.w - c.r)}px ${Math.max(0, it.y + it.h - c.b)}px ${Math.max(0, c.l - it.x)}px)` : "";
      if (it.kind === "rect") {
        const css = (it.mode === "master" ? it.copyOf?.css : it.css) || "";
        if (this.nodeCss.get(n) !== css && n.firstChild instanceof HTMLElement) {
          n.firstChild.setAttribute("style", css);
          this.nodeCss.set(n, css);
        }
        n.classList.toggle("st", !!it.styled);
        const radius = (it.mode === "master" ? it.copyOf?.radius : it.radius) || "0px";
        n.style.borderRadius = it.styled ? radius : "0px";
      } else if (it.kind === "image") {
        const src = it.mode === "master" && it.copyOf ? it.copyOf : it;
        if (this.nodeSrc.get(n) !== src && src.media) {
          const old = n.querySelector(".md");
          const m = src.media.cloneNode(true);
          m.classList.add("md");
          if (old) {
            m.classList.add("swap");
            old.replaceWith(m);
          } else {
            n.appendChild(m);
          }
          this.nodeSrc.set(n, src);
          if (src.frame) {
            let fr = n.querySelector(".fr");
            if (!fr) {
              fr = document.createElement("div");
              fr.className = "fr";
              n.appendChild(fr);
            }
            fr.setAttribute("style", `${src.frame}border-radius:${src.radius || "0px"};`);
          }
        }
        n.classList.toggle("st", !!it.styled);
        n.style.borderRadius = it.styled ? src.radius || "0px" : "0px";
        n.style.boxShadow = it.styled ? src.shadow || "" : "";
        n.style.backgroundColor = it.styled && src.bg ? src.bg : "";
      } else if (it.kind === "text") {
        let content;
        if (it.mode === "master" && it.copyOf?.full) {
          if (!it.masterClone) it.masterClone = it.copyOf.full.cloneNode(true);
          content = it.masterClone;
        } else {
          content = it.live;
        }
        if (!content) return;
        if (n.firstChild !== content) {
          n.textContent = "";
          n.appendChild(content);
        }
        if (it.mode !== "master" && it.rshown !== it.shown) {
          it.lastRevealNode = revealText(it, it.shown || 0);
          it.rshown = it.shown;
        }
        content.classList.toggle("sa", !!it.selAll);
        const wantCaret = !!it.editing && !it.selAll && it.mode !== "master";
        if (wantCaret) {
          if (!it.caret) {
            it.caret = document.createElement("span");
            it.caret.className = "caret";
          }
          const last = it.lastRevealNode;
          if (last && last.parentNode) last.parentNode.insertBefore(it.caret, last.nextSibling);
          else content.insertBefore(it.caret, content.firstChild);
        } else if (it.caret && it.caret.parentNode) {
          it.caret.remove();
        }
        if (it.scale !== 1 && it.tb) {
          const ox = it.tb.x - it.x + (it.align === "center" ? it.tb.w / 2 : it.align === "right" || it.align === "end" ? it.tb.w : 0);
          n.style.transformOrigin = `${ox}px ${it.tb.y - it.y}px`;
        }
      }
    }
    renderCursors(E) {
      const sx = window.scrollX;
      const sy = window.scrollY;
      const seen = /* @__PURE__ */ new Set();
      for (const c of E.cursors) {
        let entry = this.cursorEls.get(c.id);
        if (!entry) {
          const el = document.createElement("div");
          el.className = "cursor";
          const svg = document.createElementNS(SVGNS, "svg");
          svg.setAttribute("width", "28");
          svg.setAttribute("height", "28");
          svg.setAttribute("viewBox", "0 0 28 28");
          const tag = document.createElement("span");
          tag.className = "tag";
          tag.textContent = c.name;
          tag.style.background = c.color;
          tag.style.color = c.ink;
          el.append(svg, tag);
          this.cursorsEl.appendChild(el);
          entry = { el, svg, shape: "", hx: 5, hy: 3.5 };
          this.cursorEls.set(c.id, entry);
        }
        seen.add(c.id);
        const X = c.sticky ? c.x : c.x - sx;
        const Y = c.sticky ? c.y : c.y - sy;
        entry.el.style.transform = `translate3d(${f1(X)}px,${f1(Y)}px,0)`;
        if (entry.shape !== c.shape) {
          entry.svg.innerHTML = cursorSVG(c.shape, c.color);
          entry.shape = c.shape;
          const [hx, hy] = HOT[c.shape];
          entry.hx = hx;
          entry.hy = hy;
          entry.svg.style.transformOrigin = `${hx}px ${hy}px`;
        }
        const s = 1 - c.press * 0.12;
        entry.svg.style.transform = `translate(${-entry.hx}px,${-entry.hy}px) rotate(${f1(c.angle)}deg) scale(${s})`;
      }
      for (const [id, entry] of this.cursorEls) {
        if (!seen.has(id)) {
          entry.el.remove();
          this.cursorEls.delete(id);
        }
      }
    }
    renderOverlay(E) {
      const sx = window.scrollX;
      const sy = window.scrollY;
      const W = this.W;
      const H = this.H;
      const X = (x, st) => f1(st ? x : x - sx);
      const Y = (y, st) => f1(st ? y : y - sy);
      let s = "";
      let b = "";
      for (const g of E.guides) {
        if (!g.vis || g.op <= 0) continue;
        const st = g.layer !== "world";
        const sw = 1 + g.flash;
        const flt = g.flash > 0 ? ` style="filter:drop-shadow(0 0 ${f1(2 + g.flash * 3)}px ${RED})"` : "";
        if (g.axis === "x") {
          const x = X(g.cur, st);
          s += `<line x1="${x}" x2="${x}" y1="0" y2="${H}" stroke="${RED}" stroke-width="${sw}" opacity="${f1(g.op)}"${flt}/>`;
        } else {
          const y = Y(g.cur, st);
          s += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="${RED}" stroke-width="${sw}" opacity="${f1(g.op)}"${flt}/>`;
        }
      }
      for (const it of E.editLines) {
        if (!it.pts) continue;
        const st = it.layer !== "world";
        const pts = it.pts.slice(0, it.placed || 0).map((p) => [X(p.x + it.dx, st), Y(p.y + it.dy, st)]);
        const o = it.owner;
        const all = o ? [...pts, [X(o.x, o.sticky), Y(o.y, o.sticky)]] : pts;
        s += `<polyline points="${all.map((p) => p.join(",")).join(" ")}${it.shut && pts[0] ? " " + pts[0].join(",") : ""}" fill="none" stroke="${BLUE}" stroke-width="1.5"/>`;
        for (const p of pts) s += `<circle cx="${p[0]}" cy="${p[1]}" r="3.6" fill="#fff" stroke="${BLUE}" stroke-width="1.5"/>`;
      }
      const rt = E.rulers.t;
      for (const c of E.cursors) {
        if (!c.ov) continue;
        const st = c.sticky;
        for (const v of c.ov()) {
          if (v.t === "box") {
            const x = X(v.b.x, st);
            const y = Y(v.b.y, st);
            const w = f1(v.b.w);
            const h = f1(v.b.h);
            const col = v.color === "red" ? RED : BLUE;
            s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${col}" stroke-width="1"/>`;
            if (v.underline && v.underline.w > 0) {
              const u = v.underline;
              s += `<line x1="${X(u.x, st)}" x2="${X(u.x + u.w, st)}" y1="${Y(u.y, st)}" y2="${Y(u.y, st)}" stroke="${BLUE}" stroke-width="1.5"/>`;
            }
            if (v.rulerLines && rt > 0.05 && W >= 480) {
              s += `<g stroke="${BLUE}" stroke-width="1" stroke-dasharray="2 2" opacity="${f1(rt)}"><line x1="${RULER}" x2="${x}" y1="${f1(y + h / 2)}" y2="${f1(y + h / 2)}"/><line x1="${f1(x + w / 2)}" x2="${f1(x + w / 2)}" y1="${RULER}" y2="${y}"/></g>`;
            }
            if (v.handles) {
              for (const [hx, hy] of [
                [x, y],
                [x + w, y],
                [x, y + h],
                [x + w, y + h]
              ]) {
                s += `<rect x="${f1(hx - 3.5)}" y="${f1(hy - 3.5)}" width="7" height="7" fill="#fff" stroke="${col}" stroke-width="1"/>`;
              }
            }
            if (v.badge && w > 0) {
              const top = clamp(y + h + 8, 24, H - 22);
              b += `<div class="badge" style="left:${f1(clamp(x + w / 2, 34, W - 34))}px;top:${f1(top)}px;background:${col}">${v.badge}</div>`;
            }
          } else if (v.t === "measure") {
            const ax = X(v.a.x, st);
            const ay = Y(v.a.y, st);
            const zx = X(v.b.x, st);
            const zy = Y(v.b.y, st);
            s += `<line x1="${ax}" y1="${ay}" x2="${zx}" y2="${zy}" stroke="${RED}" stroke-width="1"/>`;
            const horiz = ay === zy;
            b += `<div class="badge" style="left:${f1(horiz ? (ax + zx) / 2 : ax + 18)}px;top:${f1(horiz ? ay + 8 : (ay + zy) / 2 - 9)}px;background:${RED}">${v.label}</div>`;
          }
        }
      }
      if (s !== this.lastOv) {
        this.ov.innerHTML = s;
        this.lastOv = s;
      }
      if (b !== this.lastBadges) {
        this.badges.innerHTML = b;
        this.lastBadges = b;
      }
    }
    renderRulers(E) {
      const t = E.rulers.t;
      if (t <= 1e-3 || this.W < 480) {
        if (this.rulersOn) {
          this.rulers.innerHTML = "";
          this.rulersOn = false;
        }
        return;
      }
      this.rulersOn = true;
      const sx = window.scrollX;
      const sy = window.scrollY;
      const W = this.W;
      const H = this.H;
      const step = 100;
      const tickCol = this.lightRulers ? "#cbd5e1" : "#5E5E5E";
      let u = "";
      let a = "";
      const x0 = Math.floor(sx / step) * step;
      for (let c = x0; c - sx < W; c += step / 2) {
        const x = f1(c - sx);
        const major = c % step === 0;
        u += `<line x1="${x}" x2="${x}" y1="${major ? 13 : 16}" y2="${RULER}" stroke="${tickCol}"/>`;
        if (major) u += `<text x="${f1(x + 3)}" y="11" class="rtext">${c}</text>`;
      }
      const y0 = Math.floor(sy / step) * step;
      for (let c = y0; c - sy < H; c += step / 2) {
        const y = f1(c - sy);
        const major = c % step === 0;
        a += `<line y1="${y}" y2="${y}" x1="${major ? 13 : 16}" x2="${RULER}" stroke="${tickCol}"/>`;
        if (major) a += `<text x="11" y="${f1(y - 3)}" class="rtext" transform="rotate(-90 11 ${f1(y - 3)})">${c}</text>`;
      }
      for (const c of E.cursors) {
        if (!c.ov || c.sticky) continue;
        for (const v of c.ov()) {
          if (v.t !== "box" || !v.handles) continue;
          const l = f1(v.b.x - sx);
          const w = f1(v.b.w);
          const tp = f1(v.b.y - sy);
          const h = f1(v.b.h);
          u = `<rect x="${l}" y="0" width="${w}" height="${RULER}" fill="rgba(13,153,255,0.22)"/>` + u + `<text x="${f1(l + 3)}" y="11" class="rtext rsel">${Math.round(v.b.x)}</text>`;
          a = `<rect y="${tp}" x="0" height="${h}" width="${RULER}" fill="rgba(13,153,255,0.22)"/>` + a;
        }
      }
      for (const g of E.guides) {
        if (!g.dragging) continue;
        const st = g.layer !== "world";
        if (g.axis === "x") {
          const x = f1(st ? g.cur : g.cur - sx);
          u += `<line x1="${x}" x2="${x}" y1="0" y2="${RULER}" stroke="${RED}"/><text x="${f1(x + 4)}" y="11" class="rtext" style="fill:${RED}">${Math.round(g.cur)}</text>`;
        } else {
          const y = f1(st ? g.cur : g.cur - sy);
          a += `<line y1="${y}" y2="${y}" x1="0" x2="${RULER}" stroke="${RED}"/>`;
        }
      }
      this.rulers.innerHTML = `<div class="ruler ruler-top" style="transform:translateY(${f1((t - 1) * 100)}%)"><svg width="${W}" height="${RULER}">${u}</svg></div><div class="ruler ruler-left" style="transform:translateX(${f1((t - 1) * 100)}%)"><svg width="${RULER}" height="${H}">${a}</svg></div><div class="ruler-corner" style="opacity:${f1(t)}"></div>`;
    }
    render(E) {
      this.syncWorld();
      if (E.items) for (const it of E.items) this.renderItem(it);
      this.renderOverlay(E);
      this.renderCursors(E);
      this.renderRulers(E);
    }
  };
  var SwarmEngine = class {
    constructor(view) {
      __publicField(this, "view");
      __publicField(this, "items", null);
      __publicField(this, "tasks", []);
      __publicField(this, "groups", []);
      __publicField(this, "guides", []);
      __publicField(this, "guideDeps", /* @__PURE__ */ new Map());
      __publicField(this, "editLines", /* @__PURE__ */ new Set());
      __publicField(this, "cursors", []);
      __publicField(this, "docH", window.innerHeight);
      __publicField(this, "mode", "idle");
      __publicField(this, "buildingStarted", false);
      __publicField(this, "autoTour", false);
      __publicField(this, "tourV", 0);
      __publicField(this, "tourAcc", 0);
      __publicField(this, "frontier", 140);
      __publicField(this, "tempo", 2.4);
      __publicField(this, "speed", 1.65);
      __publicField(this, "time", 0);
      __publicField(this, "rulers", { want: 0, t: 0, lastNeed: -10 });
      __publicField(this, "nextId", 0);
      __publicField(this, "spawnCooldown", 0);
      __publicField(this, "releasing", false);
      __publicField(this, "completedFired", false);
      __publicField(this, "mouse", null);
      __publicField(this, "lastT", null);
      __publicField(this, "tv", { x: 0, y: 0 });
      __publicField(this, "onComplete", null);
      __publicField(this, "onWelcomeReady", null);
      this.view = view;
    }
    get minAgents() {
      return window.innerWidth < 640 ? 5 : 7;
    }
    get maxAgents() {
      return window.innerWidth < 640 ? 9 : 16;
    }
    fromViewport(x, y) {
      return { x: x + window.scrollX, y: y + window.scrollY };
    }
    taskY(t) {
      return t.layer === "world" ? t.y : window.scrollY + t.y;
    }
    makeCursor(x, y, home = false) {
      const id = this.nextId++;
      const agent = MODEL_AGENTS[id % MODEL_AGENTS.length];
      const fast = Math.random() < 0.35;
      return {
        id,
        x,
        y,
        home,
        sticky: false,
        name: agent.name,
        color: agent.color,
        ink: agent.ink,
        shape: "arrow",
        press: 0,
        task: null,
        gen: null,
        ov: null,
        idleFor: 0,
        leaving: false,
        worked: false,
        vx: 0,
        vy: 0,
        angle: 0,
        speed: fast ? rand(1050, 1550) : rand(420, 820),
        force: fast ? rand(3600, 6200) : rand(950, 2100),
        spin: fast ? rand(2.2, 3.4) : rand(0.9, 1.9),
        curl: rand(-1, 1),
        orbit: rand(85, 190),
        follow: false
      };
    }
    startWelcomeBuild() {
      this.mode = "welcome-build";
      this.buildingStarted = false;
      this.autoTour = false;
      this.releasing = false;
      this.completedFired = false;
      this.items = null;
      this.tasks = [];
      this.groups = [];
      this.guides = [];
      this.editLines.clear();
      this.rulers = { want: 1, t: 0, lastNeed: this.time };
      this.cursors = [];
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const count = vw < 640 ? 6 : 8;
      for (let i = 0; i < count; i++) {
        const side = i % 2 === 0;
        const c = this.makeCursor(side ? -50 - rand(0, 120) : vw + 50 + rand(0, 120), rand(0.12, 0.85) * vh, true);
        c.sticky = true;
        this.cursors.push(c);
      }
      const lead = this.cursors[0];
      const scyther = this.cursors[1];
      const helper = this.cursors[2];
      const framer = this.cursors[3];
      const typer = this.cursors[4];
      lead.gen = this.choreoWelcomeLead(lead, scyther, helper, framer, typer);
      for (let i = 1; i < this.cursors.length; i++) {
        this.cursors[i].follow = true;
      }
    }
    startFullBuild(m, carry) {
      this.mode = "build";
      this.buildingStarted = false;
      this.autoTour = false;
      this.tourV = 0;
      this.tourAcc = 0;
      this.frontier = Math.min(180, window.innerHeight * 0.25);
      this.releasing = false;
      this.completedFired = false;
      this.items = m.items;
      this.tasks = m.tasks;
      this.groups = m.groups;
      this.guides = m.guides;
      this.docH = m.docH;
      this.guideDeps = new Map(m.guides.map((g) => [g, g.deps]));
      this.editLines.clear();
      this.rulers = { want: 1, t: 0, lastNeed: this.time };
      this.cursors = [];
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const initCount = this.minAgents;
      for (let i = 0; i < initCount; i++) {
        const snap = carry && carry[i];
        const side = i % 2 === 0;
        const x = snap ? snap.x : side ? -40 - rand(0, 90) : vw + 40 + rand(0, 90);
        const y = snap ? snap.y : rand(0.12, 0.85) * vh;
        const c = this.makeCursor(x, y, true);
        if (snap) {
          c.vx = snap.vx;
          c.vy = snap.vy;
          c.angle = ((snap.angle + 180) % 360 + 360) % 360 - 180;
          c.sticky = true;
        }
        this.cursors.push(c);
      }
      const lead = this.cursors[0];
      lead.sticky = true;
      lead.gen = this.choreoBrowseAndSelectBackground(
        lead,
        {
          tryPresets: ["sunset", "nebula"],
          finalPreset: "user-live",
          finalBgMode: "scrim"
        },
        () => {
          this.buildingStarted = true;
          this.autoTour = true;
          for (const c of this.cursors) {
            if (c.sticky) {
              c.sticky = false;
              c.x += window.scrollX;
              c.y += window.scrollY;
            }
            c.follow = false;
            c.gen = null;
          }
        }
      );
      for (let i = 1; i < this.cursors.length; i++) {
        this.cursors[i].follow = true;
      }
    }
    snapshotCursors() {
      const sx = window.scrollX;
      const sy = window.scrollY;
      return this.cursors.map((c) => ({
        x: c.sticky ? c.x : c.x - sx,
        y: c.sticky ? c.y : c.y - sy,
        vx: c.vx,
        vy: c.vy,
        angle: c.angle,
        sticky: c.sticky
      }));
    }
    releaseAll() {
      if (this.releasing) return;
      this.releasing = true;
      this.autoTour = false;
      this.rulers.want = 0;
      for (const c of this.cursors) {
        c.task = null;
        c.ov = null;
        c.follow = false;
        c.shape = "arrow";
        c.leaving = true;
        c.gen = this.leave(c);
      }
    }
    bounds(it) {
      if (it.kind === "text" && it.tb) {
        let h = it.tb.h;
        const lh = it.lh || 18;
        if (it.editing && !it.selAll && it.total) {
          const lines = Math.max(1, Math.round(it.tb.h / lh));
          h = Math.min(it.tb.h, Math.max(lh, Math.ceil((it.shown || 0) / it.total * lines) * lh));
        }
        const s = it.scale;
        const ax = it.align === "center" ? it.tb.w * (1 - s) / 2 : it.align === "right" || it.align === "end" ? it.tb.w * (1 - s) : 0;
        return { x: it.tb.x + it.dx + ax, y: it.tb.y + it.dy, w: it.tb.w * s, h: h * s };
      }
      return {
        x: it.x + it.dx,
        y: it.y + it.dy,
        w: it.draw ? it.draw.w : it.w,
        h: it.draw ? it.draw.h : it.h
      };
    }
    unionBounds(list) {
      const bs = list.map((it) => this.bounds(it));
      if (!bs.length) return { x: 0, y: 0, w: 0, h: 0 };
      const x = Math.min(...bs.map((b) => b.x));
      const y = Math.min(...bs.map((b) => b.y));
      return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y };
    }
    underline(it, b) {
      const lh = it.lh || 18;
      const fs = it.fs || 16;
      const tbW = it.tb ? it.tb.w : b.w;
      return { x: b.x, y: b.y + (lh * 0.5 + fs * 0.42) * it.scale, w: Math.min(b.w, tbW * it.scale), h: 0 };
    }
    selection(it, extra) {
      const b = this.bounds(it);
      return {
        t: "box",
        b,
        handles: true,
        badge: `${Math.round(b.w)} \xD7 ${Math.round(b.h)}`,
        rulerLines: true,
        underline: it.kind === "text" ? this.underline(it, b) : void 0,
        ...extra
      };
    }
    available() {
      const out = [];
      for (const t of this.tasks) {
        if (t.state !== "wait") continue;
        if (t.layer === "world" && t.gate > this.frontier) continue;
        if (t.layer === "over" && t.y > Math.max(this.frontier, 180)) continue;
        let ok = true;
        for (const d of t.deps) {
          if (d.state !== "done") {
            ok = false;
            break;
          }
        }
        if (ok) out.push(t);
      }
      return out;
    }
    backlog() {
      let n = 0;
      for (const t of this.tasks) {
        if (t.state !== "done" && (t.layer !== "world" || t.gate <= this.frontier)) n += 1;
      }
      return n;
    }
    pick(c, list) {
      let best = null;
      let bestS = Infinity;
      const top = window.scrollY - 30;
      const bot = window.scrollY + window.innerHeight;
      const cy = c.sticky ? c.y + window.scrollY : c.y;
      for (const t of list) {
        const y = this.taskY(t);
        const u = y >= top && y <= bot ? 0 : y < top ? 1 : 2;
        const s = u * 1e6 + (u === 1 ? top - y : y) * 0.78 + Math.abs(y - cy) * 0.22 - (t.spec.type === "guide" ? 5e4 : 0);
        if (s < bestS) {
          bestS = s;
          best = t;
        }
      }
      return best;
    }
    activeWorldBottom() {
      let maxB = 0;
      for (const t of this.tasks) {
        if (t.layer !== "world") continue;
        if (t.state === "done") continue;
        if (t.state === "wait") {
          if (t.gate > this.frontier) continue;
          let depsReady = true;
          for (const d of t.deps) {
            if (d.state !== "done") {
              depsReady = false;
              break;
            }
          }
          if (!depsReady) continue;
        }
        let bottom = t.y + 40;
        const sp = t.spec;
        if ("it" in sp) {
          bottom = sp.it.y + sp.it.h;
        } else if (sp.type === "dup") {
          const dst = sp.g.dst[sp.k];
          if (dst) bottom = dst.box.y + dst.box.h;
        }
        if (bottom > maxB) maxB = bottom;
      }
      return maxB;
    }
    tourStep(dt) {
      const maxY = Math.max(0, this.docH - window.innerHeight);
      if (maxY <= 4 || window.scrollY >= maxY - 2) {
        this.tourV = 0;
        return;
      }
      const activeBottom = this.activeWorldBottom();
      const desiredScroll = Math.min(maxY, Math.max(0, activeBottom - (window.innerHeight - 44)));
      let target = 0;
      if (window.scrollY < desiredScroll - 2) {
        target = 540;
      } else {
        const bl = this.backlog();
        const anyBlockedBehindScroll = bl === 0 && this.tasks.some((t) => t.state === "wait");
        target = anyBlockedBehindScroll || bl <= 8 ? 500 : bl <= 14 ? 220 : 0;
      }
      this.tourV += (target - this.tourV) * Math.min(1, dt * 3.8);
      this.tourAcc += this.tourV * dt;
      if (this.tourAcc >= 1) {
        const stepPx = Math.min(Math.floor(this.tourAcc), Math.max(0, Math.ceil(maxY - window.scrollY)));
        this.tourAcc -= Math.floor(this.tourAcc);
        if (stepPx > 0) window.scrollBy({ top: stepPx, behavior: "instant" });
      }
    }
    step(rawDt) {
      const dt = Math.min(rawDt, 0.05);
      this.time += dt;
      if (this.rulers.want > 0) this.rulers.lastNeed = this.time;
      const rt = this.time - this.rulers.lastNeed < 0.7 ? 1 : 0;
      this.rulers.t += (rt - this.rulers.t) * Math.min(1, dt * 10);
      if (Math.abs(rt - this.rulers.t) < 2e-3) this.rulers.t = rt;
      for (const g of this.guides) {
        if (!g.vis) continue;
        if (g.flash > 0) g.flash = Math.max(0, g.flash - dt * 1.5);
        const deps = this.guideDeps.get(g) || [];
        if (g.shownAt === null) g.shownAt = this.time;
        if (!g.dragging && g.op > 0 && this.time - g.shownAt > 4.5 && !deps.some((t) => t.state === "active")) {
          g.op = Math.max(0, g.op - dt * 1.4);
        } else if (!g.dragging && deps.length && deps.every((t) => t.state === "done")) {
          const last = Math.max(0, ...deps.map((t) => t.doneAt));
          if (this.time - last > 0.7 && g.op > 0) g.op = Math.max(0, g.op - dt * 1.4);
        }
      }
      if (this.mode === "welcome-orbit") {
        const center = this.fromViewport(window.innerWidth * 0.5, window.innerHeight * 0.48);
        this.follow(dt, this.cursors, center, 1.05);
        return;
      }
      if (this.mode === "welcome-build") {
        this.tempo = 2.6;
        const followers = this.cursors.filter((c) => c.follow);
        if (followers.length) {
          this.follow(dt, followers, { x: window.innerWidth * 0.5, y: window.innerHeight * 0.45 }, 1.05);
        }
        for (const c of this.cursors) {
          c.press = Math.max(0, c.press - dt * 6);
          if (c.angle !== 0 && !c.follow) {
            c.angle = Math.abs(c.angle) < 0.5 ? 0 : c.angle * (1 - Math.min(1, dt * 10));
          }
          if (!c.follow && c.gen) {
            if (c.gen.next(dt).done) c.gen = null;
          }
        }
        return;
      }
      if (this.releasing) {
        for (const c of [...this.cursors]) {
          if (!c.gen) c.gen = this.leave(c);
          const res = c.gen.next(dt);
          if (res.done) {
            const idx = this.cursors.indexOf(c);
            if (idx >= 0) this.cursors.splice(idx, 1);
          }
        }
        return;
      }
      if (!this.buildingStarted) {
        this.tempo = 2.4;
        const followers = this.cursors.filter((c) => c.follow);
        if (followers.length) {
          this.follow(dt, followers, { x: window.innerWidth * 0.5, y: window.innerHeight * 0.42 }, 0.9);
        }
        for (const c of this.cursors) {
          c.press = Math.max(0, c.press - dt * 6);
          if (c.angle !== 0 && !c.follow) {
            c.angle = Math.abs(c.angle) < 0.5 ? 0 : c.angle * (1 - Math.min(1, dt * 10));
          }
          if (!c.follow && c.gen) {
            if (c.gen.next(dt).done) c.gen = null;
          }
        }
        return;
      }
      const maxY = Math.max(0, this.docH - window.innerHeight);
      const atBottom = window.scrollY >= maxY - 4;
      const targetFrontier = atBottom ? this.docH + 120 : Math.min(this.docH, window.scrollY + window.innerHeight - 96);
      this.frontier = Math.min(targetFrontier, Math.max(this.frontier + 580 * dt, window.scrollY + 240));
      if (this.autoTour) this.tourStep(dt);
      const avail = this.available();
      this.tempo = clamp(2.2 + avail.length / Math.max(1, this.cursors.length) * 0.5, 2.2, 4.4) * this.speed;
      this.spawnCooldown -= dt;
      const want = clamp(this.minAgents + Math.floor(avail.length / 2), this.minAgents, this.maxAgents);
      const active = this.cursors.filter((c) => !c.leaving).length;
      const busy = this.cursors.filter((c) => c.task).length;
      if (active < want && avail.length > active - busy && this.spawnCooldown <= 0) {
        const left = Math.random() < 0.5;
        const p = this.fromViewport(left ? -40 : window.innerWidth + 40, rand(0.16, 0.84) * window.innerHeight);
        this.cursors.push(this.makeCursor(p.x, p.y));
        this.spawnCooldown = 0.035;
      }
      for (const c of this.cursors) {
        if (c.task || c.leaving || c.follow) continue;
        const t = this.pick(c, avail);
        if (!t) continue;
        avail.splice(avail.indexOf(t), 1);
        t.state = "active";
        c.task = t;
        c.worked = true;
        c.idleFor = 0;
        if (t.layer !== "world" && !c.sticky) {
          c.sticky = true;
          c.x -= window.scrollX;
          c.y -= window.scrollY;
        } else if (t.layer === "world" && c.sticky) {
          c.sticky = false;
          c.x += window.scrollX;
          c.y += window.scrollY;
        }
        c.gen = this.run(c, t);
      }
      for (const c of [...this.cursors]) {
        c.press = Math.max(0, c.press - dt * 6);
        if (c.angle !== 0) c.angle = Math.abs(c.angle) < 0.5 ? 0 : c.angle * (1 - Math.min(1, dt * 10));
        if (!c.task) {
          c.idleFor += dt;
          if (!c.leaving && c.idleFor > 1.4 && this.cursors.filter((m) => !m.leaving).length > this.minAgents && !c.home) {
            c.leaving = true;
            c.gen = this.leave(c);
          }
          if (!c.gen) c.gen = this.idle(c);
        }
        if (!c.gen) continue;
        const res = c.gen.next(dt);
        if (res.done) {
          if (c.task) {
            c.task.state = "done";
            c.task.doneAt = this.time;
            c.task = null;
            c.ov = null;
            if (c.sticky) {
              c.sticky = false;
              c.x += window.scrollX;
              c.y += window.scrollY;
            }
            c.shape = "arrow";
          }
          c.gen = null;
          if (c.leaving) {
            const idx = this.cursors.indexOf(c);
            if (idx >= 0) this.cursors.splice(idx, 1);
          }
        }
      }
      const scrollSettled = !this.autoTour || maxY <= 4 || window.scrollY >= maxY - 12;
      if (!this.completedFired && scrollSettled && this.tasks.every((t) => t.state === "done") && !this.cursors.some((c) => c.task)) {
        this.completedFired = true;
        this.onComplete?.();
      }
    }
    follow(dt, list, target, scale = 1) {
      const m = this.mouse ? this.fromViewport(this.mouse.x, this.mouse.y) : null;
      const o = target;
      const time = this.time;
      if (m && this.lastT && dt > 0) {
        const k = Math.min(1, dt * 18);
        this.tv.x += ((m.x - this.lastT.x) / dt - this.tv.x) * k;
        this.tv.y += ((m.y - this.lastT.y) / dt - this.tv.y) * k;
      }
      this.lastT = m;
      const R = 148 * scale * (1 + 0.16 * Math.sin(time * 0.55));
      const swirl = Math.tanh(Math.cos(time * 0.11) * 3);
      const want = [];
      for (const c of list) {
        const cx = c.sticky ? c.x + window.scrollX : c.x;
        const cy = c.sticky ? c.y + window.scrollY : c.y;
        const vx = cx - o.x;
        const vy = cy - o.y;
        const d = Math.hypot(vx, vy) || 0.01;
        const nx = vx / d;
        const ny = vy / d;
        const ang = Math.atan2(vy, vx);
        const off = (c.orbit - 125) * 0.55 * scale;
        const rr = R * (1 + 0.28 * Math.sin(3 * ang + time * 0.7)) + off;
        const tang = 285 * (0.7 + c.spin * 0.2) * swirl;
        const rad = clamp((rr - d) * 4, -2600, 1400);
        const far = Math.min(1, Math.max(0, (d - rr) / 600));
        want.push([-ny * tang + nx * rad - ny * c.curl * 380 * far, nx * tang + ny * rad + nx * c.curl * 380 * far]);
      }
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        let ax = 0;
        let ay = 0;
        let wsum = 0;
        for (let j = 0; j < list.length; j++) {
          if (j === i) continue;
          const q = list[j];
          const d = Math.hypot(q.x - c.x, q.y - c.y);
          if (d > 95) continue;
          const w = 1 - d / 95;
          ax += q.vx * w;
          ay += q.vy * w;
          wsum += w;
        }
        let [fx, fy] = want[i];
        if (wsum > 0) {
          fx = fx * 0.7 + ax / wsum * 0.3;
          fy = fy * 0.7 + ay / wsum * 0.3;
        }
        const cx = c.sticky ? c.x + window.scrollX : c.x;
        const cy = c.sticky ? c.y + window.scrollY : c.y;
        const dist = Math.max(0, Math.hypot(cx - o.x, cy - o.y) - 180 * scale);
        const maxV = c.speed * (1.2 + Math.min(2.8, dist / 90));
        const L = Math.hypot(fx, fy);
        if (L > maxV) {
          fx *= maxV / L;
          fy *= maxV / L;
        }
        let gx = (fx - c.vx) * 6;
        let gy = (fy - c.vy) * 6;
        const maxF = c.force * (1.3 + Math.min(4.5, dist / 50));
        const G = Math.hypot(gx, gy);
        if (G > maxF) {
          gx *= maxF / G;
          gy *= maxF / G;
        }
        c.vx += gx * dt;
        c.vy += gy * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
      }
      const R0 = 56;
      if (m) {
        for (const c of list) {
          const refX = c.sticky ? this.mouse?.x || 0 : m.x;
          const refY = c.sticky ? this.mouse?.y || 0 : m.y;
          const vx = c.x - refX;
          const vy = c.y - refY;
          const d = Math.hypot(vx, vy) || 0.01;
          if (d >= R0) continue;
          const nx = vx / d;
          const ny = vy / d;
          c.x = refX + nx * R0;
          c.y = refY + ny * R0;
          const rel = (c.vx - this.tv.x) * nx + (c.vy - this.tv.y) * ny;
          if (rel < 0) {
            c.vx -= nx * rel * 1.5;
            c.vy -= ny * rel * 1.5;
          }
          c.vx += nx * 240;
          c.vy += ny * 240;
        }
      }
      for (const c of list) {
        if (Math.hypot(c.vx, c.vy) < 30) continue;
        const d = ((Math.atan2(c.vy, c.vx) * 180 / Math.PI + 128 - c.angle + 540) % 360 + 360) % 360 - 180;
        c.angle += d * Math.min(1, dt * 8);
        c.press = Math.max(0, c.press - dt * 6);
      }
    }
    // ------------------------------------------------------- Act 1 & BG picker choreography
    *waitReal(secs) {
      let n = 0;
      while (n < secs) {
        n += (yield void 0) || 0;
      }
    }
    *moveReal(c, target, durSec, onStep) {
      const get = typeof target === "function" ? target : () => target;
      const x0 = c.x;
      const y0 = c.y;
      let t = 0;
      while (t < durSec) {
        t += (yield void 0) || 0;
        const k = Math.min(1, t / Math.max(0.05, durSec));
        const e = easeInOut(k);
        const p2 = get();
        c.x = x0 + (p2.x - x0) * e;
        c.y = y0 + (p2.y - y0) * e;
        onStep?.(e);
      }
      const p = get();
      c.x = p.x;
      c.y = p.y;
      onStep?.(1);
    }
    *dragCarouselTo(lead, opt) {
      const startScroll = this.view.getCarouselScroll();
      const targetScroll = this.view.getCarouselScrollTargetFor(opt);
      const delta = targetScroll - startScroll;
      if (Math.abs(delta) < 18) return;
      const grabFrac = delta > 0 ? 0.72 : 0.28;
      const anchor = this.view.getCarouselDragAnchor(grabFrac);
      lead.shape = "arrow";
      yield* this.moveReal(lead, anchor, 0.28);
      lead.shape = "ew";
      lead.press = 1;
      yield* this.waitReal(0.1);
      const dragDistX = clamp(delta * 0.45, -180, 180);
      const dur = clamp(0.45 + Math.abs(delta) / 420, 0.54, 0.92);
      const startX = lead.x;
      const startY = lead.y;
      yield* this.moveReal(
        lead,
        { x: startX - dragDistX, y: startY + rand(-4, 4) },
        dur,
        (e) => {
          lead.press = 0.85;
          this.view.setCarouselScroll(startScroll + delta * e);
        }
      );
      lead.press = 0;
      lead.shape = "arrow";
      yield* this.waitReal(0.1);
    }
    *choreoBrowseAndSelectBackground(lead, plan, onPicked) {
      lead.shape = "arrow";
      this.view.setPopupStatus("Previewing \xB7 Blank White");
      yield* this.moveReal(lead, () => ({ x: this.view.W * 0.5, y: Math.max(84, this.view.H * 0.34) }), 0.32);
      lead.press = 1;
      this.view.setPopupOpen(true);
      this.view.setPopupSelected("white");
      yield* this.waitReal(0.32);
      const findDef = (id) => BG_PRESETS.find((p) => p.id === id) || BG_PRESETS[0];
      for (const preset of plan.tryPresets) {
        yield* this.dragCarouselTo(lead, preset);
        yield* this.moveReal(lead, () => this.view.getPopupOptionCenter(preset), 0.3);
        this.view.setPopupHover(preset);
        yield* this.waitReal(0.15);
        lead.press = 1;
        const def = findDef(preset);
        this.view.setPopupSelected(preset);
        this.view.setPopupStatus(`Previewing \xB7 ${def.name}`);
        this.view.setCanvasBg(presetToBgMode(preset));
        this.view.setLightTheme(preset === "white");
        yield* this.waitReal(0.46);
      }
      yield* this.dragCarouselTo(lead, plan.finalPreset);
      yield* this.moveReal(lead, () => this.view.getPopupOptionCenter(plan.finalPreset), 0.32);
      this.view.setPopupHover(plan.finalPreset);
      yield* this.waitReal(0.16);
      lead.press = 1;
      const finalDef = findDef(plan.finalPreset);
      this.view.setPopupSelected(plan.finalPreset);
      this.view.setPopupStatus(`Applied \xB7 ${finalDef.name}`);
      this.view.setCanvasBg(plan.finalBgMode);
      this.view.setLightTheme(false);
      yield* this.waitReal(0.34);
      this.view.setPopupOpen(false);
      yield* this.waitReal(0.2);
      onPicked();
    }
    *choreoWelcomeLead(lead, scyther, helper, framer, typer) {
      yield* this.choreoBrowseAndSelectBackground(
        lead,
        {
          tryPresets: ["aurora"],
          finalPreset: "obsidian",
          finalBgMode: "dark"
        },
        () => {
          document.body.classList.remove("swarm-welcome-hidden");
          this.view.setCanvasBg("none");
        }
      );
      const vw = this.view.W;
      const vh = this.view.H;
      const focalY = vh * 0.43;
      helper.follow = false;
      helper.sticky = true;
      const gx = {
        axis: "x",
        layer: "over",
        pos: vw * 0.5,
        cur: 20,
        op: 1,
        flash: 0,
        dragging: true,
        vis: false,
        shownAt: this.time,
        task: { id: -1, y: 0, gate: 0, layer: "over", spec: { type: "guide", g: null }, deps: [], state: "active", doneAt: 0 },
        deps: []
      };
      gx.task.spec = { type: "guide", g: gx };
      this.guides.push(gx);
      helper.gen = this.dragGuide(helper, gx);
      const gy = {
        axis: "y",
        layer: "over",
        pos: focalY,
        cur: 20,
        op: 1,
        flash: 0,
        dragging: true,
        vis: false,
        shownAt: this.time,
        task: { id: -2, y: 0, gate: 0, layer: "over", spec: { type: "guide", g: null }, deps: [], state: "active", doneAt: 0 },
        deps: []
      };
      gy.task.spec = { type: "guide", g: gy };
      this.guides.push(gy);
      let framerDone = false;
      let scytherDone = false;
      let brandDone = false;
      let typerDone = false;
      const readElBox = (id, fb) => {
        const el = document.getElementById(id);
        if (!el) return fb;
        const r = el.getBoundingClientRect();
        return r.width > 8 && r.height > 8 ? { x: r.left, y: r.top, w: r.width, h: r.height } : fb;
      };
      framer.follow = false;
      framer.sticky = true;
      framer.gen = (function* (eng) {
        try {
          yield* eng.dragGuide(framer, gy);
          gy.dragging = false;
          gy.flash = 1;
          document.body.classList.add("swarm-wg-frame");
          const pillFb = { x: vw * 0.5 - 125, y: 28, w: 250, h: 28 };
          const tb = readElBox("welcomeTopPill", pillFb);
          const pg = { x: tb.x, y: tb.y, w: 0, h: tb.h };
          framer.shape = "cross";
          yield* eng.moveTo(framer, { x: tb.x, y: tb.y }, { speed: 1.35 });
          framer.press = 1;
          framer.ov = () => [{ t: "box", b: pg, handles: true, badge: `${Math.round(pg.w)} \xD7 ${Math.round(tb.h)}` }];
          yield* eng.moveTo(
            framer,
            { x: tb.x + tb.w, y: tb.y + tb.h },
            {
              speed: 1.25,
              drag: true,
              bend: 0,
              onStep: () => {
                pg.w = Math.max(0, framer.x - tb.x);
              }
            }
          );
          document.body.classList.add("swarm-wg-top");
          framer.shape = "arrow";
          yield* eng.wait(0.16);
          framer.ov = null;
          gy.op = 0;
          framer.follow = true;
        } finally {
          framerDone = true;
        }
      })(this);
      scyther.follow = false;
      scyther.sticky = true;
      const minDim = Math.min(vw, vh);
      const fw = clamp(minDim * 0.54, 220, 400);
      const fh = clamp(minDim * 0.56, 220, 410);
      const fx0 = (vw - fw) * 0.5;
      const fy0 = clamp(focalY - fh * 0.5, 64, Math.max(64, vh - fh - 160));
      const ghost = { x: fx0, y: fy0, w: 0, h: 0 };
      scyther.gen = (function* (eng) {
        try {
          scyther.shape = "cross";
          yield* eng.moveTo(scyther, { x: fx0, y: fy0 }, { speed: 1.25 });
          scyther.press = 1;
          scyther.ov = () => [
            {
              t: "box",
              b: ghost,
              handles: true,
              badge: `${Math.round(ghost.w)} \xD7 ${Math.round(ghost.h)}`,
              rulerLines: true
            }
          ];
          yield* eng.moveTo(
            scyther,
            { x: fx0 + fw, y: fy0 + fh },
            {
              speed: 0.98,
              drag: true,
              bend: 0,
              onStep: () => {
                ghost.w = Math.max(0, scyther.x - fx0);
                ghost.h = Math.max(0, scyther.y - fy0);
              }
            }
          );
          scyther.shape = "arrow";
          gx.dragging = false;
          gx.flash = 1;
          document.body.classList.add("swarm-wg-scythe");
          yield* eng.wait(0.38);
          scyther.ov = null;
          gx.op = 0;
          scyther.follow = true;
          helper.follow = true;
        } finally {
          scytherDone = true;
        }
      })(this);
      yield* this.wait(0.32);
      try {
        const brandFb = { x: vw * 0.5 - 150, y: vh - 168, w: 300, h: 68 };
        const bb = readElBox("welcomeBrand", brandFb);
        const bgGhost = { x: bb.x, y: bb.y, w: 0, h: 0 };
        lead.shape = "cross";
        yield* this.moveTo(lead, { x: bb.x, y: bb.y }, { speed: 1.28 });
        lead.press = 1;
        lead.ov = () => [
          {
            t: "box",
            b: bgGhost,
            handles: true,
            badge: `${Math.round(bgGhost.w)} \xD7 ${Math.round(bgGhost.h)}`,
            rulerLines: true
          }
        ];
        yield* this.moveTo(
          lead,
          { x: bb.x + bb.w, y: bb.y + bb.h },
          {
            speed: 1.12,
            drag: true,
            bend: 0,
            onStep: () => {
              bgGhost.w = Math.max(0, lead.x - bb.x);
              bgGhost.h = Math.max(0, lead.y - bb.y);
            }
          }
        );
        document.body.classList.add("swarm-wg-brand");
        lead.shape = "arrow";
        yield* this.wait(0.2);
        lead.ov = null;
        lead.follow = true;
      } finally {
        brandDone = true;
      }
      typer.follow = false;
      typer.sticky = true;
      const cueEl = document.getElementById("welcomeEnterCue");
      const lblEl = document.getElementById("welcomeEnterLabel");
      const capText = cueEl?.getAttribute("data-default-label") || "Click anywhere to enter";
      const ctaFb = { x: vw * 0.5 - 140, y: vh - 84, w: 280, h: 44 };
      const cb = readElBox("welcomeEnterCue", ctaFb);
      const capBox = { x: cb.x, y: cb.y, w: 0, h: cb.h };
      typer.gen = (function* (eng) {
        try {
          yield* eng.wait(0.15);
          typer.shape = "cross";
          yield* eng.moveTo(typer, { x: cb.x, y: cb.y }, { speed: 1.32 });
          typer.press = 1;
          typer.ov = () => [{ t: "box", b: capBox, handles: true, badge: `${Math.round(capBox.w)} \xD7 ${Math.round(cb.h)}` }];
          yield* eng.moveTo(
            typer,
            { x: cb.x + cb.w, y: cb.y + cb.h },
            {
              speed: 1.22,
              drag: true,
              bend: 0,
              onStep: () => {
                capBox.w = Math.max(0, typer.x - cb.x);
              }
            }
          );
          if (lblEl) lblEl.textContent = "";
          document.body.classList.add("swarm-wg-cta");
          typer.shape = "ibeam";
          typer.ov = () => [{ t: "box", b: capBox }];
          let shown = 0;
          while (shown < capText.length) {
            const dt = (yield void 0) || 0;
            shown = Math.min(capText.length, shown + Math.max(1, Math.round(dt * 44)));
            if (lblEl) lblEl.textContent = capText.slice(0, shown);
          }
          restoreWelcomeCueLabel();
          typer.shape = "arrow";
          yield* eng.wait(0.24);
          typer.ov = null;
          typer.follow = true;
        } finally {
          restoreWelcomeCueLabel();
          typerDone = true;
        }
      })(this);
      let waitElapsed = 0;
      while ((!scytherDone || !framerDone || !brandDone || !typerDone) && waitElapsed < 5.2) {
        const dt = (yield void 0) || 0;
        waitElapsed += dt;
      }
      lead.follow = true;
      this.rulers.want = 0;
      this.mode = "welcome-orbit";
      this.view.setActiveBuildMode(false);
      document.body.classList.remove(
        "swarm-welcome-hidden",
        "swarm-welcome-staging",
        "swarm-welcome-revealing",
        "swarm-wg-frame",
        "swarm-wg-top",
        "swarm-wg-scythe",
        "swarm-wg-brand",
        "swarm-wg-cta"
      );
      restoreWelcomeCueLabel();
      this.onWelcomeReady?.();
    }
    // ------------------------------------------------------- generators
    *wait(t) {
      let n = 0;
      while (n < t) {
        const dt = (yield void 0) || 0;
        n += dt * this.tempo;
      }
    }
    *moveTo(c, target, o = {}) {
      const get = typeof target === "function" ? target : () => target;
      const x0 = c.x;
      const y0 = c.y;
      const p0 = get();
      const dist = Math.hypot(p0.x - x0, p0.y - y0);
      if (dist < 0.5) {
        c.x = p0.x;
        c.y = p0.y;
        o.onStep?.();
        return;
      }
      const dur = clamp(0.11 + Math.sqrt(dist) * 0.019, 0.12, 0.72) / (o.speed || 1);
      const bend = (o.bend !== void 0 ? o.bend : (Math.random() < 0.5 ? -1 : 1) * rand(0.04, 0.14)) * Math.min(dist, 560);
      let t = 0;
      while (t < dur) {
        const dt = (yield void 0) || 0;
        t += dt * this.tempo;
        const k = Math.min(1, t / dur);
        const e = o.drag || k < 0.15 ? easeInOut(k) : easeOut(k);
        const p2 = get();
        const dx = p2.x - x0;
        const dy = p2.y - y0;
        const L = Math.hypot(dx, dy) || 1;
        const off = Math.sin(Math.PI * e) * bend;
        c.x = x0 + dx * e + -dy / L * off;
        c.y = y0 + dy * e + dx / L * off;
        o.onStep?.();
      }
      const p = get();
      c.x = p.x;
      c.y = p.y;
      o.onStep?.();
    }
    *click(c) {
      c.press = 1;
      yield* this.wait(0.06);
    }
    *typeText(it) {
      const N = it.total || 0;
      const seq = it.seq || "";
      const k = clamp(70 / Math.max(1, N), 0.06, 1);
      let budget = 0;
      let i = it.shown || 0;
      while (i < N) {
        const dt = (yield void 0) || 0;
        budget += dt * this.tempo;
        while (i < N && budget > 0) {
          const ch = seq[i];
          let d = rand(0.01, 0.03);
          if (ch === " ") d += rand(0, 0.02);
          if (ch === "\n") d += 0.06;
          budget -= d * k;
          i++;
        }
        it.shown = i;
        bump(it);
      }
    }
    *idle(c) {
      for (; ; ) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const sx = window.scrollX;
        const sy = window.scrollY;
        const p = c.sticky ? { x: rand(vw * 0.18, vw * 0.82), y: rand(vh * 0.18, vh * 0.82) } : { x: rand(sx + vw * 0.18, sx + vw * 0.82), y: rand(sy + vh * 0.18, sy + vh * 0.82) };
        yield* this.moveTo(c, p, { speed: 0.45 });
        let w = rand(0.25, 0.75);
        while (w > 0) {
          const dt = (yield void 0) || 0;
          w -= dt;
        }
      }
    }
    *leave(c) {
      const vw = window.innerWidth;
      const sx = window.scrollX;
      const curScreenX = c.sticky ? c.x : c.x - sx;
      const right = curScreenX > vw * 0.5;
      const refScreenY = c.sticky ? c.y : c.y - window.scrollY;
      yield* this.moveTo(
        c,
        () => c.sticky ? { x: right ? window.innerWidth + 180 : -180, y: refScreenY } : this.fromViewport(right ? window.innerWidth + 180 : -180, refScreenY),
        { speed: 1 }
      );
    }
    run(c, t) {
      const s = t.spec;
      switch (s.type) {
        case "rect":
          return this.drawBox(c, s.it);
        case "image":
          return this.drawBox(c, s.it, true);
        case "line":
          return this.drawLine(c, s.it);
        case "text":
          return this.drawText(c, s.it, s.snap || null, !!s.grow);
        case "guide":
          return this.dragGuide(c, s.g);
        case "dup":
          return this.duplicate(c, s.g, s.k);
        case "edit":
          return this.editText(c, s.it);
        case "restyle":
        case "swap":
          return this.restyle(c, s.it);
      }
    }
    *drawBox(c, it, isImg = false) {
      c.shape = "cross";
      yield* this.moveTo(c, { x: it.x, y: it.y });
      c.press = 1;
      it.vis = true;
      if (it.big) it.styled = true;
      it.draw = { w: 0, h: 0 };
      bump(it);
      c.ov = () => [this.selection(it)];
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const right = c.sticky ? vw : window.scrollX + vw;
      const bot = c.sticky ? vh : window.scrollY + vh;
      const end = {
        x: Math.min(it.x + it.w, it.x + it.w > right - 16 ? Math.max(it.x + Math.min(it.w, 40), right - 30) : it.x + it.w),
        y: Math.min(it.y + it.h, it.y + it.h > bot - 16 ? Math.max(it.y + Math.min(it.h, 40), bot - 40) : it.y + it.h)
      };
      yield* this.moveTo(c, end, {
        speed: 0.92,
        drag: true,
        bend: 0,
        onStep: () => {
          it.draw = { w: Math.max(0, c.x - it.x), h: Math.max(0, c.y - it.y) };
          bump(it);
        }
      });
      if (end.x < it.x + it.w - 0.5 || end.y < it.y + it.h - 0.5) {
        const w0 = it.draw.w;
        const h0 = it.draw.h;
        let k = 0;
        while (k < 1) {
          k = Math.min(1, k + ((yield void 0) || 0) * this.tempo / 0.35);
          const e = easeOut(k);
          it.draw = { w: w0 + (it.w - w0) * e, h: h0 + (it.h - h0) * e };
          bump(it);
        }
      }
      it.draw = null;
      bump(it);
      c.shape = "arrow";
      yield* this.wait(rand(0.12, 0.2));
      it.styled = true;
      bump(it);
      yield* this.waitReal(isImg ? it.w <= 48 && it.h <= 48 ? 0.14 : 0.22 : 0.12);
      c.ov = null;
      it.done = true;
      bump(it);
    }
    *drawLine(c, it) {
      if (!it.pts || !it.pts.length) return;
      c.shape = "pen-add";
      yield* this.moveTo(c, it.pts[0]);
      yield* this.click(c);
      it.vis = true;
      it.edit = true;
      it.placed = 1;
      it.owner = c;
      bump(it);
      this.editLines.add(it);
      c.shape = "pen";
      for (let i = 1; i < it.pts.length; i++) {
        yield* this.moveTo(c, it.pts[i], { bend: rand(-0.03, 0.03) });
        yield* this.click(c);
        it.placed = i + 1;
        bump(it);
        yield* this.wait(rand(0.03, 0.08));
      }
      it.owner = null;
      bump(it);
      yield* this.moveTo(c, { x: c.x + rand(14, 28), y: c.y + rand(10, 22) }, { speed: 1.4 });
      yield* this.wait(0.18);
      it.edit = false;
      this.editLines.delete(it);
      it.done = true;
      bump(it);
    }
    *drawText(c, it, guide, grow) {
      if (!it.tb) return;
      if (guide) {
        if (guide.axis === "x") {
          it.dx = rand(22, 52);
          it.dy = rand(-6, 6);
        } else {
          it.dx = rand(-6, 6);
          it.dy = rand(14, 28) * (Math.random() < 0.5 ? -1 : 1);
        }
      }
      const fs = it.fs || 16;
      const lh = it.lh || 18;
      if (grow) it.scale = Math.min(1, 18 / fs);
      const b0 = this.bounds(it);
      c.shape = "cross";
      yield* this.moveTo(c, { x: b0.x, y: b0.y });
      const lineH = Math.min(b0.h, lh * it.scale);
      if (b0.w < 140 && it.tb.h < lh * 1.6) {
        yield* this.click(c);
      } else {
        c.press = 1;
        const ghost = { x: b0.x, y: b0.y, w: 0, h: 0 };
        c.ov = () => [{ t: "box", b: ghost, handles: true, badge: `${Math.round(ghost.w)} \xD7 ${Math.round(ghost.h)}`, rulerLines: true }];
        yield* this.moveTo(
          c,
          { x: b0.x + b0.w, y: b0.y + lineH },
          {
            speed: 0.98,
            drag: true,
            bend: 0,
            onStep: () => {
              ghost.w = Math.max(0, c.x - b0.x);
              ghost.h = Math.max(0, c.y - b0.y);
            }
          }
        );
      }
      it.vis = true;
      it.editing = true;
      it.shown = 0;
      bump(it);
      c.shape = "ibeam";
      c.ov = () => [{ t: "box", b: this.bounds(it) }];
      yield* this.moveTo(c, { x: c.x + rand(-22, 10), y: c.y + rand(8, 22) }, { speed: 1.5 });
      yield* this.typeText(it);
      yield* this.wait(0.08);
      it.editing = false;
      bump(it);
      c.shape = "arrow";
      c.ov = () => [this.selection(it)];
      if (grow) {
        const steps = [24, 32, 42, 54, 68, 84].filter((s) => s < fs && s > 18);
        for (const s of [...steps, fs]) {
          yield* this.wait(0.045);
          it.scale = s / fs;
          bump(it);
        }
        it.scale = 1;
        bump(it);
        yield* this.wait(0.1);
      }
      if (guide) {
        let waited = 0;
        while (guide.task.state !== "done" && waited < 1.1) {
          waited += ((yield void 0) || 0) * this.tempo;
        }
        if (guide.task.state !== "done") guide = null;
      }
      if (guide) {
        const u = this.bounds(it);
        const a = { x: u.x + Math.min(u.w * 0.4, 54) + rand(-6, 6), y: u.y + Math.min(u.h * 0.5, 20) };
        yield* this.moveTo(c, a);
        c.press = 1;
        const p = { x: a.x - it.dx, y: a.y - it.dy };
        const m = {
          x: p.x + (guide.axis === "x" ? -rand(2, 5) : rand(-6, 6)),
          y: p.y + (guide.axis === "y" ? -rand(2, 5) : rand(-3, 3))
        };
        const drag = () => {
          let h = c.x - p.x;
          let v = c.y - p.y;
          if (guide && guide.axis === "x" && Math.abs(h) < 9) {
            if (h !== 0 && it.dx !== 0) guide.flash = 1;
            h = 0;
          }
          if (guide && guide.axis === "y" && Math.abs(v) < 9) {
            if (v !== 0 && it.dy !== 0) guide.flash = 1;
            v = 0;
          }
          it.dx = h;
          it.dy = v;
          bump(it);
        };
        yield* this.moveTo(c, m, { speed: 0.75, drag: true, onStep: drag });
        yield* this.moveTo(c, p, { speed: 2, onStep: drag });
        it.dx = 0;
        it.dy = 0;
        bump(it);
        yield* this.wait(0.15);
      } else if (it.dx || it.dy) {
        const dx0 = it.dx;
        const dy0 = it.dy;
        let k = 0;
        while (k < 1) {
          k = Math.min(1, k + ((yield void 0) || 0) * this.tempo / 0.22);
          const e = easeInOut(k);
          it.dx = dx0 * (1 - e);
          it.dy = dy0 * (1 - e);
          bump(it);
        }
        yield* this.wait(0.1);
      } else {
        yield* this.wait(0.14);
      }
      c.ov = null;
      it.done = true;
      bump(it);
    }
    *dragGuide(c, g) {
      this.rulers.want += 1;
      try {
        const r = rand(-0.14, 0.14);
        const from = () => {
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const base = g.axis === "x" ? { x: 10, y: vh * (0.45 + r) } : { x: vw * 0.3 + r * 180, y: 10 };
          return g.layer === "world" ? this.fromViewport(base.x, base.y) : base;
        };
        c.shape = "arrow";
        yield* this.moveTo(c, from);
        while (this.rulers.t < 0.9 && window.innerWidth >= 480) yield void 0;
        c.press = 1;
        c.shape = g.axis === "x" ? "ew" : "ns";
        g.vis = true;
        g.dragging = true;
        g.op = 1;
        const upd = () => {
          g.cur = g.axis === "x" ? c.x : c.y;
        };
        upd();
        const to = () => {
          const s = from();
          return g.axis === "x" ? { x: g.pos, y: s.y + 36 } : { x: s.x + 28, y: g.pos };
        };
        yield* this.moveTo(c, to, { speed: 0.72, drag: true, onStep: upd });
        g.cur = g.pos;
        g.dragging = false;
        c.shape = "arrow";
        yield* this.wait(0.18);
      } finally {
        this.rulers.want -= 1;
      }
    }
    *duplicate(c, g, k) {
      const dst = g.dst[k];
      let src = g.src;
      const cand = [g.src, ...g.dst.filter((d) => d.task.state === "done")];
      const dd = (a) => Math.hypot(a.box.x - dst.box.x, a.box.y - dst.box.y);
      for (const s of cand) if (dd(s) < dd(src)) src = s;
      const sb = this.unionBounds(src.items);
      c.shape = "arrow";
      const u = { x: sb.x + Math.min(sb.w * 0.45, 70) + rand(-6, 6), y: sb.y + Math.min(sb.h * 0.45, 30) + rand(-4, 4) };
      yield* this.moveTo(c, u);
      yield* this.click(c);
      c.ov = () => [{ t: "box", b: sb, handles: true, badge: `${Math.round(sb.w)} \xD7 ${Math.round(sb.h)}` }];
      yield* this.wait(rand(0.1, 0.18));
      c.shape = "dup";
      yield* this.wait(0.08);
      c.press = 1;
      const ox = src.box.x - dst.box.x;
      const oy = src.box.y - dst.box.y;
      for (const it of dst.items) {
        it.vis = true;
        it.mode = "master";
        it.dx = ox;
        it.dy = oy;
        if (it.kind === "rect" || it.kind === "image") {
          it.styled = true;
          it.draw = null;
        }
        if (it.kind === "line" && it.pts) {
          it.placed = it.pts.length;
        }
        bump(it);
      }
      const m = { x: u.x - ox, y: u.y - oy };
      c.ov = () => {
        const cb = this.unionBounds(dst.items);
        const h = [
          { t: "box", b: sb, color: "red" },
          { t: "box", b: cb, color: "red" }
        ];
        const sp = this.spacing(sb, cb);
        if (sp) h.push(sp);
        return h;
      };
      yield* this.moveTo(c, m, {
        speed: 0.78,
        drag: true,
        onStep: () => {
          for (const it of dst.items) {
            it.dx = ox + (c.x - u.x);
            it.dy = oy + (c.y - u.y);
            bump(it);
          }
        }
      });
      for (const it of dst.items) {
        it.dx = 0;
        it.dy = 0;
        it.settle = true;
        if (!it.editTask) it.mode = "own";
        if (it.kind === "text" && it.mode === "own") it.shown = it.total;
        bump(it);
      }
      yield* this.wait(0.06);
      c.shape = "arrow";
      c.ov = () => {
        const cb = this.unionBounds(dst.items);
        return [{ t: "box", b: cb, handles: true, badge: `${Math.round(cb.w)} \xD7 ${Math.round(cb.h)}` }];
      };
      yield* this.wait(0.22);
      for (const it of dst.items) {
        if (!it.editTask) {
          it.done = true;
          bump(it);
        }
      }
    }
    spacing(a, b) {
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      if (oy > 0) {
        const y = Math.max(a.y, b.y) + oy / 2;
        const [l, r] = a.x < b.x ? [a, b] : [b, a];
        const gap = r.x - (l.x + l.w);
        if (gap > 0) return { t: "measure", a: { x: l.x + l.w, y }, b: { x: r.x, y }, label: String(Math.round(gap)) };
      } else if (ox > 0) {
        const x = Math.max(a.x, b.x) + ox / 2;
        const [t, btm] = a.y < b.y ? [a, b] : [b, a];
        const gap = btm.y - (t.y + t.h);
        if (gap > 0) return { t: "measure", a: { x, y: t.y + t.h }, b: { x, y: btm.y }, label: String(Math.round(gap)) };
      }
      return null;
    }
    *editText(c, it) {
      c.shape = "arrow";
      const b = this.bounds(it);
      const lh = it.lh || 18;
      yield* this.moveTo(c, { x: b.x + Math.min(b.w * 0.5, 50) + rand(-5, 5), y: b.y + Math.min(lh, b.h) * 0.55 });
      yield* this.click(c);
      it.selAll = true;
      it.editing = true;
      bump(it);
      c.shape = "ibeam";
      c.ov = () => [{ t: "box", b: this.bounds(it) }];
      yield* this.wait(rand(0.14, 0.24));
      it.mode = "own";
      it.selAll = false;
      it.shown = 0;
      bump(it);
      yield* this.typeText(it);
      yield* this.wait(0.06);
      it.editing = false;
      bump(it);
      c.shape = "arrow";
      c.ov = () => [this.selection(it)];
      yield* this.wait(0.18);
      c.ov = null;
      it.done = true;
      bump(it);
    }
    *restyle(c, it) {
      c.shape = "arrow";
      const b = this.bounds(it);
      yield* this.moveTo(c, { x: b.x + Math.min(b.w * 0.5, 55) + rand(-5, 5), y: b.y + Math.min(b.h * 0.5, 28) + rand(-4, 4) });
      yield* this.click(c);
      c.ov = () => [this.selection(it)];
      yield* this.wait(rand(0.1, 0.18));
      it.mode = "own";
      bump(it);
      yield* this.wait(0.24);
      c.ov = null;
      it.done = true;
      bump(it);
    }
  };
  function restoreWelcomeCueLabel() {
    const cue = document.getElementById("welcomeEnterCue");
    const lbl = document.getElementById("welcomeEnterLabel");
    if (!cue || !lbl) return;
    lbl.textContent = cue.getAttribute("data-default-label") || "Click anywhere to enter";
  }
  function initSwarmCursorsEffect() {
    const noop = {
      runWelcomePhase: () => {
      },
      runHeroBuildPhase: () => {
      },
      runBentoEncorePhase: () => {
      },
      skip: () => {
      }
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.documentElement.classList.remove("swarm-boot-white");
      return noop;
    }
    let view = null;
    let engine = null;
    let rafId = null;
    let lastNow = 0;
    let sessionSeq = 0;
    let timers = [];
    let activeMode = "idle";
    function clearAllTimers() {
      while (timers.length) {
        const id = timers.pop();
        if (id !== void 0) clearTimeout(id);
      }
    }
    function after(ms, seq, fn) {
      const id = setTimeout(() => {
        if (seq === sessionSeq) fn();
      }, ms);
      timers.push(id);
    }
    function clearBodyFlags() {
      document.documentElement.classList.remove("swarm-boot-white");
      document.body.classList.remove(
        "swarm-capturing",
        "swarm-rebuilding",
        "swarm-welcome-hidden",
        "swarm-welcome-staging",
        "swarm-welcome-revealing",
        "swarm-wg-frame",
        "swarm-wg-top",
        "swarm-wg-scythe",
        "swarm-wg-brand",
        "swarm-wg-cta"
      );
      restoreWelcomeCueLabel();
    }
    function ensureRunning() {
      if (!view) {
        view = new SwarmView(() => skip());
        engine = new SwarmEngine(view);
        engine.mouse = lastMouse;
      } else if (!view.host.isConnected) {
        document.documentElement.appendChild(view.host);
      }
      if (!engine) {
        engine = new SwarmEngine(view);
        engine.mouse = lastMouse;
      }
      view.host.style.opacity = "1";
      if (rafId === null) {
        lastNow = performance.now();
        const loop = (now) => {
          if (!view || !engine) {
            rafId = null;
            return;
          }
          const dt = Math.min(0.05, Math.max(2e-3, (now - lastNow) / 1e3));
          lastNow = now;
          try {
            engine.step(dt);
            view.render(engine);
          } catch (err) {
            console.error("[swarm-cursors]", err);
            teardownImmediate();
            return;
          }
          rafId = requestAnimationFrame(loop);
        };
        rafId = requestAnimationFrame(loop);
      }
      return { v: view, e: engine };
    }
    function teardownImmediate() {
      sessionSeq += 1;
      clearAllTimers();
      activeMode = "idle";
      clearBodyFlags();
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (view) {
        view.setActiveBuildMode(false);
        view.setCanvasBg("none");
        view.resetStage();
        view.host.remove();
        view = null;
      }
      engine = null;
    }
    function finishBuildGracefully(seq) {
      if (seq !== sessionSeq) return;
      activeMode = "idle";
      document.body.classList.remove(
        "swarm-rebuilding",
        "swarm-capturing",
        "swarm-welcome-hidden",
        "swarm-welcome-staging",
        "swarm-welcome-revealing",
        "swarm-wg-frame",
        "swarm-wg-top",
        "swarm-wg-scythe",
        "swarm-wg-brand",
        "swarm-wg-cta"
      );
      restoreWelcomeCueLabel();
      if (!view || !engine) return;
      view.setActiveBuildMode(false);
      view.setCanvasBg("none");
      engine.releaseAll();
      after(180, seq, () => {
        if (view) view.host.style.opacity = "0";
      });
      after(580, seq, () => {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (view) {
          view.resetStage();
          view.host.remove();
          view = null;
        }
        engine = null;
      });
    }
    let lastMouse = null;
    window.addEventListener(
      "pointermove",
      (e) => {
        lastMouse = { x: e.clientX, y: e.clientY };
        if (engine) engine.mouse = lastMouse;
      },
      { passive: true }
    );
    document.documentElement.addEventListener("pointerleave", () => {
      lastMouse = null;
      if (engine) engine.mouse = null;
    });
    window.addEventListener("resize", () => {
      view?.measure();
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && activeMode !== "idle") {
        skip();
      }
    });
    function runWelcomePhase() {
      const seq = ++sessionSeq;
      clearAllTimers();
      clearBodyFlags();
      const { v, e } = ensureRunning();
      activeMode = "welcome";
      document.body.classList.add("swarm-welcome-hidden", "swarm-welcome-staging");
      v.resetStage();
      v.setCanvasBg("white", true);
      v.setLightTheme(true);
      v.setActiveBuildMode(true);
      e.onComplete = null;
      e.onWelcomeReady = () => {
        if (seq !== sessionSeq) return;
      };
      e.startWelcomeBuild();
    }
    function runFullWebsiteBuild() {
      const carry = engine ? engine.snapshotCursors() : void 0;
      const seq = ++sessionSeq;
      clearAllTimers();
      clearBodyFlags();
      window.scrollTo({ top: 0, behavior: "instant" });
      const { v, e } = ensureRunning();
      activeMode = "build";
      v.resetStage();
      v.setCanvasBg("white", true);
      v.setLightTheme(true);
      v.setActiveBuildMode(true);
      after(120, seq, () => {
        v.measure();
        window.scrollTo({ top: 0, behavior: "instant" });
        document.body.classList.add("swarm-capturing");
        document.getElementById("nguyenBento")?.classList.add("is-revealed");
        void document.body.offsetHeight;
        let model;
        try {
          model = captureFullDocumentModel();
        } catch (err) {
          console.error("[swarm-cursors] full capture failed", err);
          teardownImmediate();
          return;
        } finally {
          document.body.classList.remove("swarm-capturing");
        }
        if (!model.tasks.length) {
          teardownImmediate();
          return;
        }
        document.body.classList.add("swarm-rebuilding");
        v.mount(model);
        e.onComplete = () => {
          after(550, seq, () => finishBuildGracefully(seq));
        };
        e.startFullBuild(model, carry);
      });
      after(32e3, seq, () => {
        finishBuildGracefully(seq);
      });
    }
    function runHeroBuildPhase() {
      runFullWebsiteBuild();
    }
    function runBentoEncorePhase() {
      runFullWebsiteBuild();
    }
    function skip() {
      if (activeMode === "idle" && !view) {
        clearBodyFlags();
        return;
      }
      const seq = ++sessionSeq;
      clearAllTimers();
      activeMode = "idle";
      clearBodyFlags();
      if (view) {
        view.setActiveBuildMode(false);
        view.setCanvasBg("none");
        view.setPopupOpen(false);
        view.setWelcomeCaption(null);
        view.host.style.opacity = "0";
      }
      after(240, seq, () => {
        if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
        if (view) {
          view.resetStage();
          view.host.remove();
          view = null;
        }
        engine = null;
      });
    }
    const replayBtn = document.getElementById("replayAiBuildBtn");
    if (replayBtn) {
      replayBtn.addEventListener("click", () => {
        runFullWebsiteBuild();
      });
    }
    return { runWelcomePhase, runHeroBuildPhase, runBentoEncorePhase, skip };
  }

  // src/client/main.ts
  var win = window;
  (function() {
    "use strict";
    const dataEl = document.getElementById("__data__");
    const profile = dataEl?.dataset.profile ? JSON.parse(decodeURIComponent(dataEl.dataset.profile)) : {};
    function initParticles() {
      const canvas = document.getElementById("particleCanvas");
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      let animationId = 0;
      let mouseX = 0;
      let mouseY = 0;
      function resize() {
        if (!canvas) return;
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
      resize();
      window.addEventListener("resize", resize);
      document.addEventListener("mousemove", (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
      });
      const colors = [
        profile.theme?.primaryColor || "#a855f7",
        profile.theme?.secondaryColor || "#6366f1",
        profile.theme?.accentColor || "#ec4899",
        "#ffffff"
      ];
      class Particle {
        constructor() {
          __publicField(this, "x", 0);
          __publicField(this, "y", 0);
          __publicField(this, "size", 1);
          __publicField(this, "speedX", 0);
          __publicField(this, "speedY", 0);
          __publicField(this, "opacity", 0.2);
          __publicField(this, "fadeDirection", 1);
          __publicField(this, "color", "#ffffff");
          this.reset();
        }
        reset() {
          if (!canvas) return;
          this.x = Math.random() * canvas.width;
          this.y = Math.random() * canvas.height;
          this.size = Math.random() * 2 + 0.5;
          this.speedX = (Math.random() - 0.5) * 0.5;
          this.speedY = (Math.random() - 0.5) * 0.5;
          this.opacity = Math.random() * 0.5 + 0.1;
          this.fadeDirection = Math.random() > 0.5 ? 1 : -1;
          this.color = colors[Math.floor(Math.random() * colors.length)];
        }
        update() {
          if (!canvas) return;
          this.x += this.speedX;
          this.y += this.speedY;
          const dx = mouseX - this.x;
          const dy = mouseY - this.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 0 && dist < 120) {
            const force = (120 - dist) / 120;
            this.x -= dx / dist * force * 0.5;
            this.y -= dy / dist * force * 0.5;
          }
          this.opacity += this.fadeDirection * 3e-3;
          if (this.opacity >= 0.6) this.fadeDirection = -1;
          if (this.opacity <= 0.05) this.fadeDirection = 1;
          if (this.x < -10) this.x = canvas.width + 10;
          if (this.x > canvas.width + 10) this.x = -10;
          if (this.y < -10) this.y = canvas.height + 10;
          if (this.y > canvas.height + 10) this.y = -10;
        }
        draw() {
          if (!ctx) return;
          ctx.beginPath();
          ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
          ctx.fillStyle = this.color;
          ctx.globalAlpha = this.opacity;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
      const count = window.innerWidth < 768 ? 15 : 40;
      const particles = [];
      for (let i = 0; i < count; i++) particles.push(new Particle());
      function animate() {
        if (!canvas || !ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const p of particles) {
          p.update();
          p.draw();
        }
        for (let i = 0; i < particles.length; i++) {
          for (let j = i + 1; j < particles.length; j++) {
            const dx = particles[i].x - particles[j].x;
            const dy = particles[i].y - particles[j].y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 1e4) {
              const dist = Math.sqrt(distSq);
              ctx.beginPath();
              ctx.moveTo(particles[i].x, particles[i].y);
              ctx.lineTo(particles[j].x, particles[j].y);
              ctx.strokeStyle = profile.theme?.primaryColor || "#a855f7";
              ctx.globalAlpha = (1 - dist / 100) * 0.08;
              ctx.lineWidth = 0.5;
              ctx.stroke();
              ctx.globalAlpha = 1;
            }
          }
        }
        animationId = requestAnimationFrame(animate);
      }
      animate();
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) cancelAnimationFrame(animationId);
        else animate();
      });
    }
    function initMusicPlayer() {
      const diShell = document.getElementById("diShell");
      const diPillBtn = document.getElementById("diPillBtn");
      const diExpanded = document.getElementById("diExpanded");
      const diCollapseBtn = document.getElementById("diCollapseBtn");
      const diMiniCover = document.getElementById("diMiniCover");
      const diPillText = document.getElementById("diPillText");
      const diLyricsToggle = document.getElementById("diLyricsToggle");
      const diLyricsCollapse = document.getElementById("diLyricsCollapse");
      const diLyricsDrawer = document.getElementById("diLyricsDrawer");
      const diPlaylist = document.getElementById("diPlaylist");
      const diMuteBtn = document.getElementById("diMuteBtn");
      const diMuteIcon = document.getElementById("diMuteIcon");
      const volumeWrapper = document.getElementById("musicVolumeWrapper");
      const volumeFill = document.getElementById("musicVolumeFill");
      const audio = document.getElementById("audioPlayer");
      const toggleBtn = document.getElementById("musicToggle");
      const prevBtn = document.getElementById("musicPrev");
      const nextBtn = document.getElementById("musicNext");
      const icon = document.getElementById("musicIcon");
      const titleDisplay = document.getElementById("musicTitleDisplay");
      const artistDisplay = document.getElementById("musicArtistDisplay");
      const avatarImg = document.getElementById("musicAvatar");
      const progressBar = document.getElementById("musicProgressBar");
      const progressBarWrapper = document.getElementById("musicProgressBarWrapper");
      const currentTimeDisplay = document.getElementById("musicCurrentTime");
      const totalTimeDisplay = document.getElementById("musicTotalTime");
      if (!audio || !toggleBtn || !diShell) return;
      const DEFAULT_COVER_SVG = "data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><circle cx=%2250%22 cy=%2250%22 r=%2250%22 fill=%22%2318191e%22/><circle cx=%2250%22 cy=%2250%22 r=%2216%22 fill=%22%230b0c10%22/></svg>";
      let playlist = Array.isArray(profile.music?.playlist) ? profile.music.playlist : [];
      if (playlist.length === 0 && profile.music?.src) {
        playlist = [{
          title: profile.music.title || "Unknown Title",
          artist: profile.music.artist || "",
          src: profile.music.src,
          avatar: "",
          lyrics: profile.music.lyrics || ""
        }];
      }
      let currentSongIndex = 0;
      const defaultVolume = profile.music?.volume !== void 0 ? Math.max(0, Math.min(1, profile.music.volume / 100)) : 0.2;
      let currentVolume = defaultVolume;
      let lastNonZeroVolume = defaultVolume > 0 ? defaultVolume : 0.2;
      audio.volume = currentVolume;
      let isPlaying = false;
      let isExpanded = false;
      let isLyricsOpen = false;
      let isYoutube = false;
      let ytPlayer = null;
      let ytInterval = null;
      let parsedLyrics = { synced: false, lines: [] };
      let activeLyricIndex = -1;
      let activePillKey = "";
      let karaokeRafId = null;
      let morphToken = 0;
      let morphFallbackTimer = null;
      let isMorphing = false;
      let loadToken = 0;
      let pendingSeekTime = null;
      function extractYouTubeId(url) {
        if (!url) return null;
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
        const match = url.match(regExp);
        return match && match[2].length === 11 ? match[2] : null;
      }
      function formatTime(seconds) {
        if (isNaN(seconds) || seconds < 0) return "0:00";
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
      }
      function getSongMetaText(song) {
        const t = song?.title || "Unknown Title";
        const a = song?.artist || "";
        return a ? `${t} \u2014 ${a}` : t;
      }
      function animatePillWidth(applyContent) {
        if (!diShell || isExpanded || isMorphing) {
          applyContent();
          return;
        }
        const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const startRect = diShell.getBoundingClientRect();
        if (prefersReduced || startRect.width <= 0) {
          applyContent();
          return;
        }
        const token = ++morphToken;
        if (morphFallbackTimer) {
          clearTimeout(morphFallbackTimer);
          morphFallbackTimer = null;
        }
        diShell.style.transition = "none";
        diShell.style.width = "";
        applyContent();
        const endRect = diShell.getBoundingClientRect();
        if (Math.abs(endRect.width - startRect.width) < 4) {
          diShell.style.transition = "";
          return;
        }
        diShell.style.width = `${startRect.width}px`;
        void diShell.offsetWidth;
        diShell.style.transition = "";
        diShell.style.width = `${endRect.width}px`;
        const cleanup = () => {
          if (token !== morphToken || !diShell) return;
          diShell.style.width = "";
          if (morphFallbackTimer) {
            clearTimeout(morphFallbackTimer);
            morphFallbackTimer = null;
          }
        };
        const onEnd = (e) => {
          if (e.target === diShell && e.propertyName === "width") {
            diShell.removeEventListener("transitionend", onEnd);
            cleanup();
          }
        };
        diShell.addEventListener("transitionend", onEnd);
        morphFallbackTimer = setTimeout(() => {
          diShell.removeEventListener("transitionend", onEnd);
          cleanup();
        }, 420);
      }
      function setPillToMeta() {
        activeLyricIndex = -1;
        activePillKey = "meta";
        if (!diPillText) return;
        const nextText = getSongMetaText(playlist[currentSongIndex]);
        if (diPillText.textContent === nextText && diPillText.classList.contains("is-meta")) return;
        animatePillWidth(() => {
          if (!diPillText) return;
          diPillText.classList.remove("is-karaoke", "is-line-enter");
          diPillText.classList.add("is-meta");
          diPillText.style.removeProperty("--karaoke");
          diPillText.style.removeProperty("background-position");
          diPillText.textContent = nextText;
        });
      }
      function parseLyrics(raw, songOffsetSec = 0) {
        if (!raw || typeof raw !== "string") return { synced: false, lines: [] };
        const rows = raw.split(/\r?\n/);
        const syncedLines = [];
        const plainLines = [];
        const tagRe = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;
        let tagOffsetSec = 0;
        for (const row of rows) {
          const trimmed = row.trim();
          if (!trimmed) continue;
          const offsetMatch = trimmed.match(/^\[offset:\s*([+-]?\d+)\s*\]$/i);
          if (offsetMatch) {
            tagOffsetSec = -parseInt(offsetMatch[1], 10) / 1e3;
            continue;
          }
          const times = [];
          let m;
          tagRe.lastIndex = 0;
          while ((m = tagRe.exec(trimmed)) !== null) {
            const mins = parseInt(m[1], 10);
            const secs = parseInt(m[2], 10);
            const msRaw = m[3] || "0";
            const frac = msRaw.length === 1 ? parseInt(msRaw, 10) / 10 : msRaw.length === 2 ? parseInt(msRaw, 10) / 100 : parseInt(msRaw, 10) / 1e3;
            times.push(mins * 60 + secs + frac);
          }
          const text = trimmed.replace(tagRe, "").trim();
          if (times.length > 0) {
            for (const baseT of times) {
              const t = Math.max(0, baseT + tagOffsetSec + songOffsetSec);
              if (text) {
                syncedLines.push({ time: t, text });
              } else {
                syncedLines.push({ time: t, text: "", isBreak: true });
              }
            }
          } else if (!/^\[(ti|ar|al|by|offset|re|ve|length):/i.test(trimmed)) {
            plainLines.push({ time: null, text: trimmed });
          }
        }
        const hasTextLines = syncedLines.some((l) => !l.isBreak);
        if (hasTextLines) {
          syncedLines.sort((a, b) => (a.time ?? 0) - (b.time ?? 0));
          return { synced: true, lines: syncedLines };
        }
        return { synced: false, lines: plainLines };
      }
      function renderLyricsDrawer() {
        if (!diLyricsDrawer || !diLyricsToggle || !diLyricsCollapse) return;
        diLyricsDrawer.innerHTML = "";
        const visibleLines = parsedLyrics.lines.filter((l) => !l.isBreak && l.text);
        if (visibleLines.length === 0) {
          diLyricsToggle.hidden = true;
          isLyricsOpen = false;
          diLyricsCollapse.hidden = true;
          diLyricsCollapse.classList.remove("is-open");
          diLyricsToggle.classList.remove("is-active");
          diLyricsToggle.setAttribute("aria-expanded", "false");
          return;
        }
        diLyricsToggle.hidden = false;
        diLyricsCollapse.hidden = false;
        parsedLyrics.lines.forEach((line, idx) => {
          if (line.isBreak || !line.text) return;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "di-lyric-line";
          btn.dataset.lyricIdx = String(idx);
          btn.textContent = line.text;
          if (line.time === null) {
            btn.disabled = true;
            btn.style.cursor = "default";
          } else {
            const seekTarget = line.time;
            btn.addEventListener("click", () => {
              seekToTime(seekTarget);
              if (!isAudioActuallyPlaying()) playAudio();
            });
          }
          diLyricsDrawer.appendChild(btn);
        });
      }
      function setExpanded(next) {
        const target = Boolean(next);
        if (isExpanded === target || !diShell) return;
        const token = ++morphToken;
        if (morphFallbackTimer) {
          clearTimeout(morphFallbackTimer);
          morphFallbackTimer = null;
        }
        const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const startRect = diShell.getBoundingClientRect();
        isMorphing = true;
        diShell.style.transition = "none";
        diShell.style.width = "";
        diShell.style.height = "";
        diShell.style.overflow = "";
        isExpanded = target;
        diShell.classList.toggle("is-expanded", isExpanded);
        if (diExpanded) diExpanded.hidden = !isExpanded;
        if (diPillBtn) diPillBtn.setAttribute("aria-expanded", String(isExpanded));
        if (prefersReduced || startRect.width <= 0 || startRect.height <= 0) {
          diShell.style.transition = "";
          isMorphing = false;
          return;
        }
        const endRect = diShell.getBoundingClientRect();
        diShell.style.width = `${startRect.width}px`;
        diShell.style.height = `${startRect.height}px`;
        diShell.style.overflow = "hidden";
        void diShell.offsetWidth;
        diShell.style.transition = "";
        diShell.style.width = `${endRect.width}px`;
        diShell.style.height = `${endRect.height}px`;
        const cleanup = () => {
          if (token !== morphToken || !diShell) return;
          diShell.style.width = "";
          diShell.style.height = "";
          diShell.style.overflow = "";
          isMorphing = false;
          if (morphFallbackTimer) {
            clearTimeout(morphFallbackTimer);
            morphFallbackTimer = null;
          }
        };
        const onEnd = (e) => {
          if (e.target === diShell && (e.propertyName === "width" || e.propertyName === "height")) {
            diShell.removeEventListener("transitionend", onEnd);
            cleanup();
          }
        };
        diShell.addEventListener("transitionend", onEnd);
        morphFallbackTimer = setTimeout(() => {
          diShell?.removeEventListener("transitionend", onEnd);
          cleanup();
        }, 440);
        if (!isExpanded && isAudioActuallyPlaying()) {
          syncKaraoke(true);
          startKaraokeLoopIfNeeded();
        }
      }
      function updateVolumeUI(vol) {
        const clamped = Math.max(0, Math.min(1, vol));
        const pct = Math.round(clamped * 100);
        if (volumeFill) volumeFill.style.width = `${pct}%`;
        if (volumeWrapper) volumeWrapper.setAttribute("aria-valuenow", String(pct));
        if (diMuteIcon) {
          if (clamped <= 1e-3) diMuteIcon.className = "fa-solid fa-volume-xmark";
          else if (clamped <= 0.5) diMuteIcon.className = "fa-solid fa-volume-low";
          else diMuteIcon.className = "fa-solid fa-volume-high";
        }
        if (diMuteBtn) {
          diMuteBtn.setAttribute("aria-label", clamped <= 1e-3 ? "Unmute" : "Mute");
        }
      }
      function applyVolume(vol) {
        currentVolume = Math.max(0, Math.min(1, vol));
        if (currentVolume > 1e-3) lastNonZeroVolume = currentVolume;
        if (audio) audio.volume = currentVolume;
        if (ytPlayer) ytPlayer.setVolume(currentVolume * 100);
        updateVolumeUI(currentVolume);
      }
      function getCurrentPlaybackTime() {
        if (isYoutube && ytPlayer) return ytPlayer.getCurrentTime() || 0;
        return audio?.currentTime || 0;
      }
      function getDuration() {
        if (isYoutube && ytPlayer) return ytPlayer.getDuration() || 0;
        return audio?.duration || 0;
      }
      function updateDrawerLyricHighlight(idx, breakIdx = -1) {
        if (!diLyricsDrawer) return;
        const btns = diLyricsDrawer.querySelectorAll(".di-lyric-line");
        const progressIdx = idx >= 0 ? idx : breakIdx;
        let activeBtn = null;
        btns.forEach((btn) => {
          const i = Number(btn.dataset.lyricIdx ?? -1);
          const isActive = idx >= 0 && i === idx;
          btn.classList.toggle("is-active", isActive);
          btn.classList.toggle("is-passed", progressIdx >= 0 && i < progressIdx);
          if (isActive) activeBtn = btn;
        });
        if (isLyricsOpen && activeBtn) {
          activeBtn.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      }
      function stopKaraokeLoop() {
        if (karaokeRafId !== null) {
          cancelAnimationFrame(karaokeRafId);
          karaokeRafId = null;
        }
      }
      function isAudioActuallyPlaying() {
        if (isYoutube) return isPlaying;
        return Boolean(audio && !audio.paused && !audio.ended);
      }
      function applyKaraokePill(pillKey, text, pct, forcePill) {
        if (!diPillText) return;
        const needsLineUpdate = forcePill || activePillKey !== pillKey || !diPillText.classList.contains("is-karaoke") || diPillText.textContent !== text;
        if (needsLineUpdate) {
          activePillKey = pillKey;
          animatePillWidth(() => {
            if (!diPillText) return;
            diPillText.classList.remove("is-meta", "is-line-enter");
            diPillText.classList.add("is-karaoke");
            diPillText.textContent = text;
            void diPillText.offsetWidth;
            diPillText.classList.add("is-line-enter");
          });
        }
        diPillText.style.setProperty("--karaoke", `${pct.toFixed(1)}%`);
        diPillText.style.backgroundPosition = `${(100 - pct).toFixed(1)}% 0`;
      }
      function syncKaraoke(forcePill = false) {
        if (!isPlaying || !parsedLyrics.synced || parsedLyrics.lines.length === 0) {
          return;
        }
        const now = getCurrentPlaybackTime();
        const lines = parsedLyrics.lines;
        let idx = -1;
        for (let i = 0; i < lines.length; i++) {
          if (now >= (lines[i].time ?? 0)) idx = i;
          else break;
        }
        const dur = getDuration();
        if (idx === -1 || lines[idx]?.isBreak || !lines[idx]?.text) {
          let nextVocal;
          for (let j = idx + 1; j < lines.length; j++) {
            if (!lines[j].isBreak && lines[j].text) {
              nextVocal = lines[j];
              break;
            }
          }
          let pillKey = "cue:intro";
          let label = "\u266A  \u2022 \u2022 \u2022  Intro";
          let segStart = 0;
          let segEnd = nextVocal?.time ?? 5;
          if (idx !== -1) {
            segStart = lines[idx]?.time ?? 0;
            if (nextVocal) {
              pillKey = `cue:instrumental:${idx}`;
              label = "\u266A  \u2022 \u2022 \u2022  Instrumental";
              segEnd = nextVocal.time ?? segStart + 5;
            } else {
              pillKey = "cue:outro";
              label = "\u266A  \u2022 \u2022 \u2022  Outro";
              segEnd = dur > segStart ? dur : segStart + 8;
            }
          }
          const span2 = Math.max(0.25, segEnd - segStart);
          const pct2 = Math.max(0, Math.min(100, (now - segStart) / span2 * 100));
          if (activeLyricIndex !== -1 || forcePill) {
            activeLyricIndex = -1;
            updateDrawerLyricHighlight(-1, idx);
          }
          applyKaraokePill(pillKey, label, pct2, forcePill);
          return;
        }
        const curLine = lines[idx];
        const curStart = curLine.time ?? 0;
        const nextLine = lines[idx + 1];
        const rawEnd = nextLine?.time ?? (dur > curStart ? dur : curStart + 5);
        const end = Math.min(rawEnd, curStart + 6.5);
        const span = Math.max(0.25, end - curStart);
        const pct = Math.max(0, Math.min(100, (now - curStart) / span * 100));
        if (idx !== activeLyricIndex) {
          activeLyricIndex = idx;
          updateDrawerLyricHighlight(idx);
        }
        applyKaraokePill(`line:${idx}`, curLine.text, pct, forcePill);
      }
      function tickKaraoke() {
        karaokeRafId = null;
        if (!isYoutube && audio && !audio.paused && !audio.ended) {
          isPlaying = true;
        }
        if (!isPlaying || !parsedLyrics.synced || parsedLyrics.lines.length === 0 || document.hidden) {
          return;
        }
        syncKaraoke();
        karaokeRafId = requestAnimationFrame(tickKaraoke);
      }
      function startKaraokeLoopIfNeeded() {
        if (isPlaying && parsedLyrics.synced && parsedLyrics.lines.length > 0 && !document.hidden) {
          syncKaraoke();
          if (karaokeRafId === null) karaokeRafId = requestAnimationFrame(tickKaraoke);
        } else {
          stopKaraokeLoop();
        }
      }
      function updateUI() {
        if (!diShell || !toggleBtn) return;
        diShell.classList.toggle("is-playing", isPlaying);
        if (isPlaying) {
          if (icon) icon.className = "fa-solid fa-pause";
          toggleBtn.classList.add("playing");
        } else {
          if (icon) icon.className = "fa-solid fa-play";
          toggleBtn.classList.remove("playing");
          setPillToMeta();
        }
        startKaraokeLoopIfNeeded();
      }
      function syncProgressUI(cur, dur) {
        const pct = dur > 0 ? Math.max(0, Math.min(100, cur / dur * 100)) : 0;
        if (progressBar) progressBar.style.width = `${pct}%`;
        if (progressBarWrapper) progressBarWrapper.setAttribute("aria-valuenow", String(Math.round(pct)));
        if (currentTimeDisplay) currentTimeDisplay.textContent = formatTime(cur);
        if (totalTimeDisplay && dur > 0) totalTimeDisplay.textContent = formatTime(dur);
      }
      function syncYtTime() {
        if (isYoutube && ytPlayer) {
          const currentTime = ytPlayer.getCurrentTime();
          const duration = ytPlayer.getDuration();
          if (duration > 0) syncProgressUI(currentTime, duration);
          if (isPlaying) syncKaraoke();
        }
      }
      function seekToTime(timeSec) {
        const clamped = Math.max(0, timeSec);
        const duration = getDuration();
        if (isYoutube && ytPlayer) {
          ytPlayer.seekTo(clamped, true);
        } else if (audio) {
          if (audio.readyState >= 1) {
            audio.currentTime = clamped;
            pendingSeekTime = null;
          } else {
            pendingSeekTime = clamped;
          }
        }
        if (duration > 0) syncProgressUI(clamped, duration);
        if (isPlaying) syncKaraoke(true);
      }
      function playAudio() {
        if (isYoutube && ytPlayer) {
          ytPlayer.playVideo();
          return;
        }
        if (!audio) return;
        const token = loadToken;
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.then === "function") {
          playPromise.then(() => {
            if (token === loadToken && !isYoutube && audio && !audio.paused && !audio.ended) {
              isPlaying = true;
              updateUI();
              syncKaraoke(true);
            }
          }).catch((err) => {
            const errName = err?.name;
            if (token === loadToken && !isYoutube && audio && audio.paused && errName !== "AbortError") {
              isPlaying = false;
              updateUI();
            }
          });
        }
      }
      function pauseAudio() {
        if (isYoutube && ytPlayer) ytPlayer.pauseVideo();
        else if (audio) audio.pause();
      }
      function seekAudio(percent) {
        const pct = Math.max(0, Math.min(1, percent));
        const duration = getDuration();
        if (!duration || isNaN(duration)) return;
        seekToTime(pct * duration);
      }
      function bindSlider(sliderEl, onFraction) {
        if (!sliderEl) return;
        let dragging = false;
        function computeFraction(clientX) {
          if (!sliderEl) return 0;
          const rect = sliderEl.getBoundingClientRect();
          if (!rect.width) return 0;
          return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        }
        sliderEl.addEventListener("pointerdown", (e) => {
          e.stopPropagation();
          dragging = true;
          sliderEl.classList.add("is-dragging");
          if (sliderEl.setPointerCapture) {
            try {
              sliderEl.setPointerCapture(e.pointerId);
            } catch {
            }
          }
          onFraction(computeFraction(e.clientX));
        });
        sliderEl.addEventListener("pointermove", (e) => {
          if (!dragging) return;
          onFraction(computeFraction(e.clientX));
        });
        const endDrag = (e) => {
          if (!dragging) return;
          dragging = false;
          sliderEl.classList.remove("is-dragging");
          if (sliderEl.releasePointerCapture) {
            try {
              sliderEl.releasePointerCapture(e.pointerId);
            } catch {
            }
          }
        };
        sliderEl.addEventListener("pointerup", endDrag);
        sliderEl.addEventListener("pointercancel", endDrag);
        sliderEl.addEventListener("keydown", (e) => {
          const nowVal = parseFloat(sliderEl.getAttribute("aria-valuenow") || "0") / 100;
          if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            onFraction(Math.min(1, nowVal + 0.05));
          } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            onFraction(Math.max(0, nowVal - 0.05));
          }
        });
      }
      function renderPlaylistPills() {
        if (!diPlaylist) return;
        diPlaylist.innerHTML = "";
        if (playlist.length <= 1) {
          diPlaylist.hidden = true;
          return;
        }
        diPlaylist.hidden = false;
        playlist.forEach((song, idx) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "di-track-pill" + (idx === currentSongIndex ? " is-active" : "");
          btn.textContent = song.title || `Track #${idx + 1}`;
          btn.title = getSongMetaText(song);
          if (idx === currentSongIndex) btn.setAttribute("aria-current", "true");
          btn.addEventListener("click", () => {
            if (idx === currentSongIndex && isPlaying) return;
            currentSongIndex = idx;
            loadSong(currentSongIndex, true);
          });
          diPlaylist.appendChild(btn);
        });
      }
      function loadSong(index, autoPlay = false) {
        if (playlist.length === 0 || !audio) return;
        loadToken += 1;
        pendingSeekTime = null;
        stopKaraokeLoop();
        if (ytInterval) {
          clearInterval(ytInterval);
          ytInterval = null;
        }
        const song = playlist[index];
        const ytId = extractYouTubeId(song.src);
        const coverSrc = song.avatar || DEFAULT_COVER_SVG;
        if (titleDisplay) titleDisplay.textContent = song.title || "Unknown Title";
        if (artistDisplay) artistDisplay.textContent = song.artist || "Unknown Artist";
        if (avatarImg) avatarImg.src = coverSrc;
        if (diMiniCover) diMiniCover.src = coverSrc;
        if (progressBar) progressBar.style.width = "0%";
        if (progressBarWrapper) progressBarWrapper.setAttribute("aria-valuenow", "0");
        if (currentTimeDisplay) currentTimeDisplay.textContent = "0:00";
        if (totalTimeDisplay) totalTimeDisplay.textContent = "0:00";
        activeLyricIndex = -1;
        activePillKey = "";
        parsedLyrics = parseLyrics(song.lyrics || "", Number(song.lyricsOffset) || 0);
        renderLyricsDrawer();
        renderPlaylistPills();
        if (ytId) {
          isYoutube = true;
          if (ytPlayer) {
            ytPlayer.loadVideoById(ytId);
            ytInterval = setInterval(syncYtTime, 500);
          } else {
            win.pendingYtId = ytId;
          }
          if (!autoPlay) {
            pauseAudio();
            isPlaying = false;
            updateUI();
          } else {
            isPlaying = true;
            updateUI();
            syncKaraoke(true);
          }
        } else {
          const wasYoutube = isYoutube;
          isYoutube = false;
          if (ytPlayer) ytPlayer.stopVideo();
          if (audio.getAttribute("src") !== song.src || wasYoutube) {
            audio.src = song.src;
            audio.load();
          } else if (audio.readyState >= 1 && audio.currentTime > 0) {
            audio.currentTime = 0;
          }
          if (!autoPlay) {
            pauseAudio();
            isPlaying = false;
            updateUI();
          } else {
            isPlaying = true;
            updateUI();
            syncKaraoke(true);
            playAudio();
          }
        }
      }
      win.onYouTubeIframeAPIReady = function() {
        const origin = window.location.origin;
        ytPlayer = new YT.Player("youtubePlayer", {
          height: "0",
          width: "0",
          playerVars: {
            playsinline: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
            rel: 0,
            enablejsapi: 1,
            origin
          },
          events: {
            onReady: () => {
              if (!ytPlayer) return;
              ytPlayer.setVolume(currentVolume * 100);
              if (win.pendingYtId) {
                ytPlayer.loadVideoById(win.pendingYtId);
                win.pendingYtId = null;
                if (isPlaying) ytPlayer.playVideo();
                else ytPlayer.pauseVideo();
                ytInterval = setInterval(syncYtTime, 500);
              }
            },
            onStateChange: (event) => {
              if (!isYoutube) return;
              if (event.data === YT.PlayerState.PLAYING) {
                isPlaying = true;
                updateUI();
              } else if (event.data === YT.PlayerState.PAUSED || event.data === YT.PlayerState.ENDED) {
                isPlaying = false;
                updateUI();
                if (event.data === YT.PlayerState.ENDED && ytPlayer) {
                  if (playlist.length > 1) {
                    currentSongIndex = (currentSongIndex + 1) % playlist.length;
                    loadSong(currentSongIndex, true);
                  } else {
                    ytPlayer.seekTo(0, true);
                    playAudio();
                  }
                }
              }
            }
          }
        });
      };
      const applyPendingSeekAndSync = () => {
        if (isYoutube || !audio) return;
        if (pendingSeekTime !== null && audio.readyState >= 1) {
          const target = pendingSeekTime;
          pendingSeekTime = null;
          audio.currentTime = target;
        }
        if (totalTimeDisplay && !isNaN(audio.duration) && audio.duration > 0) {
          totalTimeDisplay.textContent = formatTime(audio.duration);
        }
        if (!audio.paused && !audio.ended) {
          if (!isPlaying) {
            isPlaying = true;
            updateUI();
          }
          syncKaraoke();
          startKaraokeLoopIfNeeded();
        }
      };
      audio.addEventListener("loadedmetadata", applyPendingSeekAndSync);
      audio.addEventListener("canplay", applyPendingSeekAndSync);
      audio.addEventListener("timeupdate", () => {
        if (isYoutube) return;
        syncProgressUI(audio.currentTime, audio.duration);
        if (!audio.paused && !audio.ended) {
          if (!isPlaying) {
            isPlaying = true;
            updateUI();
          }
          syncKaraoke();
          startKaraokeLoopIfNeeded();
        }
      });
      audio.addEventListener("durationchange", () => {
        if (!isYoutube && totalTimeDisplay && !isNaN(audio.duration)) {
          totalTimeDisplay.textContent = formatTime(audio.duration);
        }
      });
      audio.addEventListener("play", () => {
        if (!isYoutube) {
          isPlaying = true;
          updateUI();
          syncKaraoke(true);
        }
      });
      audio.addEventListener("playing", () => {
        if (!isYoutube) {
          isPlaying = true;
          updateUI();
          syncKaraoke(true);
        }
      });
      audio.addEventListener("pause", () => {
        if (isYoutube) return;
        if (!audio.paused && !audio.ended) return;
        isPlaying = false;
        updateUI();
      });
      audio.addEventListener("seeked", () => {
        if (!isYoutube) {
          syncProgressUI(audio.currentTime, audio.duration);
          if (isPlaying || !audio.paused && !audio.ended) {
            isPlaying = true;
            syncKaraoke(true);
            startKaraokeLoopIfNeeded();
          } else {
            setPillToMeta();
          }
        }
      });
      audio.addEventListener("ended", () => {
        if (isYoutube) return;
        if (playlist.length > 1) {
          currentSongIndex = (currentSongIndex + 1) % playlist.length;
          loadSong(currentSongIndex, true);
        } else {
          audio.currentTime = 0;
          playAudio();
        }
      });
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden && !isYoutube && audio) {
          isPlaying = !audio.paused && !audio.ended;
          updateUI();
          if (isPlaying) syncKaraoke(true);
        }
        startKaraokeLoopIfNeeded();
      });
      if (diPillBtn) diPillBtn.addEventListener("click", () => setExpanded(true));
      if (diCollapseBtn) diCollapseBtn.addEventListener("click", () => setExpanded(false));
      if (diLyricsToggle && diLyricsCollapse) {
        diLyricsToggle.addEventListener("click", () => {
          isLyricsOpen = !isLyricsOpen;
          diLyricsCollapse.classList.toggle("is-open", isLyricsOpen);
          diLyricsToggle.classList.toggle("is-active", isLyricsOpen);
          diLyricsToggle.setAttribute("aria-expanded", String(isLyricsOpen));
          if (isLyricsOpen && activeLyricIndex >= 0) {
            updateDrawerLyricHighlight(activeLyricIndex);
          }
        });
      }
      document.addEventListener("pointerdown", (e) => {
        if (isExpanded && diShell && e.target instanceof Node && !diShell.contains(e.target)) {
          setExpanded(false);
        }
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && isExpanded) setExpanded(false);
      });
      toggleBtn.addEventListener("click", () => {
        if (isPlaying) pauseAudio();
        else playAudio();
      });
      if (prevBtn) {
        prevBtn.addEventListener("click", () => {
          if (playlist.length <= 1) {
            seekAudio(0);
            playAudio();
            return;
          }
          currentSongIndex = (currentSongIndex - 1 + playlist.length) % playlist.length;
          loadSong(currentSongIndex, true);
        });
      }
      if (nextBtn) {
        nextBtn.addEventListener("click", () => {
          if (playlist.length <= 1) {
            seekAudio(0);
            playAudio();
            return;
          }
          currentSongIndex = (currentSongIndex + 1) % playlist.length;
          loadSong(currentSongIndex, true);
        });
      }
      if (diMuteBtn) {
        diMuteBtn.addEventListener("click", () => {
          if (currentVolume > 1e-3) applyVolume(0);
          else applyVolume(lastNonZeroVolume || 0.2);
        });
      }
      bindSlider(progressBarWrapper, (pct) => seekAudio(pct));
      bindSlider(volumeWrapper, (pct) => applyVolume(pct));
      applyVolume(defaultVolume);
      win.__musicPlay = () => playAudio();
      if (playlist.length > 0) loadSong(0);
    }
    const RAMP = ".,-~:;=!*#$@";
    const CELL_W = 6;
    const CELL_H = 9;
    const PALETTE_STEEL = ["#1c1e22", "#30343a", "#4c525a", "#727982", "#9ba3ad", "#c9d0d8", "#eef2f6", "#ffffff"];
    const PALETTE_MIST = ["#14171f", "#242936", "#3d4457", "#616b82", "#8f9bb5", "#c2cce0", "#e8eef9", "#ffffff"];
    function clamp2(x, min, max) {
      return x < min ? min : x > max ? max : x;
    }
    function smoothstep(e0, e1, x) {
      const t = clamp2((x - e0) / (e1 - e0), 0, 1);
      return t * t * (3 - 2 * t);
    }
    function hash2(x, y) {
      const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
      return v - Math.floor(v);
    }
    function noise2(x, y) {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const fx = x - ix;
      const fy = y - iy;
      const ux = fx * fx * (3 - 2 * fx);
      const uy = fy * fy * (3 - 2 * fy);
      const a = hash2(ix, iy);
      const b = hash2(ix + 1, iy);
      const c = hash2(ix, iy + 1);
      const d = hash2(ix + 1, iy + 1);
      return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
    }
    function segDist(px, py, ax, ay, bx, by) {
      const dx = bx - ax;
      const dy = by - ay;
      const lenSq = dx * dx + dy * dy;
      const t = lenSq > 1e-8 ? clamp2(((px - ax) * dx + (py - ay) * dy) / lenSq, 0, 1) : 0;
      const qx = ax + dx * t;
      const qy = ay + dy * t;
      const rx = px - qx;
      const ry = py - qy;
      const dist = Math.hypot(rx, ry);
      const len = Math.sqrt(lenSq) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      return { dist, t, side: rx * nx + ry * ny };
    }
    function buildAtlas(dpr) {
      const glyphW = Math.ceil(CELL_W * dpr);
      const glyphH = Math.ceil(CELL_H * dpr);
      const atlas = document.createElement("canvas");
      atlas.width = RAMP.length * glyphW;
      atlas.height = 2 * 8 * glyphH;
      const gCtx = atlas.getContext("2d");
      if (!gCtx) return atlas;
      const palettes = [PALETTE_STEEL, PALETTE_MIST];
      gCtx.textAlign = "center";
      gCtx.textBaseline = "middle";
      gCtx.font = `400 ${9 * dpr}px 'IBM Plex Mono', 'JetBrains Mono', ui-monospace, monospace`;
      for (let palIdx = 0; palIdx < palettes.length; palIdx += 1) {
        for (let shadeIdx = 0; shadeIdx < 8; shadeIdx += 1) {
          gCtx.fillStyle = palettes[palIdx][shadeIdx];
          const y = (palIdx * 8 + shadeIdx) * glyphH + glyphH * 0.52;
          for (let charIdx = 0; charIdx < RAMP.length; charIdx += 1) {
            gCtx.fillText(RAMP[charIdx], charIdx * glyphW + glyphW * 0.5, y);
          }
        }
      }
      return atlas;
    }
    function createGateRenderer(canvas, callbacks = {}) {
      const ctx = canvas.getContext("2d", { alpha: true });
      if (!ctx) {
        return {
          triggerEnter: () => {
            callbacks.onRevealStart?.();
            callbacks.onComplete?.();
          },
          destroy: () => {
          }
        };
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      let atlas = buildAtlas(dpr);
      const glyphW = Math.ceil(CELL_W * dpr);
      const glyphH = Math.ceil(CELL_H * dpr);
      let cols = 0;
      let rows = 0;
      let viewW = 0;
      let viewH = 0;
      let scale = 100;
      let destroyed = false;
      document.fonts?.ready.then(() => {
        if (!destroyed) atlas = buildAtlas(dpr);
      }).catch(() => {
      });
      let charBuf = new Int8Array();
      let palBuf = new Uint8Array();
      let shadeBuf = new Uint8Array();
      let depthBuf = new Float32Array();
      const onResize = () => {
        viewW = Math.max(1, window.innerWidth);
        viewH = Math.max(1, window.innerHeight);
        canvas.width = Math.max(1, Math.floor(viewW * dpr));
        canvas.height = Math.max(1, Math.floor(viewH * dpr));
        cols = Math.max(1, Math.floor(viewW / CELL_W));
        rows = Math.max(1, Math.floor(viewH / CELL_H));
        scale = Math.min(viewW, viewH) * (viewW < 640 ? 0.39 : 0.37);
        const total = cols * rows;
        charBuf = new Int8Array(total);
        palBuf = new Uint8Array(total);
        shadeBuf = new Uint8Array(total);
        depthBuf = new Float32Array(total);
        charBuf.fill(-1);
      };
      onResize();
      window.addEventListener("resize", onResize);
      const ash = Array.from({ length: 28 }, (_, i) => ({
        x: hash2(i, 1.3),
        y: hash2(i, 4.7),
        vx: (hash2(i, 7.1) - 0.5) * 0.018,
        vy: -8e-3 - hash2(i, 9.2) * 0.016,
        phase: hash2(i, 2.9) * Math.PI * 2,
        shade: 1 + Math.floor(hash2(i, 5.5) * 3)
      }));
      const wisps = Array.from({ length: 9 }, (_, i) => ({
        angle0: i / 9 * Math.PI * 2 + hash2(i, 3.1) * 0.4,
        speed: (i % 2 === 0 ? 1 : -1) * (0.42 + i % 3 * 0.14),
        rx: 0.48 + i % 3 * 0.19,
        ry: 0.24 + (i + 1) % 3 * 0.14,
        tilt: -0.45 + i % 5 * 0.22,
        zPhase: i * 1.1,
        radius: 0.052 + i % 3 * 0.011,
        wobble: i * 0.9
      }));
      const burstWisps = Array.from({ length: 26 }, (_, i) => ({
        angle: i / 26 * Math.PI * 2 + (hash2(i, 8.4) - 0.5) * 0.22,
        speed: 1.05 + hash2(i, 6.2) * 1.15,
        radius: 0.05 + hash2(i, 2.1) * 0.032,
        wobble: hash2(i, 4.4) * Math.PI * 2,
        delay: hash2(i, 9.8) * 0.12
      }));
      const plot = (gx, gy, intensity, pal, shade, z) => {
        if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) return;
        const idx = gy * cols + gx;
        if (z < depthBuf[idx]) return;
        charBuf[idx] = clamp2(Math.floor(intensity * 11.999), 0, 11);
        palBuf[idx] = pal;
        shadeBuf[idx] = clamp2(shade, 0, 7);
        depthBuf[idx] = z;
      };
      const BLADE_CX = 0.04;
      const BLADE_CY = 0.06;
      const SHAFT_PTS = [
        [-0.32, -0.28],
        [-0.2, 0.16],
        [-0.14, 0.48],
        [-0.02, 0.74]
      ];
      const SPIKE_PTS = [
        [-0.34, -0.33],
        [-0.48, -0.29],
        [-0.6, -0.2]
      ];
      const drawScythe = (cx, cy, angle, time, alpha, breathe = 1) => {
        if (alpha <= 0.02) return;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const pivotY = -0.06;
        const minGx = Math.max(0, Math.floor((cx - scale * 0.85) / CELL_W));
        const maxGx = Math.min(cols - 1, Math.ceil((cx + scale * 0.85) / CELL_W));
        const minGy = Math.max(0, Math.floor((cy - scale * 0.78) / CELL_H));
        const maxGy = Math.min(rows - 1, Math.ceil((cy + scale * 0.88) / CELL_H));
        const gleamPos = time * 0.3 % 1.4 - 0.2;
        const invScale = 1 / scale;
        const invBreathe = 1 / Math.max(0.85, breathe);
        for (let gy = minGy; gy <= maxGy; gy += 1) {
          const ny = (gy * CELL_H + CELL_H * 0.5 - cy) * invScale - pivotY;
          for (let gx = minGx; gx <= maxGx; gx += 1) {
            const nx = (gx * CELL_W + CELL_W * 0.5 - cx) * invScale * invBreathe;
            const x = nx * cosA + ny * sinA;
            const y = -nx * sinA + ny * cosA + pivotY;
            const ex = x + 0.33;
            const ey = y + 0.3;
            const eDistSq = ex * ex + ey * ey;
            if (eDistSq <= 1024e-6) {
              const d = Math.sqrt(eDistSq);
              const v = clamp2((1 - d / 0.036) * alpha, 0.52, 1);
              plot(gx, gy, v, 1, d <= 0.016 ? 7 : 6, 2.8);
              continue;
            }
            if (eDistSq <= 3136e-6) {
              const v = clamp2((0.78 - (Math.sqrt(eDistSq) - 0.032) * 6.5) * alpha, 0.26, 0.88);
              plot(gx, gy, v, 0, clamp2(Math.floor(v * 7), 2, 6), 2.3);
              continue;
            }
            if (x >= -0.35 && x <= 0.64 && y >= -0.58 && y <= -0.14) {
              const odx = x - BLADE_CX;
              const ody = y - BLADE_CY;
              const oSq = odx * odx + ody * ody;
              if (oSq <= 0.3844) {
                const idx = x - 0.1;
                const idy = y - 0.3;
                const iSq = idx * idx + idy * idy;
                if (iSq >= 0.4624) {
                  const rOut = Math.sqrt(oSq);
                  const rIn = Math.sqrt(iSq);
                  const dBack = 0.62 - rOut;
                  const dEdge = rIn - 0.68;
                  const across = dBack / Math.max(0.01, dBack + dEdge);
                  const along = clamp2((x + 0.35) / 0.97, 0, 1);
                  const gleam = Math.exp(-(((along - gleamPos) * 4.5) ** 2)) * 0.44;
                  let lum;
                  let sh;
                  if (dBack < 0.055 || across < 0.2) {
                    lum = 0.96 - across * 0.55;
                    sh = across < 0.11 ? 7 : 6;
                  } else if (dEdge < 0.042 || across > 0.8) {
                    lum = 0.86 + (across - 0.78) * 0.65;
                    sh = across > 0.9 ? 7 : 6;
                  } else {
                    const mid = (across - 0.2) / 0.6;
                    lum = 0.17 + 0.09 * Math.sin(mid * Math.PI);
                    sh = 2;
                  }
                  const v = clamp2((lum + gleam) * alpha, 0.15, 1);
                  const shade = clamp2(Math.max(sh, Math.floor((lum + gleam) * 7.2)), 2, 7);
                  plot(gx, gy, v, 0, shade, 2.1);
                  continue;
                }
              }
            }
            if (x >= -0.62 && x <= -0.32 && y >= -0.4 && y <= -0.14) {
              let minD = 999;
              let bestT = 0;
              for (let i = 0; i < SPIKE_PTS.length - 1; i += 1) {
                const s = segDist(x, y, SPIKE_PTS[i][0], SPIKE_PTS[i][1], SPIKE_PTS[i + 1][0], SPIKE_PTS[i + 1][1]);
                if (s.dist < minD) {
                  minD = s.dist;
                  bestT = (i + s.t) / (SPIKE_PTS.length - 1);
                }
              }
              const thick = 0.052 * (1 - bestT * 0.8);
              if (minD <= thick) {
                const v = clamp2((0.92 - minD / Math.max(4e-3, thick) * 0.36) * alpha, 0.28, 0.96);
                plot(gx, gy, v, 0, clamp2(Math.floor(v * 7), 3, 7), 1.95);
                continue;
              }
            }
            const c1 = segDist(x, y, -0.22, 0.06, -0.04, 0.09);
            const c2 = segDist(x, y, -0.17, 0.35, 0, 0.38);
            const r1 = c1.t > 0.72 ? 0.032 : 0.017;
            const r2 = c2.t > 0.72 ? 0.031 : 0.017;
            if (c1.dist <= r1 || c2.dist <= r2) {
              const use1 = c1.dist / r1 <= c2.dist / r2;
              const ct = use1 ? c1.t : c2.t;
              const cd = use1 ? c1.dist / r1 : c2.dist / r2;
              const v = clamp2(((ct > 0.72 ? 0.86 : 0.42 + ct * 0.22) - cd * 0.22) * alpha, 0.26, 0.96);
              plot(gx, gy, v, 0, clamp2(Math.floor(v * 7), 3, 7), 1.75);
              continue;
            }
            if (x >= -0.38 && x <= 0.06 && y >= -0.32 && y <= 0.82) {
              let minD = 999;
              let bestT = 0;
              let bestSide = 0;
              for (let i = 0; i < SHAFT_PTS.length - 1; i += 1) {
                const s = segDist(x, y, SHAFT_PTS[i][0], SHAFT_PTS[i][1], SHAFT_PTS[i + 1][0], SHAFT_PTS[i + 1][1]);
                if (s.dist < minD) {
                  minD = s.dist;
                  bestT = (i + s.t) / (SHAFT_PTS.length - 1);
                  bestSide = s.side;
                }
              }
              const tipTaper = bestT > 0.88 ? 1 - (bestT - 0.88) / 0.12 * 0.65 : 1;
              const thick = 0.042 * (1 - bestT * 0.5) * tipTaper;
              if (minD <= thick) {
                const radial = minD / Math.max(4e-3, thick);
                const lit = clamp2(0.5 - bestSide / Math.max(4e-3, thick) * 0.42, 0, 1);
                const band = Math.abs(bestT - 0.375) < 0.048 || Math.abs(bestT - 0.625) < 0.048 ? 0.62 : 1;
                const v = clamp2((1 - radial * 0.34) * (0.52 + lit * 0.44) * (1 - bestT * 0.16) * band * alpha, 0.18, 0.96);
                plot(gx, gy, v, 0, clamp2(Math.floor(v * 6.8), 2, 7), 1.65);
              }
            }
          }
        }
      };
      const drawWisp = (wx, wy, vx, vy, radiusNorm, time, wobble, alpha, depth) => {
        if (alpha <= 0.04) return;
        const R = radiusNorm * scale;
        const minGx = Math.max(0, Math.floor((wx - R * 1.4) / CELL_W));
        const maxGx = Math.min(cols - 1, Math.ceil((wx + R * 1.4) / CELL_W));
        const minGy = Math.max(0, Math.floor((wy - R * 1.4) / CELL_H));
        const maxGy = Math.min(rows - 1, Math.ceil((wy + R * 1.4) / CELL_H));
        const speed = Math.hypot(vx, vy) || 1;
        const backX = -vx / speed;
        const backY = -vy / speed;
        const perpX = -backY;
        const perpY = backX;
        for (let k = 1; k <= 9; k += 1) {
          const f = k / 9;
          const sway = Math.sin(time * 7.5 + wobble + k * 0.65) * R * 0.34 * f;
          const tx = wx + backX * (R * (0.75 + k * 0.42)) + perpX * sway;
          const ty = wy + backY * (R * (0.75 + k * 0.42)) + perpY * sway;
          const tr = Math.max(1.5, R * (0.46 - f * 0.36));
          const x0 = Math.floor((tx - tr) / CELL_W);
          const x1 = Math.ceil((tx + tr) / CELL_W);
          const y0 = Math.floor((ty - tr) / CELL_H);
          const y1 = Math.ceil((ty + tr) / CELL_H);
          for (let gy = y0; gy <= y1; gy += 1) {
            for (let gx = x0; gx <= x1; gx += 1) {
              if (Math.hypot(gx * CELL_W + CELL_W * 0.5 - tx, gy * CELL_H + CELL_H * 0.5 - ty) <= tr) {
                const v = clamp2((1 - f * 0.78) * 0.65 * alpha, 0.06, 0.75);
                const sh = clamp2(Math.floor(1 + (1 - f) * 4.5), 1, 5);
                plot(gx, gy, v, 1, sh, depth - 0.3);
              }
            }
          }
        }
        for (let gy = minGy; gy <= maxGy; gy += 1) {
          const py = gy * CELL_H + CELL_H * 0.5;
          for (let gx = minGx; gx <= maxGx; gx += 1) {
            const dx = (gx * CELL_W + CELL_W * 0.5 - wx) / R;
            const dy = (py - wy) / (R * 1.12);
            const r = Math.hypot(dx, dy);
            if (r > 1) continue;
            if (Math.hypot(dx + 0.34, dy + 0.08) < 0.24 || Math.hypot(dx - 0.34, dy + 0.08) < 0.24) {
              continue;
            }
            const falloff = 1 - r * 0.48;
            const v = clamp2(falloff * alpha, 0.15, 1);
            const sh = clamp2(Math.floor(3 + falloff * 4.6), 3, 7);
            plot(gx, gy, v, 1, sh, depth);
          }
        }
      };
      let entering = false;
      let enterT = 0;
      let revealStarted = false;
      let done = false;
      let running = true;
      let rafId = 0;
      let startTs = 0;
      let lastTs = 0;
      const CYCLE_SEC = 4.2;
      const swingAngle = (t) => {
        const u = (t % CYCLE_SEC + CYCLE_SEC) % CYCLE_SEC / CYCLE_SEC;
        if (u < 0.55) {
          const p = u / 0.55;
          return p * p * (3 - 2 * p) * 0.42;
        }
        if (u < 0.68) {
          const p = (u - 0.55) / 0.13;
          return 0.42 - 1.03 * (p * p * (3 - 2 * p));
        }
        return -0.61 * (1 - (1 - (1 - (u - 0.68) / 0.32) ** 2.2));
      };
      const frame = (now) => {
        if (!running || done) return;
        if (startTs === 0) {
          startTs = now;
          lastTs = now - 25;
        }
        const dtMs = now - lastTs;
        if (!entering && dtMs < 25) {
          rafId = requestAnimationFrame(frame);
          return;
        }
        const dt = Math.min(0.05, Math.max(1e-3, dtMs * 1e-3));
        lastTs = now;
        const elapsed = (now - startTs) * 1e-3;
        if (entering) enterT += dt;
        charBuf.fill(-1);
        depthBuf.fill(0);
        const cx = viewW * 0.5 + Math.sin(Math.PI * 2 / 11.4 * elapsed) * scale * 0.015;
        const cy = viewH * 0.43 + Math.sin(Math.PI * 2 / 4.3 * elapsed) * scale * 0.022;
        const breathe = 0.97 + 0.03 * Math.sin(elapsed * 0.7);
        let bgAlpha = 1;
        let revealP = 0;
        if (entering && enterT >= 0.58) {
          if (!revealStarted) {
            revealStarted = true;
            callbacks.onRevealStart?.();
          }
          revealP = clamp2((enterT - 0.58) / 1.32, 0, 1);
          bgAlpha = 1 - smoothstep(0.15, 0.92, revealP);
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (bgAlpha > 0.01) {
          if (revealP > 0) {
            const maxR = Math.hypot(canvas.width, canvas.height) * 0.65;
            const r0 = Math.max(0, (revealP - 0.08) * maxR * 1.15);
            const r1 = r0 + maxR * 0.45;
            const grad = ctx.createRadialGradient(
              canvas.width * 0.5,
              canvas.height * 0.5,
              r0,
              canvas.width * 0.5,
              canvas.height * 0.5,
              r1
            );
            grad.addColorStop(0, "rgba(9, 10, 11, 0)");
            grad.addColorStop(1, `rgba(9, 10, 11, ${bgAlpha.toFixed(3)})`);
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          } else {
            const rGrad = ctx.createRadialGradient(
              cx * dpr,
              cy * dpr,
              0,
              cx * dpr,
              cy * dpr,
              Math.max(canvas.width, canvas.height) * 0.72
            );
            rGrad.addColorStop(0, `rgba(22, 24, 31, ${bgAlpha.toFixed(3)})`);
            rGrad.addColorStop(0.48, `rgba(10, 11, 15, ${bgAlpha.toFixed(3)})`);
            rGrad.addColorStop(1, `rgba(5, 6, 8, ${bgAlpha.toFixed(3)})`);
            ctx.fillStyle = rGrad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
        }
        const ashFade = entering && revealP > 0.55 ? 1 - smoothstep(0.55, 1, revealP) : 1;
        for (let i = 0; i < ash.length; i += 1) {
          const p = ash[i];
          p.x = (p.x + p.vx * dt + 1) % 1;
          p.y = (p.y + p.vy * dt + 1) % 1;
          const tw = 0.5 + 0.5 * Math.sin(elapsed * 1.8 + p.phase);
          if (tw > 0.35 && ashFade > 0.1) {
            plot(Math.floor(p.x * cols), Math.floor(p.y * rows), 0.12 * tw * ashFade, 1, p.shade, 0.2);
          }
        }
        const cycleU = (elapsed % CYCLE_SEC + CYCLE_SEC) % CYCLE_SEC / CYCLE_SEC;
        let angle = swingAngle(elapsed);
        const vel = angle - swingAngle(elapsed - 0.045);
        let scytheAlpha = 1;
        if (!entering && cycleU >= 0.55 && cycleU <= 0.76) {
          const trailFade = Math.sin((cycleU - 0.55) / 0.21 * Math.PI);
          for (let k = 1; k <= 4; k += 1) {
            const ta = angle - k * 1.25 * vel;
            const tc = Math.cos(ta);
            const ts = Math.sin(ta);
            const tf = trailFade * (1 - k * 0.2);
            for (let i = 0; i < 32; i += 1) {
              const s = i / 31;
              const th = -2.18 + s * 1.82;
              const r = 0.6 - (k - 1) * 0.013;
              const lx = BLADE_CX + Math.cos(th) * r;
              const ly = BLADE_CY + Math.sin(th) * r + 0.06;
              const rx = (lx * tc - ly * ts) * breathe;
              const ry = lx * ts + ly * tc;
              const lum = (0.18 + Math.sin(s * Math.PI) * 0.42) * tf;
              if (lum > 0.05) {
                plot(
                  Math.round((cx + rx * scale) / CELL_W),
                  Math.round((cy + (ry - 0.06) * scale) / CELL_H),
                  lum,
                  k >= 3 || i % 3 === 0 ? 1 : 0,
                  clamp2(Math.floor(2 + tf * 4.5), 1, 6),
                  1.35 - k * 0.08
                );
              }
            }
          }
        }
        if (entering) {
          if (enterT < 0.26) {
            angle += (0.58 - angle) * smoothstep(0, 0.26, enterT);
          } else if (enterT < 0.58) {
            const sp = smoothstep(0.26, 0.58, enterT);
            angle = 0.58 - 1.4 * sp;
            for (let i = 0; i < 44; i += 1) {
              const u = i / 44;
              const a = -0.35 + (u - 0.5) * 2.1;
              const r = 0.58 + Math.sin(u * Math.PI) * 0.12;
              const px = cx + Math.cos(a) * r * scale;
              const py = cy - 0.08 * scale + Math.sin(a) * r * scale * 0.72;
              const arcLum = Math.sin(u * Math.PI) * sp;
              plot(
                Math.round(px / CELL_W),
                Math.round(py / CELL_H),
                0.35 + arcLum * 0.6,
                i % 3 === 0 ? 1 : 0,
                clamp2(Math.floor(3 + arcLum * 4), 2, 7),
                1.4
              );
            }
          } else {
            angle = -0.82 - (enterT - 0.58) * 0.22;
            scytheAlpha = 1 - smoothstep(0.58, 1.12, enterT);
          }
        }
        drawScythe(cx, cy, angle, elapsed, scytheAlpha, breathe);
        if (!entering || enterT < 0.58) {
          const pull = entering ? 1 - smoothstep(0, 0.56, enterT) * 0.76 : 1;
          for (let i = 0; i < wisps.length; i += 1) {
            const w = wisps[i];
            const a = w.angle0 + elapsed * w.speed + (entering ? enterT * 2.8 : 0);
            const lx = Math.cos(a) * w.rx * pull;
            const ly = Math.sin(a) * w.ry * pull;
            const ct = Math.cos(w.tilt);
            const st = Math.sin(w.tilt);
            const ox = lx * ct - ly * st;
            const oy = lx * st + ly * ct;
            const vx0 = -Math.sin(a) * w.rx * w.speed;
            const vy0 = Math.cos(a) * w.ry * w.speed;
            const vx = vx0 * ct - vy0 * st;
            const vy = vx0 * st + vy0 * ct;
            const zWave = Math.sin(a + w.zPhase);
            const rScale = 0.95 + 0.15 * zWave;
            const zAlpha = zWave < 0 ? 0.7 : 1;
            drawWisp(
              cx + ox * scale,
              cy + oy * scale,
              vx,
              vy,
              w.radius * rScale,
              elapsed,
              w.wobble,
              scytheAlpha * zAlpha,
              zWave >= 0 ? 2.4 : 1.1
            );
          }
        }
        if (entering && enterT >= 0.58) {
          const postT = enterT - 0.58;
          const ringR = 0.1 + postT * 2.85;
          const ringAlpha = 1 - smoothstep(0.1, 1.15, postT);
          if (ringAlpha > 0.04) {
            const ringPx = ringR * scale;
            const count = Math.max(48, Math.floor(ringR * 160));
            for (let i = 0; i < count; i += 1) {
              const a = i / count * Math.PI * 2;
              const rNoisy = ringPx * (1 + 0.03 * noise2(Math.cos(a) * 3 + postT * 4, Math.sin(a) * 3));
              const px = cx + Math.cos(a) * rNoisy;
              const py = cy + Math.sin(a) * rNoisy;
              plot(
                Math.round(px / CELL_W),
                Math.round(py / CELL_H),
                0.72 * ringAlpha,
                i % 4 === 0 ? 1 : 0,
                clamp2(Math.floor(ringAlpha * 7), 2, 7),
                2.1
              );
            }
          }
          for (let i = 0; i < burstWisps.length; i += 1) {
            const bw = burstWisps[i];
            const t = Math.max(0, postT - bw.delay);
            if (t <= 0) continue;
            const dist = t * bw.speed;
            const bx = cx + Math.cos(bw.angle) * dist * scale;
            const by = cy + Math.sin(bw.angle) * dist * scale;
            const bwAlpha = 1 - smoothstep(0.65, 1.25, postT);
            drawWisp(
              bx,
              by,
              Math.cos(bw.angle),
              Math.sin(bw.angle),
              bw.radius,
              elapsed,
              bw.wobble,
              bwAlpha,
              2.6
            );
          }
        }
        for (let gy = 0; gy < rows; gy += 1) {
          const dy = Math.round(gy * CELL_H * dpr);
          const rowOff = gy * cols;
          for (let gx = 0; gx < cols; gx += 1) {
            const idx = rowOff + gx;
            const ch = charBuf[idx];
            if (ch < 0) continue;
            const sx = ch * glyphW;
            const sy = (palBuf[idx] * 8 + shadeBuf[idx]) * glyphH;
            const dx = Math.round(gx * CELL_W * dpr);
            ctx.drawImage(atlas, sx, sy, glyphW, glyphH, dx, dy, glyphW, glyphH);
          }
        }
        if (entering && enterT >= 1.9) {
          done = true;
          callbacks.onComplete?.();
        } else {
          rafId = requestAnimationFrame(frame);
        }
      };
      rafId = requestAnimationFrame(frame);
      return {
        triggerEnter: () => {
          if (!entering) {
            entering = true;
            enterT = 0;
          }
        },
        destroy: () => {
          destroyed = true;
          running = false;
          cancelAnimationFrame(rafId);
          window.removeEventListener("resize", onResize);
        }
      };
    }
    let aiBuildCtrl = null;
    function initWelcomeGate() {
      const overlay = document.getElementById("welcomeOverlay");
      const canvas = document.getElementById("welcomeAsciiCanvas");
      if (!overlay || !canvas) {
        document.body.classList.remove("awaiting-enter");
        document.body.classList.add("profile-entered");
        aiBuildCtrl?.runHeroBuildPhase();
        return;
      }
      window.scrollTo(0, 0);
      aiBuildCtrl?.runWelcomePhase();
      let triggered = false;
      const gate = createGateRenderer(canvas, {
        onRevealStart: () => {
          window.scrollTo(0, 0);
          document.body.classList.remove("awaiting-enter");
          document.body.classList.add("profile-entered");
          window.dispatchEvent(new Event("scroll"));
          aiBuildCtrl?.runHeroBuildPhase();
        },
        onComplete: () => {
          overlay.classList.add("is-done");
          gate.destroy();
        }
      });
      function handleEnter() {
        if (triggered) return;
        triggered = true;
        window.scrollTo(0, 0);
        overlay?.classList.add("is-scattering");
        if (profile.music?.enabled && profile.music?.autoplay !== false) {
          win.__musicPlay?.();
        }
        gate.triggerEnter();
      }
      overlay.addEventListener("click", handleEnter);
      overlay.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handleEnter();
        }
      });
    }
    function initNguyenWidgets() {
      const bentoEl = document.getElementById("nguyenBento");
      let spotRaf = 0;
      let activeSpotCard = null;
      let nextSpotX = 0;
      let nextSpotY = 0;
      let isAutoScrolling = false;
      const clearSpotlight = () => {
        if (spotRaf) {
          cancelAnimationFrame(spotRaf);
          spotRaf = 0;
        }
        if (activeSpotCard) {
          activeSpotCard.classList.remove("has-spot");
          activeSpotCard = null;
        }
      };
      if (bentoEl) {
        bentoEl.addEventListener("pointermove", (e) => {
          if (isAutoScrolling) return;
          const card = e.target?.closest(".nguyen-glass");
          if (!card) {
            clearSpotlight();
            return;
          }
          if (activeSpotCard && activeSpotCard !== card) {
            activeSpotCard.classList.remove("has-spot");
          }
          const rect = card.getBoundingClientRect();
          activeSpotCard = card;
          nextSpotX = e.clientX - rect.left;
          nextSpotY = e.clientY - rect.top;
          if (!spotRaf) {
            spotRaf = requestAnimationFrame(() => {
              spotRaf = 0;
              if (!activeSpotCard || isAutoScrolling) return;
              activeSpotCard.classList.add("has-spot");
              activeSpotCard.style.setProperty("--mx", `${nextSpotX}px`);
              activeSpotCard.style.setProperty("--my", `${nextSpotY}px`);
            });
          }
        });
        bentoEl.addEventListener("pointerleave", clearSpotlight);
      }
      const isNguyenLayout = document.documentElement.classList.contains("layout-nguyen");
      const scrollCue = document.getElementById("nguyenScrollDownBtn");
      const introEl = document.getElementById("nguyenIntro");
      const dots = document.querySelectorAll(".nguyen-dot[data-nguyen-target]");
      let activeSection = "intro";
      let targetSection = "intro";
      let lastWheelTs = 0;
      let lastWheelDir = 0;
      let ignoreTouch = true;
      let touchStartY = 0;
      let scrollRafId = null;
      function setActiveDot(idx) {
        dots.forEach((d, i) => d.classList.toggle("is-active", i === idx));
      }
      function animateScrollTo(targetY, duration = 420) {
        if (scrollRafId !== null) {
          cancelAnimationFrame(scrollRafId);
          scrollRafId = null;
        }
        const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const startY = window.scrollY;
        const delta = targetY - startY;
        if (prefersReduced || Math.abs(delta) < 2) {
          isAutoScrolling = false;
          document.body.classList.remove("is-scrolling");
          window.scrollTo(0, targetY);
          return;
        }
        isAutoScrolling = true;
        clearSpotlight();
        document.body.classList.add("is-scrolling");
        const startTime = performance.now();
        const step = (now) => {
          const t = Math.min(1, (now - startTime) / duration);
          const eased = 1 - Math.pow(1 - t, 4);
          window.scrollTo(0, startY + delta * eased);
          if (t < 1) {
            scrollRafId = requestAnimationFrame(step);
          } else {
            scrollRafId = null;
            isAutoScrolling = false;
            document.body.classList.remove("is-scrolling");
          }
        };
        scrollRafId = requestAnimationFrame(step);
      }
      function scrollToSection(section) {
        if (section === "bento" && bentoEl) {
          bentoEl.classList.add("is-revealed");
        }
        const el = section === "intro" ? introEl : bentoEl;
        if (el) {
          const top = section === "intro" ? 0 : el.offsetTop;
          animateScrollTo(top, 420);
        }
        targetSection = section;
        activeSection = section;
        setActiveDot(section === "intro" ? 0 : 1);
      }
      if (scrollCue) {
        scrollCue.addEventListener("click", () => scrollToSection("bento"));
      }
      dots.forEach((dot) => {
        dot.addEventListener("click", () => {
          const targetId = dot.dataset.nguyenTarget;
          scrollToSection(targetId === "nguyenBento" ? "bento" : "intro");
        });
      });
      if (isNguyenLayout) {
        window.addEventListener(
          "wheel",
          (e) => {
            if (e.ctrlKey || document.body.classList.contains("swarm-rebuilding")) return;
            const gate = document.getElementById("welcomeOverlay");
            if (gate && !gate.classList.contains("is-done") && !gate.classList.contains("is-scattering")) {
              e.preventDefault();
              return;
            }
            const target = e.target;
            const drawer = target?.closest("#diLyricsDrawer");
            if (drawer) {
              const canScrollDown = e.deltaY > 0 && drawer.scrollTop + drawer.clientHeight < drawer.scrollHeight - 1;
              const canScrollUp = e.deltaY < 0 && drawer.scrollTop > 1;
              if (!canScrollDown && !canScrollUp) e.preventDefault();
              return;
            }
            if (window.innerWidth < 768 || Math.abs(e.deltaY) < 4) return;
            const dir = e.deltaY > 0 ? 1 : -1;
            const now = Date.now();
            if (dir === lastWheelDir && now - lastWheelTs < 320) {
              e.preventDefault();
              return;
            }
            const bentoTop = bentoEl?.offsetTop || window.innerHeight;
            const inIntroContext = isAutoScrolling ? targetSection === "intro" : window.scrollY < bentoTop * 0.55;
            const inBentoContext = isAutoScrolling ? targetSection === "bento" : window.scrollY <= bentoTop + 40;
            if (dir > 0 && inIntroContext) {
              e.preventDefault();
              lastWheelDir = 1;
              lastWheelTs = now;
              scrollToSection("bento");
            } else if (dir < 0 && inBentoContext && (isAutoScrolling || window.scrollY > 4)) {
              e.preventDefault();
              lastWheelDir = -1;
              lastWheelTs = now;
              scrollToSection("intro");
            }
          },
          { passive: false }
        );
        window.addEventListener(
          "touchstart",
          (e) => {
            if (window.innerWidth >= 768 || e.touches.length !== 1) {
              ignoreTouch = true;
              return;
            }
            const gate = document.getElementById("welcomeOverlay");
            if (gate && !gate.classList.contains("is-done") && !gate.classList.contains("is-scattering")) {
              ignoreTouch = true;
              return;
            }
            const target = e.target;
            if (target && (target.closest("#diLyricsDrawer") || target.closest('input[type="range"]') || target.closest('[role="slider"]'))) {
              ignoreTouch = true;
            } else {
              ignoreTouch = false;
              touchStartY = e.touches[0].clientY;
            }
          },
          { passive: true }
        );
        window.addEventListener(
          "touchend",
          (e) => {
            if (document.body.classList.contains("swarm-rebuilding")) return;
            if (ignoreTouch || window.innerWidth >= 768 || e.changedTouches.length === 0) return;
            const dy = touchStartY - e.changedTouches[0].clientY;
            const y = window.scrollY;
            if (y < window.innerHeight * 0.35 && dy > 36) {
              scrollToSection("bento");
            } else if (bentoEl && y >= bentoEl.offsetTop - 24 && y <= bentoEl.offsetTop + 28 && dy < -48) {
              scrollToSection("intro");
            }
          },
          { passive: true }
        );
        window.addEventListener("keydown", (e) => {
          if (document.body.classList.contains("swarm-rebuilding")) return;
          const active = document.activeElement;
          if (active && ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName)) return;
          if (active?.getAttribute("role") === "slider") return;
          const gate = document.getElementById("welcomeOverlay");
          if (gate && !gate.classList.contains("is-done") && !gate.classList.contains("is-scattering")) {
            return;
          }
          if ((e.key === "ArrowDown" || e.key === "PageDown") && targetSection === "intro") {
            e.preventDefault();
            scrollToSection("bento");
          } else if ((e.key === "ArrowUp" || e.key === "PageUp") && targetSection === "bento") {
            e.preventDefault();
            scrollToSection("intro");
          }
        });
        if ("IntersectionObserver" in window && introEl && bentoEl) {
          const secObserver = new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (entry.target === bentoEl && entry.isIntersecting && entry.intersectionRatio >= 0.05) {
                  bentoEl.classList.add("is-revealed");
                }
                if (isAutoScrolling) continue;
                if (entry.target === introEl && entry.intersectionRatio >= 0.45) {
                  activeSection = "intro";
                  targetSection = "intro";
                  setActiveDot(0);
                } else if (entry.target === bentoEl && entry.intersectionRatio >= 0.35) {
                  activeSection = "bento";
                  targetSection = "bento";
                  setActiveDot(1);
                }
              }
            },
            { threshold: [0.05, 0.16, 0.35, 0.55] }
          );
          secObserver.observe(introEl);
          secObserver.observe(bentoEl);
        } else if (bentoEl) {
          bentoEl.classList.add("is-revealed");
        }
      }
      const weatherBar = document.getElementById("nguyenWeatherBar");
      if (weatherBar) {
        const configuredCity = (weatherBar.dataset.city || "").trim();
        const useAutoIp = !configuredCity || configuredCity.toLowerCase() === "auto";
        const cacheKey = `nguyen_weather_v2_${useAutoIp ? "auto" : configuredCity.toLowerCase()}`;
        const tempEl = document.getElementById("nguyenWeatherTemp");
        const condEl = document.getElementById("nguyenWeatherCond");
        const windEl = document.getElementById("nguyenWeatherWind");
        const iconEl = document.getElementById("nguyenWeatherIcon");
        const cityEl = document.getElementById("nguyenWeatherCity");
        const mapWeatherCode = (code) => {
          if (code === 0) return { label: "Clear", icon: "fa-solid fa-sun" };
          if (code <= 3) return { label: "Cloudy", icon: "fa-solid fa-cloud" };
          if (code === 45 || code === 48) return { label: "Foggy", icon: "fa-solid fa-smog" };
          if (code >= 51 && code <= 67) return { label: "Rain", icon: "fa-solid fa-cloud-rain" };
          if (code >= 71 && code <= 77) return { label: "Snow", icon: "fa-solid fa-snowflake" };
          if (code >= 80 && code <= 82) return { label: "Showers", icon: "fa-solid fa-cloud-showers-heavy" };
          if (code >= 95) return { label: "Storm", icon: "fa-solid fa-cloud-bolt" };
          return { label: "Cloudy", icon: "fa-solid fa-cloud" };
        };
        const applyWeather = (temp, wind, code, cityName) => {
          const info = mapWeatherCode(code);
          if (tempEl) tempEl.textContent = `${Math.round(temp)}\xB0C`;
          if (windEl) windEl.textContent = `${Math.round(wind)} km/h`;
          if (condEl) condEl.textContent = info.label;
          if (iconEl) iconEl.className = `${info.icon} text-zinc-200`;
          if (cityEl && cityName) cityEl.textContent = cityName;
        };
        async function detectLocationByIp() {
          try {
            const r = await fetch("https://get.geojs.io/v1/ip/geo.json", { signal: AbortSignal.timeout(5e3) });
            if (r.ok) {
              const j = await r.json();
              const lat = parseFloat(j.latitude || "");
              const lon = parseFloat(j.longitude || "");
              const name = (j.city || j.region || j.country || "").trim();
              if (Number.isFinite(lat) && Number.isFinite(lon) && name) {
                return { city: name, latitude: lat, longitude: lon };
              }
            }
          } catch {
          }
          try {
            const r = await fetch("https://ipwho.is/", { signal: AbortSignal.timeout(5e3) });
            if (r.ok) {
              const j = await r.json();
              const name = (j.city || j.region || j.country || "").trim();
              if (j.success !== false && typeof j.latitude === "number" && typeof j.longitude === "number" && name) {
                return { city: name, latitude: j.latitude, longitude: j.longitude };
              }
            }
          } catch {
          }
          return null;
        }
        (async () => {
          try {
            const cachedRaw = sessionStorage.getItem(cacheKey);
            if (cachedRaw) {
              const cached = JSON.parse(cachedRaw);
              if (Date.now() - cached.ts < 15 * 60 * 1e3) {
                applyWeather(cached.temp, cached.wind, cached.code, cached.city);
                return;
              }
            }
            let lat = 10.8231;
            let lon = 106.6297;
            let displayCity = useAutoIp ? "Ho Chi Minh" : configuredCity;
            if (useAutoIp) {
              const detected = await detectLocationByIp();
              if (detected) {
                lat = detected.latitude;
                lon = detected.longitude;
                displayCity = detected.city;
              }
            } else {
              const geoRes = await fetch(
                `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(configuredCity)}&count=1&language=en&format=json`
              );
              const geo = await geoRes.json();
              const loc = geo.results?.[0];
              if (!loc) throw new Error("City not found");
              lat = loc.latitude;
              lon = loc.longitude;
            }
            const wxRes = await fetch(
              `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m`
            );
            const wx = await wxRes.json();
            if (wx.current) {
              const payload = {
                ts: Date.now(),
                temp: wx.current.temperature_2m,
                wind: wx.current.wind_speed_10m,
                code: wx.current.weather_code,
                city: displayCity
              };
              sessionStorage.setItem(cacheKey, JSON.stringify(payload));
              applyWeather(payload.temp, payload.wind, payload.code, payload.city);
            }
          } catch {
            applyWeather(28, 8, 2, useAutoIp ? "Ho Chi Minh" : configuredCity);
          }
        })();
      }
      const ghCard = document.getElementById("nguyenGithubCard");
      if (ghCard?.dataset.github) {
        const user = ghCard.dataset.github.trim();
        const cacheKey = `nguyen_gh_v2_${user.toLowerCase()}`;
        const avatarEl = document.getElementById("nguyenGithubAvatar");
        const nameEl = document.getElementById("nguyenGithubName");
        const followingEl = document.getElementById("nguyenGithubFollowing");
        const followersEl = document.getElementById("nguyenGithubFollowers");
        const reposEl = document.getElementById("nguyenGithubRepos");
        const applyGh = (d) => {
          if (avatarEl && d.avatar_url) avatarEl.src = d.avatar_url;
          if (nameEl && d.name) nameEl.textContent = d.name;
          if (followingEl && d.following !== void 0) followingEl.textContent = String(d.following);
          if (followersEl && d.followers !== void 0) followersEl.textContent = String(d.followers);
          if (reposEl && d.public_repos !== void 0) reposEl.textContent = String(d.public_repos);
        };
        (async () => {
          try {
            const cachedRaw = sessionStorage.getItem(cacheKey);
            if (cachedRaw) {
              const cached = JSON.parse(cachedRaw);
              if (Date.now() - cached.ts < 15 * 60 * 1e3) {
                applyGh(cached.data);
                return;
              }
            }
            const res = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}`);
            if (!res.ok) return;
            const data = await res.json();
            sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data }));
            applyGh(data);
          } catch {
          }
        })();
      }
      const coupleCard = document.getElementById("nguyenCoupleCard");
      const sinceLabel = document.getElementById("nguyenCoupleSinceLabel");
      const todayDateEl = document.getElementById("nguyenTodayDate");
      const clockTimeEl = document.getElementById("nguyenClockTime");
      if (coupleCard) {
        const rawSince = (coupleCard.dataset.since || "2026-01-01").trim();
        let startDt = /* @__PURE__ */ new Date(rawSince + "T00:00:00");
        if (isNaN(startDt.getTime())) startDt = /* @__PURE__ */ new Date("2026-01-01T00:00:00");
        if (sinceLabel) {
          const dd = String(startDt.getDate()).padStart(2, "0");
          const mm = String(startDt.getMonth() + 1).padStart(2, "0");
          sinceLabel.textContent = `since ${dd}/${mm}/${startDt.getFullYear()}`;
        }
        const dEl = document.getElementById("nguyenCoupleDays");
        const hEl = document.getElementById("nguyenCoupleHours");
        const mEl = document.getElementById("nguyenCoupleMins");
        const sEl = document.getElementById("nguyenCoupleSecs");
        const tickCouple = () => {
          const diff = Math.max(0, Date.now() - startDt.getTime());
          const totalSec = Math.floor(diff / 1e3);
          const days = Math.floor(totalSec / 86400);
          const hours = Math.floor(totalSec % 86400 / 3600);
          const mins = Math.floor(totalSec % 3600 / 60);
          const secs = totalSec % 60;
          if (dEl) dEl.textContent = String(days);
          if (hEl) hEl.textContent = String(hours).padStart(2, "0");
          if (mEl) mEl.textContent = String(mins).padStart(2, "0");
          if (sEl) sEl.textContent = String(secs).padStart(2, "0");
        };
        tickCouple();
        setInterval(tickCouple, 1e3);
      }
      if (todayDateEl || clockTimeEl) {
        const tickLocal = () => {
          const now = /* @__PURE__ */ new Date();
          const dd = String(now.getDate()).padStart(2, "0");
          const mm = String(now.getMonth() + 1).padStart(2, "0");
          const yyyy = now.getFullYear();
          const hh = String(now.getHours()).padStart(2, "0");
          const mi = String(now.getMinutes()).padStart(2, "0");
          const ss = String(now.getSeconds()).padStart(2, "0");
          if (todayDateEl) todayDateEl.textContent = `${dd}/${mm}/${yyyy}`;
          if (clockTimeEl) clockTimeEl.textContent = `${hh}:${mi}:${ss}`;
        };
        tickLocal();
        setInterval(tickLocal, 1e3);
      }
    }
    function initScrollAnimations() {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("visible");
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1, rootMargin: "0px 0px -50px 0px" }
      );
      document.querySelectorAll(".glass-button, .social-icon-link").forEach((el) => observer.observe(el));
    }
    function initGlowEffect() {
      if (!profile.effects?.glowEffect) return;
      const card = document.querySelector(".profile-card");
      if (!card) return;
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty("--glow-x", `${x}px`);
        card.style.setProperty("--glow-y", `${y}px`);
        card.style.background = `radial-gradient(300px circle at ${x}px ${y}px, rgba(255, 255, 255, 0.045), transparent 60%), rgba(17, 19, 23, 0.62)`;
      });
      card.addEventListener("mouseleave", () => {
        card.style.background = "";
      });
    }
    function initNameEffect() {
      const nameEl = document.querySelector(".profile-name");
      if (!nameEl) return;
      const effect = profile.textEffects?.nameEffect || "typewriter";
      const nameText = profile.name || "Your Name";
      nameEl.textContent = "";
      nameEl.className = "profile-name";
      if (effect === "typewriter" && typeof Typewriter !== "undefined") {
        new Typewriter(nameEl, {
          strings: [nameText],
          autoStart: true,
          loop: true,
          wrapperClassName: "Typewriter__wrapper",
          cursorClassName: "Typewriter__cursor",
          delay: 75,
          pauseFor: 3e3,
          deleteSpeed: 40
        });
      } else {
        nameEl.textContent = nameText;
        nameEl.setAttribute("data-text", nameText);
        if (effect !== "static") nameEl.classList.add(`effect-${effect}`);
      }
    }
    function initBioEffect() {
      const bioEl = document.querySelector(".profile-bio");
      if (!bioEl) return;
      const effect = profile.textEffects?.bioEffect || "static";
      const bioText = profile.bio || "";
      if (!bioText) return;
      bioEl.className = "profile-bio";
      if (effect === "typewriter" && typeof Typewriter !== "undefined") {
        bioEl.textContent = "";
        new Typewriter(bioEl, {
          strings: [bioText],
          autoStart: true,
          loop: false,
          delay: 30,
          cursor: "\u258C"
        });
      } else if (effect !== "static") {
        bioEl.textContent = bioText;
        bioEl.classList.add(`bio-${effect}`);
      }
    }
    function initTitleEffect() {
      const fullTitle = profile.seo?.title || profile.name || "Profile";
      const effect = profile.textEffects?.titleEffect || "typewriter";
      document.title = fullTitle;
      if (effect === "typewriter") {
        let step = function() {
          if (!isDeleting) {
            charIndex++;
            document.title = fullTitle.substring(0, charIndex);
            if (charIndex >= fullTitle.length) {
              setTimeout(() => {
                isDeleting = true;
                step();
              }, 4e3);
              return;
            }
            setTimeout(step, 100 + Math.random() * 50);
          } else {
            charIndex--;
            if (charIndex <= 1) {
              document.title = fullTitle.substring(0, 1);
              setTimeout(() => {
                isDeleting = false;
                charIndex = 1;
                step();
              }, 800);
              return;
            }
            document.title = fullTitle.substring(0, charIndex);
            setTimeout(step, 40 + Math.random() * 20);
          }
        };
        let charIndex = 0;
        let isDeleting = false;
        setTimeout(() => {
          charIndex = 0;
          step();
        }, 1500);
      } else if (effect === "scrolling") {
        let scrollText = fullTitle + " \u2014 ";
        setInterval(() => {
          scrollText = scrollText.substring(1) + scrollText[0];
          document.title = scrollText;
        }, 300);
      } else if (effect === "blink") {
        let isVisible = true;
        setInterval(() => {
          document.title = isVisible ? fullTitle : "\u200E";
          isVisible = !isVisible;
        }, 1e3);
      } else if (effect === "bounce") {
        let i = 0;
        let dir = 1;
        setInterval(() => {
          const title = fullTitle.split("");
          if (title[i]) title[i] = title[i].toUpperCase();
          document.title = title.join("");
          i += dir;
          if (i >= title.length - 1 || i <= 0) dir *= -1;
        }, 250);
      }
    }
    let discordActivityTimerInterval = null;
    function resolveDiscordAssetUrl(asset, applicationId) {
      if (!asset) return "";
      if (asset.startsWith("http://") || asset.startsWith("https://")) return asset;
      if (asset.startsWith("mp:avatars/")) return `https://cdn.discordapp.com/avatars/${asset.replace("mp:avatars/", "")}`;
      if (asset.startsWith("mp:external/")) {
        const match = asset.match(/^mp:external\/[^\/]+\/(https?)\/(.+)$/);
        if (match) return `${match[1]}://${match[2]}`;
        return `https://media.discordapp.net/external/${asset.replace("mp:external/", "")}`;
      }
      if (asset.startsWith("spotify:")) return `https://i.scdn.co/image/${asset.replace("spotify:", "")}`;
      if (applicationId) return `https://cdn.discordapp.com/app-assets/${applicationId}/${asset}.png`;
      return "";
    }
    function renderWithTwemoji(text) {
      if (!text) return "";
      const emojiRegex = /([\uD800-\uDBFF][\uDC00-\uDFFF]|[☀-➿]|[︀-️]|[⌀-⏿]|[⃐-⃿]|[⭐-⭕]|[‼-⁉]|[™-ℹ]|[▪-◾]|[©®‼⁉™ℹ↔-↙↩-↪⌚-⌛⌨⏏⏩-⏳⏸-⏺Ⓜ▪-▫▶◀◻-◾☀-☄☎☑☔-☕☘☝☠☢-☣☦☮☯☸-☺♀♂♈-♓♠♣♥-♦♨♻♾-♿⚒-⚗⚙⚛-⚜⚠-⚡⚪-⚫⚰-⚱⚽-⚾⛄-⛅⛈⛎-⛏⛑⛓-⛔⛩-⛪⛰-⛵⛷-⛺⛽✂✅✈-✍✏✒✔✖✝✡✨✳-✴❄❇❌❎❓-❕❗❣-❤➕-➗➡➰➿⤴-⤵⬅-⬇⬛-⬜⭐⭕〰〽㊗㊙])/g;
      return text.replace(emojiRegex, (match) => {
        const codePoints = [];
        for (let i = 0; i < match.length; i++) {
          const code = match.codePointAt(i);
          if (code) {
            if (code !== 65039 && code !== 65038) codePoints.push(code.toString(16));
            if (code > 65535) i++;
          }
        }
        if (codePoints.length === 0) return match;
        const hex = codePoints.join("-");
        return `<img class="twemoji" src="https://cdnjs.cloudflare.com/ajax/libs/twemoji/14.0.2/svg/${hex}.svg" alt="${match}">`;
      });
    }
    function formatDuration(ms) {
      if (isNaN(ms) || ms < 0) ms = 0;
      const totalSecs = Math.floor(ms / 1e3);
      const hours = Math.floor(totalSecs / 3600);
      const mins = Math.floor(totalSecs % 3600 / 60);
      const secs = totalSecs % 60;
      if (hours > 0) return `${hours}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
      return `${mins}:${secs.toString().padStart(2, "0")}`;
    }
    async function initDiscordStatus() {
      const card = document.getElementById("discordStatusCard");
      if (!card) return "skipped";
      const userId = card.dataset.userid;
      if (!userId) return "skipped";
      const avatarEl = document.getElementById("discordAvatar");
      const statusEl = document.getElementById("discordStatusIndicator");
      const nameEl = document.getElementById("discordName");
      const bioEl = document.getElementById("discordBio");
      const bubbleEl = document.getElementById("discordThoughtBubble");
      const activitySection = document.getElementById("discordActivitySection");
      const discordAvatarFrameEl = document.getElementById("discordAvatarFrame");
      const nguyenAvatarEl = document.getElementById("nguyenDiscordAvatar");
      const nguyenFrameEl = document.getElementById("nguyenDiscordFrame");
      const nguyenDotEl = document.getElementById("nguyenDiscordDot");
      const nguyenNameEl = document.getElementById("nguyenDiscordName");
      const nguyenTagEl = document.getElementById("nguyenDiscordTag");
      const discordGuildTagEl = document.getElementById("discordGuildTag");
      const nguyenBioEl = document.getElementById("nguyenDiscordBio");
      const nguyenActivityEl = document.getElementById("nguyenDiscordActivity");
      const nguyenActHeader = document.getElementById("nguyenActivityHeaderText");
      const nguyenActName = document.getElementById("nguyenActivityName");
      const nguyenActDetails = document.getElementById("nguyenActivityDetails");
      const nguyenActState = document.getElementById("nguyenActivityState");
      const nguyenActLargeImg = document.getElementById("nguyenActivityLargeImg");
      const nguyenActSmallImg = document.getElementById("nguyenActivitySmallImg");
      let initialRenderDone = false;
      let cachedProfileData;
      async function fetchExtendedProfile() {
        if (cachedProfileData !== void 0) return cachedProfileData;
        try {
          const profileRes = await fetch(`https://dcdn.dstn.to/profile/${userId}`);
          if (profileRes.ok) {
            cachedProfileData = await profileRes.json();
            return cachedProfileData;
          }
        } catch {
        }
        cachedProfileData = null;
        return null;
      }
      function renderPresence(data) {
        if (!data || !data.discord_user) return;
        if (profile.discord?.fakeActivity?.enabled) {
          if (!data.activities) data.activities = [];
          data.activities = data.activities.filter((a) => a.type !== 0);
          const fa = profile.discord.fakeActivity;
          data.activities.push({
            type: 0,
            name: fa.name || "",
            details: fa.details || "",
            state: fa.state || "",
            timestamps: { start: Date.now() - 36e5 },
            application_id: fa.applicationId || "",
            assets: {
              large_image: fa.largeImage || "",
              large_text: fa.largeText || "",
              small_image: fa.smallImage || "",
              small_text: fa.smallText || ""
            }
          });
        }
        const user = data.discord_user;
        const defaultHeader = document.getElementById("defaultProfileHeader");
        if (card?.classList.contains("discord-as-header") && defaultHeader) {
          defaultHeader.style.display = "none";
        }
        const CIRCUMFLEX_MAP = {
          "\xEA": { base: "e", upper: false },
          "\xCA": { base: "E", upper: true },
          "\xE2": { base: "a", upper: false },
          "\xC2": { base: "A", upper: true },
          "\xF4": { base: "o", upper: false },
          "\xD4": { base: "O", upper: true }
        };
        const renderOrbitronToonElement = (el, text) => {
          if (!el) return;
          const buildRun = () => {
            const frag = document.createDocumentFragment();
            for (const ch of String(text || "")) {
              const mapped = CIRCUMFLEX_MAP[ch];
              if (mapped) {
                const wrap = document.createElement("span");
                wrap.className = mapped.upper ? "ndn-acc ndn-acc-cap" : "ndn-acc";
                wrap.appendChild(document.createTextNode(mapped.base));
                const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
                svg.setAttribute("class", "ndn-hat");
                svg.setAttribute("viewBox", "0 0 14 8");
                svg.setAttribute("aria-hidden", "true");
                const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
                p.setAttribute("d", "M2 6.5 L7 1.8 L12 6.5");
                svg.appendChild(p);
                wrap.appendChild(svg);
                frag.appendChild(wrap);
              } else {
                frag.appendChild(document.createTextNode(ch));
              }
            }
            return frag;
          };
          const strokeSpan = document.createElement("span");
          strokeSpan.className = "ndn-stroke";
          strokeSpan.setAttribute("aria-hidden", "true");
          strokeSpan.appendChild(buildRun());
          const fillSpan = document.createElement("span");
          fillSpan.className = "ndn-fill";
          fillSpan.appendChild(buildRun());
          el.replaceChildren(strokeSpan, fillSpan);
        };
        const nameText = user.global_name || user.display_name || user.username || "Discord User";
        const nameEffect = profile.textEffects?.nameEffect || "static";
        if (!initialRenderDone && nameEl) {
          nameEl.textContent = "";
          nameEl.className = "discord-name";
          if (user.display_name_styles?.font_id) {
            nameEl.style.fontFamily = `var(--discord-font-${user.display_name_styles.font_id})`;
          }
          if (nameEffect === "typewriter" && typeof Typewriter !== "undefined") {
            new Typewriter(nameEl, {
              strings: [nameText],
              autoStart: true,
              loop: true,
              wrapperClassName: "Typewriter__wrapper",
              cursorClassName: "Typewriter__cursor",
              delay: 75,
              pauseFor: 3e3,
              deleteSpeed: 40
            });
          } else if (nameEffect === "static") {
            renderOrbitronToonElement(nameEl, nameText);
          } else {
            nameEl.textContent = nameText;
            nameEl.setAttribute("data-text", nameText);
            nameEl.classList.add(`effect-${nameEffect}`);
          }
        }
        if (nguyenNameEl) {
          renderOrbitronToonElement(nguyenNameEl, nameText);
        }
        const renderGuildTag = (el, guild2) => {
          if (!el) return;
          if (!guild2?.tag || guild2.identity_enabled === false) {
            el.textContent = "";
            el.style.display = "none";
            return;
          }
          const nodes = [];
          if (guild2.identity_guild_id && guild2.badge) {
            const img = document.createElement("img");
            img.className = "nguyen-guild-badge-icon";
            img.width = 14;
            img.height = 14;
            img.alt = "";
            img.decoding = "async";
            const primarySrc = `https://cdn.discordapp.com/clan-badges/${guild2.identity_guild_id}/${guild2.badge}.png?size=64`;
            const fallbackSrc = `https://cdn.discordapp.com/guild-tag-badges/${guild2.identity_guild_id}/${guild2.badge}.png?size=64`;
            let triedFallback = false;
            img.addEventListener("error", () => {
              if (!triedFallback) {
                triedFallback = true;
                img.src = fallbackSrc;
              } else {
                img.remove();
              }
            });
            img.src = primarySrc;
            nodes.push(img);
          }
          const label = document.createElement("span");
          label.textContent = guild2.tag;
          nodes.push(label);
          el.replaceChildren(...nodes);
          el.title = `Discord Server Tag: ${guild2.tag}`;
          el.style.display = "inline-flex";
        };
        const guild = user.primary_guild || user.clan || null;
        renderGuildTag(nguyenTagEl, guild);
        renderGuildTag(discordGuildTagEl, guild);
        const avatarHash = user.avatar;
        const discordAvatarUrl = avatarHash ? `https://cdn.discordapp.com/avatars/${userId}/${avatarHash}.${avatarHash.startsWith("a_") ? "gif" : "png"}?size=256` : "https://cdn.discordapp.com/embed/avatars/0.png";
        if (avatarEl && avatarEl.src !== discordAvatarUrl) avatarEl.src = discordAvatarUrl;
        if (nguyenAvatarEl && nguyenAvatarEl.src !== discordAvatarUrl) nguyenAvatarEl.src = discordAvatarUrl;
        let discordAvatarFrameUrl = "";
        if (user.avatar_decoration_data?.asset) {
          discordAvatarFrameUrl = `https://cdn.discordapp.com/avatar-decoration-presets/${user.avatar_decoration_data.asset}.png?size=160&passthrough=true`;
        }
        if (discordAvatarFrameEl) {
          if (discordAvatarFrameUrl) {
            discordAvatarFrameEl.src = discordAvatarFrameUrl;
            discordAvatarFrameEl.style.display = "block";
          } else {
            discordAvatarFrameEl.style.display = "none";
          }
        }
        if (nguyenFrameEl) {
          if (discordAvatarFrameUrl) {
            nguyenFrameEl.src = discordAvatarFrameUrl;
            nguyenFrameEl.style.display = "block";
          } else {
            nguyenFrameEl.style.display = "none";
          }
        }
        if (card?.dataset.syncavatar === "true") {
          const mainAvatar = document.getElementById("mainAvatar");
          if (mainAvatar && mainAvatar.src !== discordAvatarUrl) mainAvatar.src = discordAvatarUrl;
          const mainAvatarFrame = document.querySelector(".avatar-wrapper .avatar-frame");
          if (mainAvatarFrame) {
            if (discordAvatarFrameUrl) {
              mainAvatarFrame.src = discordAvatarFrameUrl;
              mainAvatarFrame.style.display = "block";
            } else {
              mainAvatarFrame.style.display = "none";
            }
          }
          const bannerWrapper = document.getElementById("discordCardBanner");
          const bannerImg = document.getElementById("discordCardBannerImg");
          if (bannerWrapper && bannerImg) {
            fetchExtendedProfile().then((extData) => {
              const bannerHash = extData?.user?.banner;
              if (bannerHash) {
                const isGif = bannerHash.startsWith("a_");
                const nextSrc = `https://cdn.discordapp.com/banners/${userId}/${bannerHash}.${isGif ? "gif" : "png"}?size=1024`;
                if (bannerImg.src !== nextSrc) bannerImg.src = nextSrc;
                bannerWrapper.style.display = "block";
                card.classList.add("has-banner");
              } else {
                bannerWrapper.style.display = "none";
                card.classList.remove("has-banner");
              }
            }).catch(() => {
              bannerWrapper.style.display = "none";
              card.classList.remove("has-banner");
            });
          }
          const favicon = document.querySelector('link[rel="icon"]');
          if (favicon && favicon.href !== discordAvatarUrl) favicon.href = discordAvatarUrl;
        }
        const discordStatus = data.discord_status || "offline";
        if (statusEl) statusEl.className = `discord-status-indicator ${discordStatus}`;
        if (nguyenDotEl) nguyenDotEl.className = `nguyen-status-dot ${discordStatus}`;
        let customStatusHTML = "";
        let activeStatusText = "";
        const activities = data.activities || [];
        const customStatus = activities.find((a) => a.type === 4);
        if (customStatus) {
          const text = customStatus.state || "";
          const parsedText = renderWithTwemoji(text);
          if (customStatus.emoji) {
            if (customStatus.emoji.id) {
              const ext = customStatus.emoji.animated ? "gif" : "png";
              customStatusHTML = `<img src="https://cdn.discordapp.com/emojis/${customStatus.emoji.id}.${ext}?size=32" alt="${customStatus.emoji.name || ""}"> <span>${parsedText}</span>`;
            } else if (customStatus.emoji.name) {
              customStatusHTML = `<span>${renderWithTwemoji(customStatus.emoji.name)} ${parsedText}</span>`;
            } else {
              customStatusHTML = `<span>${parsedText}</span>`;
            }
          } else if (text) {
            customStatusHTML = `<span>${parsedText}</span>`;
          }
        }
        if (bubbleEl) {
          if (customStatusHTML) {
            bubbleEl.innerHTML = customStatusHTML;
            bubbleEl.style.display = "flex";
          } else {
            bubbleEl.style.display = "none";
          }
        }
        let selectedActivity;
        if (data.listening_to_spotify && data.spotify) {
          selectedActivity = {
            type: 2,
            name: "Spotify",
            details: data.spotify.song || "",
            state: `by ${data.spotify.artist || ""}`,
            assets: {
              large_image: data.spotify.album_art_url || "",
              large_text: data.spotify.album || ""
            },
            timestamps: data.spotify.timestamps,
            is_spotify: true
          };
        } else {
          const nonCustom = activities.filter((a) => a.type !== 4);
          for (const t of [0, 1, 2, 3, 5]) {
            selectedActivity = nonCustom.find((a) => a.type === t);
            if (selectedActivity) break;
          }
          if (!selectedActivity && nonCustom.length > 0) selectedActivity = nonCustom[0];
        }
        if (selectedActivity) {
          const actName = selectedActivity.name || "";
          if (selectedActivity.is_spotify || actName.toLowerCase() === "spotify") {
            activeStatusText = `Listening to ${selectedActivity.details || "Spotify"}`;
          } else if (selectedActivity.type === 0) activeStatusText = `Playing ${actName}`;
          else if (selectedActivity.type === 1) activeStatusText = `Streaming ${actName}`;
          else if (selectedActivity.type === 2) activeStatusText = `Listening to ${actName}`;
          else if (selectedActivity.type === 3) activeStatusText = `Watching ${actName}`;
          else if (selectedActivity.type === 5) activeStatusText = `Competing in ${actName}`;
          else activeStatusText = actName;
        } else if (customStatus?.state) {
          activeStatusText = customStatus.state;
        }
        if (bioEl) {
          if (activeStatusText) {
            bioEl.textContent = activeStatusText;
            bioEl.style.display = "block";
          } else {
            bioEl.style.display = "none";
          }
        }
        if (nguyenBioEl) {
          nguyenBioEl.textContent = activeStatusText || `@${user.username || "discord"}`;
        }
        if (discordActivityTimerInterval) {
          clearInterval(discordActivityTimerInterval);
          discordActivityTimerInterval = null;
        }
        if (selectedActivity && activitySection && card?.dataset.showactivity === "true") {
          const headerTextEl = document.getElementById("discordActivityHeaderText");
          const platformTagEl = document.getElementById("discordActivityPlatformTag");
          const platformIconEl = document.getElementById("discordActivityPlatformIcon");
          const actNameEl = document.getElementById("discordActivityName");
          const actDetailsEl = document.getElementById("discordActivityDetails");
          const actStateEl = document.getElementById("discordActivityState");
          const actExtraEl = document.getElementById("discordActivityExtra");
          const largeImgEl = document.getElementById("discordActivityLargeImg");
          const smallImgEl = document.getElementById("discordActivitySmallImg");
          const timeEl = document.getElementById("discordActivityTime");
          const timerSpan = document.getElementById("discordActivityTimer");
          const progressWrapper = document.getElementById("discordActivityProgressWrapper");
          const progressFill = document.getElementById("discordActivityProgressFill");
          const currentTimeEl = document.getElementById("discordActivityCurrentTime");
          const totalTimeEl = document.getElementById("discordActivityTotalTime");
          const actName = selectedActivity.name || "";
          const isSpotify = selectedActivity.is_spotify || actName.toLowerCase() === "spotify";
          const rawName = selectedActivity.name || nameText;
          const upperName = rawName.toUpperCase();
          const activityHeaderLabel = isSpotify ? "LISTENING TO SPOTIFY" : selectedActivity.type === 2 ? `LISTENING TO ${upperName}` : selectedActivity.type === 1 ? `STREAMING ${upperName}` : selectedActivity.type === 3 ? `WATCHING ${upperName}` : selectedActivity.type === 5 ? `COMPETING IN ${upperName}` : `PLAYING ${upperName}`;
          if (headerTextEl) headerTextEl.textContent = activityHeaderLabel;
          if (nguyenActHeader) nguyenActHeader.textContent = activityHeaderLabel;
          if (platformTagEl && platformIconEl) {
            const platform = selectedActivity.platform || "";
            if (platform === "meta_quest" || platform === "quest" || platform === "oculus") {
              platformIconEl.className = "fa-brands fa-meta";
              platformTagEl.title = "Meta Quest";
              platformTagEl.style.display = "inline-flex";
            } else if (platform === "ps5" || platform === "ps4" || platform === "playstation") {
              platformIconEl.className = "fa-brands fa-playstation";
              platformTagEl.title = "PlayStation";
              platformTagEl.style.display = "inline-flex";
            } else if (platform === "xbox") {
              platformIconEl.className = "fa-brands fa-xbox";
              platformTagEl.title = "Xbox";
              platformTagEl.style.display = "inline-flex";
            } else {
              platformTagEl.style.display = "none";
            }
          }
          const assets = selectedActivity.assets || {};
          const appId = selectedActivity.application_id || "";
          const mainTitleHtml = isSpotify ? renderWithTwemoji(selectedActivity.details || "Spotify") : renderWithTwemoji(selectedActivity.details || selectedActivity.name || "");
          const subDetailsHtml = isSpotify ? renderWithTwemoji(selectedActivity.state || "") : renderWithTwemoji(selectedActivity.details ? selectedActivity.state || "" : "");
          const extraLine = isSpotify ? assets.large_text ? `on ${assets.large_text}` : "" : assets.large_text || (!selectedActivity.details ? selectedActivity.state || "" : "");
          const subStateHtml = renderWithTwemoji(extraLine);
          if (actNameEl) actNameEl.innerHTML = mainTitleHtml;
          if (actDetailsEl) {
            actDetailsEl.innerHTML = subDetailsHtml;
            actDetailsEl.style.display = subDetailsHtml ? "block" : "none";
          }
          if (actStateEl) {
            actStateEl.innerHTML = subStateHtml;
            actStateEl.style.display = subStateHtml ? "block" : "none";
          }
          if (actExtraEl) actExtraEl.style.display = "none";
          if (nguyenActName) nguyenActName.innerHTML = mainTitleHtml;
          if (nguyenActDetails) {
            nguyenActDetails.innerHTML = subDetailsHtml;
            nguyenActDetails.style.display = subDetailsHtml ? "block" : "none";
          }
          if (nguyenActState) {
            nguyenActState.innerHTML = subStateHtml;
            nguyenActState.style.display = subStateHtml ? "block" : "none";
          }
          const largeUrl = resolveDiscordAssetUrl(assets.large_image, appId);
          [largeImgEl, nguyenActLargeImg].forEach((img) => {
            if (!img) return;
            if (largeUrl) {
              img.src = largeUrl;
              img.style.display = "block";
            } else {
              img.style.display = "none";
            }
          });
          const smallUrl = resolveDiscordAssetUrl(assets.small_image, appId);
          [smallImgEl, nguyenActSmallImg].forEach((img) => {
            if (!img) return;
            if (smallUrl) {
              img.src = smallUrl;
              img.style.display = "block";
            } else {
              img.style.display = "none";
            }
          });
          const hasStart = selectedActivity.timestamps?.start;
          const hasEnd = selectedActivity.timestamps?.end;
          const hasCreatedAt = selectedActivity.created_at;
          if (hasStart && hasEnd && progressWrapper && progressFill && currentTimeEl && totalTimeEl) {
            if (timeEl) timeEl.style.display = "none";
            progressWrapper.style.display = "flex";
            const start = hasStart;
            const end = hasEnd;
            const total = Math.max(1, end - start);
            const updateProgressBar = () => {
              const current = Math.max(0, Math.min(Date.now() - start, total));
              const percent = Math.min(100, Math.max(0, current / total * 100));
              progressFill.style.width = `${percent}%`;
              currentTimeEl.textContent = formatDuration(current);
              totalTimeEl.textContent = formatDuration(total);
            };
            updateProgressBar();
            discordActivityTimerInterval = setInterval(updateProgressBar, 1e3);
          } else if (timeEl && timerSpan && (hasStart || hasEnd || hasCreatedAt)) {
            if (progressWrapper) progressWrapper.style.display = "none";
            timeEl.style.display = "flex";
            const updateTimer = () => {
              const now = Date.now();
              if (hasEnd) {
                const rem = hasEnd - now;
                timerSpan.textContent = rem > 0 ? `${formatDuration(rem)} left` : "00:00 left";
              } else {
                const start = hasStart || hasCreatedAt || now;
                timerSpan.textContent = `${formatDuration(now - start)} elapsed`;
              }
            };
            updateTimer();
            discordActivityTimerInterval = setInterval(updateTimer, 1e3);
          } else {
            if (timeEl) timeEl.style.display = "none";
            if (progressWrapper) progressWrapper.style.display = "none";
          }
          activitySection.style.display = "flex";
          if (nguyenActivityEl) nguyenActivityEl.style.display = "block";
        } else {
          if (activitySection) activitySection.style.display = "none";
          if (nguyenActivityEl) nguyenActivityEl.style.display = "none";
        }
        if (card) card.style.display = "flex";
        initialRenderDone = true;
      }
      async function updateBadges(data) {
        const badgesContainer = document.getElementById("discordBadges");
        const nguyenBadgesContainer = document.getElementById("nguyenDiscordBadges");
        if (!badgesContainer && !nguyenBadgesContainer || !data.discord_user) return;
        const extProfile = await fetchExtendedProfile();
        const extBadges = extProfile && Array.isArray(extProfile.badges) ? extProfile.badges : [];
        const badgesHtml = [];
        if (extBadges.length > 0) {
          extBadges.forEach((b) => {
            badgesHtml.push(
              `<div class="discord-badge-wrapper" data-tooltip="${(b.description || "").replace(/"/g, "&quot;")}"><img src="https://cdn.discordapp.com/badge-icons/${b.icon}.png" alt="${b.description || "Badge"}" class="discord-badge-icon"></div>`
            );
          });
        }
        if (badgesHtml.length === 0) {
          const user = data.discord_user;
          const flags = user.public_flags || 0;
          const badgeMap = [
            { flag: 1 << 0, name: "Discord Staff", icon: "https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/staff.png" },
            { flag: 1 << 1, name: "Partnered Server Owner", icon: "https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/partner.png" },
            { flag: 1 << 2, name: "HypeSquad Events", icon: "https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/hypesquad_events.png" },
            { flag: 1 << 3, name: "Bug Hunter Level 1", icon: "https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/bug_hunter_level_1.png" },
            { flag: 1 << 6, name: "House Bravery", icon: "https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/hypesquad_bravery.png" },
            { flag: 1 << 7, name: "House Brilliance", icon: "https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/hypesquad_brilliance.png" },
            { flag: 1 << 8, name: "House Balance", icon: "https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/hypesquad_balance.png" },
            { flag: 1 << 9, name: "Early Supporter", icon: "https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/early_supporter.png" },
            { flag: 1 << 14, name: "Bug Hunter Level 2", icon: "https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/bug_hunter_level_2.png" },
            { flag: 1 << 17, name: "Early Verified Bot Developer", icon: "https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/early_verified_bot_developer.png" },
            { flag: 1 << 18, name: "Discord Certified Moderator", icon: "https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/discord_certified_moderator.png" },
            { flag: 1 << 22, name: "Active Developer", icon: "https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/active_developer.png" }
          ];
          badgeMap.forEach((b) => {
            if ((flags & b.flag) === b.flag) {
              badgesHtml.push(
                `<div class="discord-badge-wrapper" data-tooltip="${b.name.replace(/"/g, "&quot;")}"><img src="${b.icon}" alt="${b.name}" class="discord-badge-icon"></div>`
              );
            }
          });
          if (user.premium_since) {
            badgesHtml.push(
              `<div class="discord-badge-wrapper" data-tooltip="Nitro"><img src="https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/nitro.png" alt="Nitro" class="discord-badge-icon"></div>`
            );
          }
        }
        const markup = badgesHtml.join("");
        if (badgesContainer) badgesContainer.innerHTML = markup;
        if (nguyenBadgesContainer) nguyenBadgesContainer.innerHTML = markup;
      }
      function initLanyardWebSocket() {
        let socket = null;
        let heartbeatTimer = null;
        let reconnectTimer = null;
        function connect() {
          if (reconnectTimer) {
            clearTimeout(reconnectTimer);
            reconnectTimer = null;
          }
          try {
            socket = new WebSocket("wss://api.lanyard.rest/socket");
          } catch {
            return;
          }
          socket.onmessage = (event) => {
            try {
              const message = JSON.parse(event.data);
              if (message.op === 1) {
                const interval = message.d?.heartbeat_interval || 3e4;
                if (heartbeatTimer) clearInterval(heartbeatTimer);
                heartbeatTimer = setInterval(() => {
                  if (socket && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ op: 3 }));
                }, interval);
                socket?.send(JSON.stringify({ op: 2, d: { subscribe_to_id: userId } }));
              } else if (message.op === 0 && (message.t === "INIT_STATE" || message.t === "PRESENCE_UPDATE") && message.d) {
                renderPresence(message.d);
              }
            } catch {
            }
          };
          socket.onclose = () => {
            if (heartbeatTimer) {
              clearInterval(heartbeatTimer);
              heartbeatTimer = null;
            }
            if (!reconnectTimer && !document.hidden) reconnectTimer = setTimeout(connect, 5e3);
          };
          socket.onerror = () => socket?.close();
        }
        connect();
        document.addEventListener("visibilitychange", () => {
          if (!document.hidden && (!socket || socket.readyState === WebSocket.CLOSED)) connect();
        });
      }
      try {
        const res = await fetch(`https://api.lanyard.rest/v1/users/${userId}`);
        if (!res.ok) throw new Error("Failed to fetch Discord status");
        const json = await res.json();
        if (!json.success || !json.data) throw new Error("Invalid Lanyard data");
        renderPresence(json.data);
        void updateBadges(json.data);
        initLanyardWebSocket();
        return "complete";
      } catch {
        if (nameEl) nameEl.textContent = "Discord Status Unavailable";
        if (bioEl) bioEl.textContent = "User might not be in Lanyard server";
        card.style.display = "flex";
        return "skipped";
      }
    }
    function initAnalyticsTracking() {
      try {
        fetch("/api/analytics/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            event_type: "pageview",
            path: window.location.pathname,
            referrer: document.referrer || ""
          })
        }).catch(() => {
        });
        document.addEventListener("click", (e) => {
          const target = e.target;
          const link = target?.closest("a[href]");
          if (!link) return;
          const href = link.getAttribute("href");
          if (!href || href.startsWith("#") || href.startsWith("javascript:")) return;
          const trackName = link.dataset.trackName || link.getAttribute("title") || link.innerText.trim() || href;
          fetch("/api/analytics/track", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              event_type: "click",
              target: `${trackName} (${href})`,
              path: window.location.pathname,
              referrer: document.referrer || ""
            })
          }).catch(() => {
          });
        });
      } catch {
      }
    }
    function initUtilityBar() {
      const dtEl = document.getElementById("liveDateTime");
      const copyBtn = document.getElementById("copyProfileUrlBtn");
      const toastEl = document.getElementById("siteToast");
      function updateClock() {
        if (!dtEl) return;
        const now = /* @__PURE__ */ new Date();
        const dd = String(now.getDate()).padStart(2, "0");
        const mm = String(now.getMonth() + 1).padStart(2, "0");
        const yyyy = now.getFullYear();
        const hh = String(now.getHours()).padStart(2, "0");
        const mi = String(now.getMinutes()).padStart(2, "0");
        dtEl.textContent = `${dd}/${mm}/${yyyy} \xB7 ${hh}:${mi}`;
      }
      if (dtEl) {
        updateClock();
        setInterval(updateClock, 15e3);
      }
      function showSiteToast(msg) {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.classList.add("show");
        setTimeout(() => toastEl.classList.remove("show"), 2200);
      }
      if (copyBtn) {
        copyBtn.addEventListener("click", () => {
          navigator.clipboard.writeText(window.location.href).then(() => showSiteToast("\u0110\xE3 sao ch\xE9p li\xEAn k\u1EBFt!")).catch(() => showSiteToast("Kh\xF4ng th\u1EC3 sao ch\xE9p li\xEAn k\u1EBFt"));
        });
      }
      document.addEventListener("keydown", (e) => {
        const active = document.activeElement;
        if (active && ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName)) return;
        if (active?.getAttribute("role") === "slider") return;
        const overlay = document.getElementById("welcomeOverlay");
        if (overlay && !overlay.classList.contains("is-done") && !overlay.classList.contains("is-scattering")) {
          return;
        }
        if (e.code === "Space") {
          const playBtn = document.getElementById("musicToggle");
          if (playBtn) {
            e.preventDefault();
            playBtn.click();
          }
        } else if (e.code === "ArrowRight") {
          document.getElementById("musicNext")?.click();
        } else if (e.code === "ArrowLeft") {
          document.getElementById("musicPrev")?.click();
        }
      });
    }
    function initAboutMascot() {
      const btn = document.getElementById("nguyenMascotBtn");
      const video = document.getElementById("nguyenMascotVideo");
      const soundBadge = document.getElementById("nguyenMascotSound");
      const soundIcon = soundBadge?.querySelector("i");
      const stage = btn?.closest(".nguyen-about-stage");
      if (!btn || !video || !stage) return;
      const MASCOT_VOLUME = 0.05;
      const STORAGE_KEY = "nguyen_mascot_x_ratio";
      const PAD = 8;
      video.volume = MASCOT_VOLUME;
      video.muted = true;
      video.play().catch(() => {
      });
      const syncSoundState = () => {
        const unmuted = !video.muted;
        btn.classList.toggle("is-unmuted", unmuted);
        btn.setAttribute("aria-pressed", String(unmuted));
        btn.setAttribute("aria-label", unmuted ? "T\u1EAFt \xE2m thanh linh v\u1EADt" : "B\u1EADt \xE2m thanh linh v\u1EADt");
        btn.setAttribute(
          "title",
          unmuted ? "B\u1EA5m \u0111\u1EC3 t\u1EAFt \xE2m thanh \xB7 K\xE9o ngang \u0111\u1EC3 di chuy\u1EC3n" : "B\u1EA5m \u0111\u1EC3 b\u1EADt \xE2m thanh \xB7 K\xE9o ngang \u0111\u1EC3 di chuy\u1EC3n"
        );
        if (soundIcon) {
          soundIcon.className = unmuted ? "fa-solid fa-volume-high" : "fa-solid fa-volume-xmark";
        }
      };
      let currentRatio = null;
      const getBounds = () => {
        const stageW = stage.clientWidth;
        const btnW = btn.offsetWidth || 108;
        const minLeft = PAD;
        const maxLeft = Math.max(minLeft, stageW - btnW - PAD);
        return { minLeft, maxLeft };
      };
      const applyRatio = (ratio) => {
        const { minLeft, maxLeft } = getBounds();
        const clamped = Math.max(0, Math.min(1, ratio));
        const leftPx = minLeft + clamped * (maxLeft - minLeft);
        btn.style.left = `${leftPx}px`;
        btn.style.right = "auto";
        currentRatio = clamped;
      };
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw !== null) {
          const parsed = parseFloat(raw);
          if (!Number.isNaN(parsed)) {
            applyRatio(parsed);
          }
        }
      } catch {
      }
      window.addEventListener("resize", () => {
        if (currentRatio !== null) applyRatio(currentRatio);
      });
      let activePointerId = null;
      let startX = 0;
      let lastX = 0;
      let startLeft = 0;
      let moved = false;
      let suppressClick = false;
      let tiltResetTimer = null;
      btn.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        activePointerId = e.pointerId;
        startX = e.clientX;
        lastX = e.clientX;
        moved = false;
        const stageRect = stage.getBoundingClientRect();
        const btnRect = btn.getBoundingClientRect();
        startLeft = btnRect.left - stageRect.left;
        if (btn.setPointerCapture) {
          try {
            btn.setPointerCapture(e.pointerId);
          } catch {
          }
        }
      });
      btn.addEventListener("pointermove", (e) => {
        if (activePointerId === null || e.pointerId !== activePointerId) return;
        const dx = e.clientX - startX;
        if (!moved && Math.abs(dx) <= 5) return;
        if (!moved) {
          moved = true;
          btn.classList.add("is-dragging");
        }
        const { minLeft, maxLeft } = getBounds();
        const clampedLeft = Math.max(minLeft, Math.min(maxLeft, startLeft + dx));
        btn.style.left = `${clampedLeft}px`;
        btn.style.right = "auto";
        const span = maxLeft - minLeft;
        currentRatio = span > 0 ? (clampedLeft - minLeft) / span : 1;
        const vel = Math.max(-7, Math.min(7, (e.clientX - lastX) * 0.45));
        lastX = e.clientX;
        btn.style.setProperty("--mascot-tilt", `${vel.toFixed(2)}deg`);
        if (tiltResetTimer) clearTimeout(tiltResetTimer);
        tiltResetTimer = setTimeout(() => {
          btn.style.setProperty("--mascot-tilt", "0deg");
        }, 90);
      });
      const endDrag = (e) => {
        if (activePointerId === null || e.pointerId !== activePointerId) return;
        activePointerId = null;
        if (btn.releasePointerCapture) {
          try {
            btn.releasePointerCapture(e.pointerId);
          } catch {
          }
        }
        if (tiltResetTimer) {
          clearTimeout(tiltResetTimer);
          tiltResetTimer = null;
        }
        btn.style.setProperty("--mascot-tilt", "0deg");
        btn.classList.remove("is-dragging");
        if (moved) {
          suppressClick = true;
          setTimeout(() => {
            suppressClick = false;
          }, 0);
          if (currentRatio !== null) {
            try {
              localStorage.setItem(STORAGE_KEY, String(currentRatio));
            } catch {
            }
          }
        }
      };
      btn.addEventListener("pointerup", endDrag);
      btn.addEventListener("pointercancel", endDrag);
      let popTimer = null;
      btn.addEventListener("click", () => {
        if (suppressClick) {
          suppressClick = false;
          return;
        }
        const nextUnmuted = video.muted;
        video.muted = !nextUnmuted;
        if (nextUnmuted) {
          video.volume = MASCOT_VOLUME;
          video.play().catch(() => {
          });
        }
        syncSoundState();
        btn.classList.add("is-pop");
        if (popTimer) clearTimeout(popTimer);
        popTimer = setTimeout(() => btn.classList.remove("is-pop"), 180);
      });
      syncSoundState();
    }
    document.addEventListener("DOMContentLoaded", () => {
      if ("scrollRestoration" in history) history.scrollRestoration = "manual";
      window.scrollTo(0, 0);
      const layout = document.body.dataset.layout === "classic" ? "classic" : "nguyen";
      document.documentElement.classList.toggle("layout-nguyen", layout === "nguyen");
      initAnalyticsTracking();
      aiBuildCtrl = initSwarmCursorsEffect();
      initUtilityBar();
      initNguyenWidgets();
      initAboutMascot();
      if (profile.effects?.particles || profile.background?.particles) {
        initParticles();
      }
      initMusicPlayer();
      initScrollAnimations();
      initGlowEffect();
      initNameEffect();
      initBioEffect();
      initTitleEffect();
      void initDiscordStatus();
      initWelcomeGate();
    });
    window.addEventListener("pageshow", () => {
      if (document.body.classList.contains("awaiting-enter")) {
        window.scrollTo(0, 0);
        window.dispatchEvent(new Event("scroll"));
      }
    });
  })();
})();
