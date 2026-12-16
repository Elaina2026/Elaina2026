/*
 * Swarm Cursors Effect Engine (TypeScript port of DhvanilPatel/swarm-cursors)
 * Flow:
 *  Act 1 (Welcome): Pure white (#FFFFFF) canvas -> AI opens Background Picker ->
 *    selects Obsidian Dark -> draws red center guides & crosshair Scythe frame ->
 *    reveals Welcome ASCII Gate & types enter cue -> cursors orbit in Boids physics.
 *  Act 2 (Website / Replay): Pure white (#FFFFFF) canvas -> AI opens Background Picker ->
 *    selects Live Video -> builds full document strictly top-to-bottom (Hero ->
 *    smooth auto-scroll tour -> Bento) with Figma rulers, guides, badges & dupes ->
 *    releases cursors cleanly into live interactive site.
 */

export interface SwarmBuildController {
  runWelcomePhase: () => void;
  runHeroBuildPhase: () => void;
  runBentoEncorePhase: () => void;
  skip: () => void;
}

interface ModelAgent {
  name: string;
  color: string;
  ink: string;
}

const MODEL_AGENTS: readonly ModelAgent[] = [
  { name: 'Claude Fable 5.2', color: '#F24E1E', ink: '#ffffff' },
  { name: 'GPT-6.3 Astra', color: '#0ACF83', ink: '#061b12' },
  { name: 'Gemini 4 Carbon', color: '#1ABCFE', ink: '#061822' },
  { name: 'Claude Opus 5.5', color: '#FF7262', ink: '#1a0907' },
  { name: 'Grok 4.7', color: '#FFC700', ink: '#171200' },
  { name: 'DeepSeek V4 Pro', color: '#A259FF', ink: '#ffffff' },
  { name: 'GPT-6.2 Sol', color: '#14AE5C', ink: '#ffffff' },
  { name: 'Gemini 4 Neon', color: '#0D99FF', ink: '#ffffff' },
  { name: 'Claude Sonnet 5.5', color: '#FF8A00', ink: '#170c00' },
  { name: 'Qwen4-Max', color: '#9747FF', ink: '#ffffff' },
  { name: 'Mistral Large 4', color: '#E8467C', ink: '#ffffff' },
  { name: 'DeepSeek V4.1 Flash', color: '#00B5CE', ink: '#041a1e' },
  { name: 'Gemini 3.8 Flash', color: '#38BDF8', ink: '#061822' },
  { name: 'Llama 4 Maverick', color: '#6366F1', ink: '#ffffff' },
  { name: 'GPT-6.1 Terra', color: '#34D399', ink: '#051c14' },
  { name: 'Claude Haiku 5.5', color: '#FB923C', ink: '#1a0d04' }
];

type CursorShape = 'arrow' | 'dup' | 'pen' | 'pen-add' | 'cross' | 'ibeam' | 'ew' | 'ns';
type BgPreset = 'white' | 'aurora' | 'sunset' | 'nebula' | 'sakura' | 'obsidian' | 'user-live';
type CanvasBgMode = 'white' | 'aurora' | 'sunset' | 'nebula' | 'sakura' | 'dark' | 'scrim' | 'none';

interface BgPresetDef {
  id: BgPreset;
  name: string;
  sub: string;
  badge?: string;
}

const BG_PRESETS: readonly BgPresetDef[] = [
  { id: 'white', name: 'Blank White', sub: '#FFFFFF Dot Grid' },
  { id: 'aurora', name: 'Northern Aurora', sub: 'Emerald · Cyan Mesh' },
  { id: 'sunset', name: 'Tokyo Dusk', sub: 'Coral · Violet Glow' },
  { id: 'nebula', name: 'Cosmic Nebula', sub: 'Indigo Starfield' },
  { id: 'sakura', name: 'Midnight Sakura', sub: 'Velvet Rose Mist' },
  { id: 'obsidian', name: 'Obsidian Void', sub: '#090A0B Gate Void' },
  { id: 'user-live', name: 'Your Background', sub: 'Custom Theme', badge: 'YOUR BG' }
];

const BLUE = '#0D99FF';
const RED = '#F24822';
const RULER = 20;
const MAX_ITEMS = 700;
const SVGNS = 'http://www.w3.org/2000/svg';

const ARROW_D =
  'M4.6 3.9 C4.2 3.1 4.9 2.4 5.7 2.8 L20.6 9.4 C21.5 9.8 21.4 11.1 20.4 11.3 L13.9 12.9 C13.4 13 13 13.4 12.9 13.9 L11.3 20.4 C11.1 21.4 9.8 21.5 9.4 20.6 Z';

const HOT: Record<CursorShape, readonly [number, number]> = {
  arrow: [5, 3.5],
  dup: [5, 3.5],
  pen: [3, 3],
  'pen-add': [3, 3],
  cross: [12, 12],
  ibeam: [12, 12],
  ew: [12, 12],
  ns: [12, 12]
};

const rand = (a: number, b: number): number => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number): number => 1 - Math.pow(1 - t, 3);
const f1 = (n: number): number => Math.round(n * 10) / 10;

function cursorSVG(shape: CursorShape, c: string): string {
  const st = 'stroke="#fff" stroke-width="1.5" stroke-linejoin="round"';
  switch (shape) {
    case 'arrow':
      return `<path d="${ARROW_D}" fill="${c}" ${st}/>`;
    case 'dup':
      return (
        `<path d="${ARROW_D}" transform="translate(4 3.5)" fill="#fff" stroke="${c}" stroke-width="1.3" stroke-linejoin="round"/>` +
        `<path d="${ARROW_D}" fill="${c}" ${st}/>`
      );
    case 'pen':
    case 'pen-add': {
      let s =
        `<path d="M17.4 10.6 L20.6 13.8 L13.8 20.6 L10.6 17.4 Z" fill="${c}" ${st}/>` +
        `<path d="M3 3 L13.1 6.3 L17.4 10.6 L10.6 17.4 L6.3 13.1 Z" fill="${c}" ${st}/>` +
        `<path d="M3.6 3.6 L8.9 8.9" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>` +
        `<circle cx="10.2" cy="10.2" r="1.75" fill="none" stroke="#fff" stroke-width="1.2"/>`;
      if (shape === 'pen-add') {
        s +=
          `<g stroke-linecap="round"><path d="M23 19.5 V26.5 M19.5 23 H26.5" stroke="#fff" stroke-width="3.4"/>` +
          `<path d="M23 19.5 V26.5 M19.5 23 H26.5" stroke="#1E1E1E" stroke-width="1.3"/></g>`;
      }
      return s;
    }
    case 'cross':
      return (
        `<g stroke-linecap="round"><path d="M12 3.5 V20.5 M3.5 12 H20.5" stroke="#fff" stroke-width="3.6"/>` +
        `<path d="M12 3.5 V20.5 M3.5 12 H20.5" stroke="${c}" stroke-width="1.5"/></g>`
      );
    case 'ibeam': {
      const d =
        'M8.5 4.5 H10.5 Q12 4.5 12 6 Q12 4.5 13.5 4.5 H15.5 M12 6 V18 M8.5 19.5 H10.5 Q12 19.5 12 18 Q12 19.5 13.5 19.5 H15.5';
      return (
        `<g fill="none" stroke-linecap="round"><path d="${d}" stroke="#fff" stroke-width="3.6"/>` +
        `<path d="${d}" stroke="${c}" stroke-width="1.5"/></g>`
      );
    }
    case 'ew':
    case 'ns':
      return `<path d="M2.5 12 L7 7.5 V10.4 H17 V7.5 L21.5 12 L17 16.5 V13.6 H7 V16.5 Z"${
        shape === 'ns' ? ' transform="rotate(90 12 12)"' : ''
      } fill="${c}" ${st}/>`;
  }
}

const IMG_ICON =
  '<svg class="ph" viewBox="0 0 24 24" fill="none" stroke="#8A8A8A" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M4 18 L10 13 L14 16 L17 13.5 L21 17"/></svg>';

// ------------------------------------------------------------------ capture

const SKIP_TAGS = new Set([
  'script',
  'style',
  'noscript',
  'template',
  'head',
  'meta',
  'link',
  'title',
  'base',
  'datalist',
  'area',
  'map',
  'source',
  'track',
  'param',
  'swarm-rebuild'
]);
const DROP_IN_CLONE = new Set(['script', 'style', 'noscript', 'template', 'iframe', 'object', 'embed', 'link', 'meta']);
const REPLACED = new Set(['img', 'svg', 'video', 'canvas', 'iframe', 'embed', 'object', 'picture']);
const FORMS = new Set(['input', 'textarea', 'select']);
const ATOMIC = new Set(['img', 'svg', 'video', 'canvas', 'input', 'select', 'textarea', 'iframe', 'picture', 'button']);

const TEXT_PROPS = [
  'color',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'font-variant',
  'font-stretch',
  'font-feature-settings',
  'font-kerning',
  'line-height',
  'letter-spacing',
  'word-spacing',
  'text-transform',
  'text-align',
  'text-indent',
  'text-decoration-line',
  'text-decoration-color',
  'text-decoration-style',
  'text-shadow',
  'white-space',
  'overflow-wrap',
  'word-break',
  '-webkit-text-fill-color',
  '-webkit-text-stroke-width',
  '-webkit-text-stroke-color',
  'text-rendering',
  '-webkit-font-smoothing',
  'list-style-type',
  'list-style-position'
];

const BOX_PROPS = [
  'display',
  'box-sizing',
  'width',
  'height',
  'min-width',
  'min-height',
  'max-width',
  'max-height',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-top-style',
  'border-right-style',
  'border-bottom-style',
  'border-left-style',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-right-radius',
  'border-bottom-left-radius',
  'background-color',
  'background-image',
  'background-size',
  'background-position',
  'background-repeat',
  'background-clip',
  '-webkit-background-clip',
  'box-shadow',
  'opacity',
  'vertical-align',
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'flex-direction',
  'flex-wrap',
  'align-items',
  'justify-content',
  'gap',
  'flex-grow',
  'flex-shrink',
  'flex-basis',
  'align-self',
  'object-fit',
  'object-position',
  'overflow-x',
  'overflow-y',
  'text-overflow',
  '-webkit-line-clamp',
  '-webkit-box-orient',
  'visibility',
  'transform',
  'filter',
  'fill',
  'stroke',
  'clip-path',
  'mix-blend-mode',
  '-webkit-mask-image',
  '-webkit-mask-size',
  '-webkit-mask-position',
  '-webkit-mask-repeat'
];

const ELEM_PROPS = [...TEXT_PROPS, ...BOX_PROPS];

const SVG_PROPS = [
  'fill',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-miterlimit',
  'fill-opacity',
  'stroke-opacity',
  'fill-rule',
  'clip-rule',
  'opacity',
  'color',
  'stop-color',
  'stop-opacity',
  'display',
  'visibility',
  'font-family',
  'font-size',
  'font-weight',
  'text-anchor',
  'dominant-baseline',
  'letter-spacing',
  'mix-blend-mode',
  'filter'
];

const SVG_OUTER_PROPS = [
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'vertical-align',
  'display',
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'transform',
  'transform-origin',
  'flex-shrink',
  'flex-grow',
  'align-self',
  'order',
  'overflow'
];

const RECT_PROPS = [
  'background-color',
  'background-image',
  'background-size',
  'background-position',
  'background-repeat',
  'background-origin',
  'background-clip',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-top-style',
  'border-right-style',
  'border-bottom-style',
  'border-left-style',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-right-radius',
  'border-bottom-left-radius',
  'box-shadow',
  'backdrop-filter',
  '-webkit-backdrop-filter',
  'filter',
  'clip-path',
  '-webkit-mask-image',
  '-webkit-mask-size',
  '-webkit-mask-position',
  '-webkit-mask-repeat'
];

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ClipBox {
  l: number;
  t: number;
  r: number;
  b: number;
}

interface Pt {
  x: number;
  y: number;
}

interface TextUnit {
  t?: Text;
  s?: string;
  e?: Element;
  len: number;
  box: HTMLElement | null;
  on?: boolean;
}

interface Guide {
  axis: 'x' | 'y';
  layer: 'world' | 'over';
  pos: number;
  cur: number;
  op: number;
  flash: number;
  dragging: boolean;
  vis: boolean;
  shownAt: number | null;
  task: SwarmTask;
  deps: SwarmTask[];
}

interface DupGroup {
  id: number;
  master: DomNode;
  copies: DomNode[];
  src: { items: SwarmItem[]; box: Box };
  dst: Array<{ items: SwarmItem[]; box: Box; task: SwarmTask }>;
}

interface SwarmItem {
  id: number;
  kind: 'rect' | 'image' | 'text' | 'line';
  layer: 'world' | 'over';
  x: number;
  y: number;
  w: number;
  h: number;
  v: number;
  rv: number;
  vis: boolean;
  done: boolean;
  dx: number;
  dy: number;
  scale: number;
  mode: 'own' | 'master';
  key: number;
  op: number;
  blend: string;
  clip: ClipBox | null;
  parentBox: SwarmItem | null;
  sig: string;
  big?: boolean;
  styled?: boolean;
  draw?: { w: number; h: number } | null;
  settle?: boolean;
  node?: HTMLDivElement;

  // rect
  css?: string;
  radius?: string;

  // image
  media?: Element;
  frame?: string;
  shadow?: string;
  bg?: string;
  transparentPh?: boolean;

  // text
  tb?: Box;
  full?: HTMLElement;
  live?: HTMLElement;
  units?: TextUnit[];
  seq?: string;
  total?: number;
  shown?: number;
  rshown?: number;
  fs?: number;
  lh?: number;
  align?: string;
  text?: string;
  editing?: boolean;
  selAll?: boolean;
  caret?: HTMLSpanElement;
  lastRevealNode?: Node | null;
  masterClone?: HTMLElement;

  // line
  pts?: Pt[];
  stroke?: string;
  sw?: number;
  dash?: string | null;
  placed?: number;
  shut?: boolean;
  edit?: boolean;
  owner?: Cursor | null;

  // linking & dup
  copyOf?: SwarmItem;
  twinOf?: SwarmItem;
  twinVer?: number;
  group?: DupGroup;
  task?: SwarmTask;
  dupTask?: SwarmTask;
  editTask?: SwarmTask;
  final?: SwarmTask[];
}

type TaskSpec =
  | { type: 'rect'; it: SwarmItem }
  | { type: 'image'; it: SwarmItem }
  | { type: 'line'; it: SwarmItem }
  | { type: 'text'; it: SwarmItem; snap?: Guide; snapDx?: number; grow?: boolean }
  | { type: 'guide'; g: Guide }
  | { type: 'dup'; g: DupGroup; k: number }
  | { type: 'edit'; it: SwarmItem }
  | { type: 'swap'; it: SwarmItem }
  | { type: 'restyle'; it: SwarmItem };

interface SwarmTask {
  id: number;
  y: number;
  gate: number;
  layer: 'world' | 'over';
  spec: TaskSpec;
  deps: SwarmTask[];
  state: 'wait' | 'active' | 'done';
  doneAt: number;
}

interface DomNode {
  el: Element;
  tag: string;
  cls: string;
  layer: 'world' | 'over';
  start: number;
  end: number;
  kids: DomNode[];
  box: Box;
}

interface DocumentModel {
  items: SwarmItem[];
  tasks: SwarmTask[];
  groups: DupGroup[];
  guides: Guide[];
  docW: number;
  docH: number;
}

interface OverlayBoxItem {
  t: 'box';
  b: Box;
  color?: 'red' | 'blue';
  handles?: boolean;
  badge?: string;
  rulerLines?: boolean;
  underline?: Box;
}

interface OverlayMeasureItem {
  t: 'measure';
  a: Pt;
  b: Pt;
  label: string;
}

type OverlayEntry = OverlayBoxItem | OverlayMeasureItem;

interface Cursor {
  id: number;
  x: number;
  y: number;
  home: boolean;
  sticky: boolean;
  name: string;
  color: string;
  ink: string;
  shape: CursorShape;
  press: number;
  task: SwarmTask | null;
  gen: Generator<undefined, void, number> | null;
  ov: (() => OverlayEntry[]) | null;
  idleFor: number;
  leaving: boolean;
  worked: boolean;
  vx: number;
  vy: number;
  angle: number;
  speed: number;
  force: number;
  spin: number;
  curl: number;
  orbit: number;
  follow: boolean;
}

interface SnapshotCursor {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  sticky: boolean;
}

function alphaOf(c: string): number {
  if (!c || c === 'transparent') return 0;
  const slash = c.match(/\/\s*([\d.]+%?)\s*\)/);
  if (slash) return slash[1].endsWith('%') ? parseFloat(slash[1]) / 100 : parseFloat(slash[1]);
  const m = c.match(/^rgba\(([^)]+)\)/);
  if (m) {
    const p = m[1].split(',');
    return p.length >= 4 ? parseFloat(p[3]) : 1;
  }
  return 1;
}

function intersect(a: ClipBox | null, b: ClipBox | null): ClipBox | null {
  if (!a || !b) return null;
  const l = Math.max(a.l, b.l);
  const t = Math.max(a.t, b.t);
  const r = Math.min(a.r, b.r);
  const bt = Math.min(a.b, b.b);
  return r > l && bt > t ? { l, t, r, b: bt } : null;
}

const ltrb = (r: DOMRect): ClipBox => ({ l: r.left, t: r.top, r: r.right, b: r.bottom });

function bump(it: SwarmItem): void {
  it.v += 1;
}

function styleString(cs: CSSStyleDeclaration, props: readonly string[]): string {
  let s = '';
  for (const p of props) {
    const v = cs.getPropertyValue(p);
    if (v !== '') s += `${p}:${v};`;
  }
  return s;
}

function lhPx(cs: CSSStyleDeclaration): number {
  const v = parseFloat(cs.lineHeight);
  return Number.isNaN(v) ? (parseFloat(cs.fontSize) || 16) * 1.2 : v;
}

function kidsOf(el: Element): Node[] {
  if (el.shadowRoot) return [...el.shadowRoot.childNodes];
  if (el.localName === 'slot') {
    const assigned = (el as HTMLSlotElement).assignedNodes({ flatten: true });
    return assigned.length ? assigned : [...el.childNodes];
  }
  return [...el.childNodes];
}

function boxyStyle(st: CSSStyleDeclaration): boolean {
  if (alphaOf(st.backgroundColor) > 0.02) return true;
  if (st.backgroundImage && st.backgroundImage !== 'none') return true;
  if (st.boxShadow && st.boxShadow !== 'none') return true;
  const sides = ['Top', 'Right', 'Bottom', 'Left'] as const;
  for (const s of sides) {
    const bw = parseFloat(st.getPropertyValue(`border-${s.toLowerCase()}-width`)) || 0;
    const bs = st.getPropertyValue(`border-${s.toLowerCase()}-style`);
    const bc = st.getPropertyValue(`border-${s.toLowerCase()}-color`);
    if (bw > 0 && bs !== 'none' && alphaOf(bc) > 0.02) return true;
  }
  return false;
}

function sameColor(a: string, b: string): boolean {
  return (a || '').replace(/\s/g, '') === (b || '').replace(/\s/g, '');
}

let inertDoc: Document | null = null;
const inert = (): Document => inertDoc || (inertDoc = document.implementation.createHTMLDocument(''));

function imgSrc(img: HTMLImageElement): string {
  let s = img.currentSrc || img.src || '';
  const lazy = img.getAttribute('data-src') || img.getAttribute('data-lazy-src') || img.getAttribute('data-original');
  if (lazy && (!s || s.startsWith('data:') || !img.complete || !img.naturalWidth)) {
    try {
      s = new URL(lazy, location.href).href;
    } catch {
      /* keep s */
    }
  }
  return s;
}

function videoPoster(el: HTMLVideoElement): string {
  const attr = el.getAttribute('poster');
  if (attr) return attr;
  if (el.poster) return el.poster;
  if (el.id === 'nguyenMascotVideo') return '/media/mascot-elaina-poster.png';
  if (el.videoWidth > 0 && el.videoHeight > 0) {
    try {
      const c = document.createElement('canvas');
      c.width = el.videoWidth;
      c.height = el.videoHeight;
      const g = c.getContext('2d');
      if (g) {
        g.drawImage(el, 0, 0);
        return c.toDataURL('image/png');
      }
    } catch {
      /* tainted or empty */
    }
  }
  return '';
}

function canvasPixels(el: HTMLCanvasElement): string | null {
  try {
    const probe = document.createElement('canvas');
    probe.width = 12;
    probe.height = 12;
    const g = probe.getContext('2d');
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

function hasPseudoText(el: Element): boolean {
  for (const which of ['::before', '::after'] as const) {
    const ps = getComputedStyle(el, which);
    if (ps.display === 'none' || ps.visibility !== 'visible') continue;
    const str = ps.content.match(/^"((?:[^"\\]|\\.)*)"/);
    if (str && str[1].replace(/\\(.)/g, '$1').trim().length > 0) return true;
  }
  return false;
}

function pseudoClone(src: Element, which: '::before' | '::after'): HTMLSpanElement | null {
  const ps = getComputedStyle(src, which);
  const c = ps.content;
  if (!c || c === 'none' || c === 'normal' || ps.display === 'none') return null;
  const sp = document.createElement('span');
  const str = c.match(/^"((?:[^"\\]|\\.)*)"/);
  if (str) {
    sp.textContent = str[1].replace(/\\(.)/g, '$1');
  } else if (/^url\(/.test(c)) {
    const u = c.match(/^url\(\s*["']?([^"')]+)["']?\s*\)/);
    if (u) {
      const im = document.createElement('img');
      im.src = u[1];
      im.setAttribute('style', 'display:inline-block;vertical-align:middle;');
      sp.appendChild(im);
    }
  }
  sp.setAttribute('style', styleString(ps, ELEM_PROPS));
  if (str) {
    sp.style.width = 'auto';
    sp.style.height = 'auto';
    sp.style.position = 'static';
  }
  return sp;
}

function addPseudos(src: Element, dst: Element): void {
  const b = pseudoClone(src, '::before');
  if (b) dst.insertBefore(b, dst.firstChild);
  const a = pseudoClone(src, '::after');
  if (a) dst.appendChild(a);
}

function fixSvgRefs(dst: Element): void {
  for (const u of [...dst.querySelectorAll('use')]) {
    const href = u.getAttribute('href') || u.getAttribute('xlink:href');
    if (!href || href[0] !== '#') continue;
    const ref = document.getElementById(href.slice(1));
    if (!ref) continue;
    const isSym = ref.localName === 'symbol';
    const g = document.createElementNS(SVGNS, isSym ? 'svg' : 'g');
    if (isSym) {
      for (const at of ['viewBox', 'preserveAspectRatio']) {
        const val = ref.getAttribute(at);
        if (val) g.setAttribute(at, val);
      }
      g.setAttribute('width', u.getAttribute('width') || '100%');
      g.setAttribute('height', u.getAttribute('height') || '100%');
      g.setAttribute('x', u.getAttribute('x') || '0');
      g.setAttribute('y', u.getAttribute('y') || '0');
      g.setAttribute('overflow', 'visible');
    } else if (u.getAttribute('x') || u.getAttribute('y')) {
      g.setAttribute('transform', `translate(${u.getAttribute('x') || 0} ${u.getAttribute('y') || 0})`);
    }
    const us = u.getAttribute('style');
    if (us) g.setAttribute('style', us);
    for (const ch of [...ref.childNodes]) {
      if (ch.nodeType !== 1) g.appendChild(ch.cloneNode(true));
      else g.appendChild(cloneStyled(ch as Element));
    }
    u.replaceWith(g);
  }
  const html = dst.outerHTML;
  const ids = new Set<string>();
  html.replace(/url\(\s*["']?#([^"')\s]+)["']?\s*\)/g, (_, id: string) => {
    ids.add(id);
    return _;
  });
  if (!ids.size) return;
  let defs: Element | null = null;
  for (const id of ids) {
    if (dst.querySelector(`[id="${CSS.escape(id)}"]`)) continue;
    const ref = document.getElementById(id);
    if (!ref) continue;
    if (!defs) {
      defs = document.createElementNS(SVGNS, 'defs');
      dst.insertBefore(defs, dst.firstChild);
    }
    defs.appendChild(ref.cloneNode(true));
  }
}

function prepClone(src: Element, dst: Element): Element | null {
  const tag = src.localName;
  if (DROP_IN_CLONE.has(tag)) {
    dst.remove();
    return null;
  }
  const cs = getComputedStyle(src);
  if (cs.display === 'none') {
    dst.remove();
    return null;
  }
  const isSvg = src instanceof SVGElement;
  let st = styleString(cs, isSvg ? SVG_PROPS : ELEM_PROPS);
  if (isSvg && tag === 'svg' && !src.ownerSVGElement) {
    const r = src.getBoundingClientRect();
    dst.setAttribute('width', String(src.clientWidth || r.width));
    dst.setAttribute('height', String(src.clientHeight || r.height));
    st += styleString(cs, SVG_OUTER_PROPS);
  }
  dst.setAttribute('style', st);
  for (const a of [...dst.attributes]) {
    const n = a.name;
    if (n.startsWith('on') || n === 'contenteditable' || n === 'tabindex' || n === 'autofocus' || n === 'srcset' || n === 'sizes' || n === 'loading') {
      dst.removeAttribute(n);
    }
  }
  if (tag === 'img') {
    const im = dst as HTMLImageElement;
    im.setAttribute('src', imgSrc(src as HTMLImageElement));
    im.setAttribute('decoding', 'async');
  }
  if (tag === 'svg') fixSvgRefs(dst);
  if (tag === 'audio') {
    dst.remove();
    return null;
  }
  if (tag === 'video' || tag === 'canvas' || (!isSvg && tag.includes('-'))) {
    let rep: HTMLElement;
    if (tag === 'video') {
      const poster = videoPoster(src as HTMLVideoElement);
      if (poster) {
        const img = document.createElement('img');
        img.setAttribute('src', poster);
        rep = img;
      } else {
        rep = document.createElement('span');
        st += 'background:#1b1b1f;';
      }
    } else if (tag === 'canvas') {
      const url = canvasPixels(src as HTMLCanvasElement);
      if (url) {
        const img = document.createElement('img');
        img.setAttribute('src', url);
        rep = img;
      } else {
        rep = document.createElement('span');
        st += 'background:#1b1b1f;';
      }
    } else {
      rep = document.createElement('span');
      while (dst.firstChild) rep.appendChild(dst.firstChild);
    }
    rep.setAttribute('style', st);
    if (dst.parentNode) dst.replaceWith(rep);
    dst = rep;
  }
  if (!isSvg && !REPLACED.has(tag) && !FORMS.has(tag) && tag !== 'img') {
    addPseudos(src, dst);
  }
  return dst;
}

function cloneStyled(src: Element): Element {
  const dst = inert().importNode(src, true) as Element;
  const a = [...src.querySelectorAll('*')];
  const b = [...dst.querySelectorAll('*')];
  const root = prepClone(src, dst) || document.createElement('span');
  for (let i = 0; i < a.length && i < b.length; i++) {
    prepClone(a[i], b[i]);
  }
  return root;
}

function cloneDescendantsStyled(src: Element, dst: Element): void {
  const a = src.querySelectorAll('*');
  const b = dst.querySelectorAll('*');
  for (let i = 0; i < a.length && i < b.length; i++) {
    prepClone(a[i], b[i]);
  }
}

function shouldSkipEl(el: Element): boolean {
  const tag = el.localName;
  if (SKIP_TAGS.has(tag)) return true;
  const id = el.id;
  if (id === 'bgContainer' || id === 'welcomeOverlay' || id === 'particleCanvas' || id === 'siteToast' || id === 'swarmRebuildHost') {
    return true;
  }
  if (el.hasAttribute('data-swarm-rebuild')) return true;
  if (el.classList.contains('background-container') || el.classList.contains('particle-canvas')) return true;
  return false;
}

function captureFullDocumentModel(): DocumentModel {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const sx = window.scrollX;
  const sy = window.scrollY;
  const html = document.documentElement;
  const body = document.body;
  const docW = Math.max(html.scrollWidth, vw);
  const bentoEl = document.getElementById('nguyenBento');
  const bentoBottom = bentoEl ? Math.ceil(bentoEl.getBoundingClientRect().bottom + sy) : 0;
  const docH = Math.max(html.scrollHeight, body ? body.scrollHeight : 0, bentoBottom, vh);

  const items: SwarmItem[] = [];
  const roots: DomNode[] = [];
  let order = 0;

  const csCache = new Map<Element, CSSStyleDeclaration>();
  const css = (el: Element): CSSStyleDeclaration => {
    let c = csCache.get(el);
    if (!c) {
      c = getComputedStyle(el);
      csCache.set(el, c);
    }
    return c;
  };
  const inlineCache = new Map<Element, boolean>();
  const fullWorldClip: ClipBox = { l: -16, t: -16, r: docW + 16, b: docH + 16 };
  const viewClip: ClipBox = { l: 0, t: 0, r: vw, b: vh };

  const hs = css(html);
  const pageBgColor = alphaOf(hs.backgroundColor) > 0.01 ? hs.backgroundColor : 'rgb(5, 6, 8)';

  const conv = (r: DOMRect, layer: 'world' | 'over'): Box =>
    layer === 'world' ? { x: r.left + sx, y: r.top + sy, w: r.width, h: r.height } : { x: r.left, y: r.top, w: r.width, h: r.height };

  const convClip = (c: ClipBox, layer: 'world' | 'over'): ClipBox =>
    layer === 'world' ? { l: c.l + sx, t: c.t + sy, r: c.r + sx, b: c.b + sy } : { ...c };

  const clipFor = (r: DOMRect, clip: ClipBox, layer: 'world' | 'over'): ClipBox | null => {
    if (r.left >= clip.l - 0.5 && r.top >= clip.t - 0.5 && r.right <= clip.r + 0.5 && r.bottom <= clip.b + 0.5) return null;
    return convClip(clip, layer);
  };

  const inBounds = (b: Box, layer: 'world' | 'over'): boolean =>
    b.w >= 1 &&
    b.h >= 1 &&
    (layer === 'world'
      ? b.x + b.w > -16 && b.x < docW + 16 && b.y + b.h > -16 && b.y < docH + 16
      : b.x + b.w > 0 && b.x < vw && b.y + b.h > 0 && b.y < vh);

  function add(partial: Omit<SwarmItem, 'id' | 'v' | 'rv' | 'vis' | 'done' | 'dx' | 'dy' | 'scale' | 'mode'>): SwarmItem {
    const it: SwarmItem = {
      ...partial,
      id: items.length,
      v: 1,
      rv: 0,
      vis: false,
      done: false,
      dx: 0,
      dy: 0,
      scale: 1,
      mode: 'own'
    };
    items.push(it);
    return it;
  }

  function allInline(el: Element): boolean {
    const cached = inlineCache.get(el);
    if (cached !== undefined) return cached;
    let v = !el.shadowRoot;
    if (v) {
      for (const c of [...el.children]) {
        const tag = c.localName;
        if (SKIP_TAGS.has(tag) || tag === 'br' || tag === 'wbr') continue;
        if (c instanceof SVGElement) continue;
        const d = css(c).display;
        if (d === 'none') continue;
        if (d === 'inline') {
          if (!allInline(c)) {
            v = false;
            break;
          }
        } else if (!d.startsWith('inline')) {
          v = false;
          break;
        }
      }
    }
    inlineCache.set(el, v);
    return v;
  }

  function rootStyle(cs: CSSStyleDeclaration, isRun: boolean): string {
    let s = styleString(cs, TEXT_PROPS);
    if (isRun) return s + 'display:block;padding:0;margin:0;box-sizing:border-box;width:100%;height:100%;position:relative;';
    const pad = (side: string) =>
      (parseFloat(cs.getPropertyValue(`padding-${side}`)) || 0) + (parseFloat(cs.getPropertyValue(`border-${side}-width`)) || 0);
    let d = cs.display;
    if (/flex/.test(d)) {
      d = 'flex';
      s += styleString(cs, ['flex-direction', 'flex-wrap', 'align-items', 'justify-content', 'align-content', 'row-gap', 'column-gap']);
    } else if (/grid/.test(d)) {
      d = 'grid';
      s += styleString(cs, [
        'grid-template-columns',
        'grid-template-rows',
        'grid-auto-flow',
        'grid-auto-columns',
        'grid-auto-rows',
        'align-items',
        'justify-items',
        'justify-content',
        'align-content',
        'row-gap',
        'column-gap'
      ]);
    } else if (d === 'list-item' || d === '-webkit-box') {
      /* keep */
    } else {
      d = 'block';
    }
    s += `display:${d};padding:${pad('top')}px ${pad('right')}px ${pad('bottom')}px ${pad('left')}px;`;
    if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible' || cs.textOverflow === 'ellipsis' || (cs.webkitLineClamp && cs.webkitLineClamp !== 'none')) {
      s += styleString(cs, ['overflow-x', 'overflow-y', 'text-overflow', '-webkit-line-clamp', '-webkit-box-orient']);
    }
    return s + 'margin:0;box-sizing:border-box;width:100%;height:100%;position:relative;';
  }

  function textItem(
    base: Omit<SwarmItem, 'id' | 'v' | 'rv' | 'vis' | 'done' | 'dx' | 'dy' | 'scale' | 'mode' | 'kind' | 'sig'>,
    root: HTMLElement,
    tb: Box,
    cs: CSSStyleDeclaration
  ): SwarmItem {
    const fs = parseFloat(cs.fontSize) || 16;
    const text = (root.textContent || '').replace(/\s+/g, ' ').trim();
    return add({
      kind: 'text',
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

  function emitLeaf(
    el: Element,
    cs: CSSStyleDeclaration,
    r: DOMRect,
    ctx: { op: number; layer: 'world' | 'over'; clip: ClipBox; boxItem: SwarmItem | null; blend: string },
    key: number
  ): void {
    const root = document.createElement('div');
    root.setAttribute('style', rootStyle(cs, false));
    if (el.childNodes.length === 0) {
      root.style.display = 'flex';
      root.style.alignItems = 'center';
      root.style.justifyContent = 'center';
      root.style.overflow = 'visible';
    }
    const clone = inert().importNode(el, true) as Element;
    cloneDescendantsStyled(el, clone);
    while (clone.firstChild) root.appendChild(clone.firstChild);
    addPseudos(el, root);

    const rg = document.createRange();
    rg.selectNodeContents(el);
    const tr = rg.getBoundingClientRect();
    if (cs.display === 'table-cell' && tr.height) root.style.paddingTop = Math.max(0, tr.top - r.top) + 'px';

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
        blend: cs.mixBlendMode !== 'normal' ? cs.mixBlendMode : ctx.blend || ''
      },
      root,
      tb,
      cs
    );
  }

  function emitRun(
    el: Element,
    cs: CSSStyleDeclaration,
    run: Node[],
    ctx: { op: number; layer: 'world' | 'over'; clip: ClipBox; boxItem: SwarmItem | null; blend: string; key: () => number }
  ): void {
    const rg = document.createRange();
    rg.setStartBefore(run[0]);
    rg.setEndAfter(run[run.length - 1]);
    const r = rg.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    if (!intersect(ltrb(r), ctx.clip)) return;
    const root = document.createElement('div');
    root.setAttribute('style', rootStyle(cs, true));
    const single = r.height < lhPx(cs) * 1.6;
    if (single) root.style.whiteSpace = 'nowrap';
    for (const n of run) {
      if (n.nodeType === 3) root.appendChild(document.createTextNode((n as Text).data));
      else root.appendChild(cloneStyled(n as Element));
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
        blend: ctx.blend || ''
      },
      root,
      { ...box },
      cs
    );
  }

  function lineItem(
    pts: Pt[],
    stroke: string,
    sw: number,
    dash: string | null,
    ctx: { op: number; layer: 'world' | 'over'; boxItem: SwarmItem | null },
    key: number
  ): SwarmItem {
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    return add({
      kind: 'line',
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
      blend: '',
      sig: pts.length + stroke
    });
  }

  function emitBox(
    el: Element,
    cs: CSSStyleDeclaration,
    r: DOMRect,
    ctx: { op: number; layer: 'world' | 'over'; clip: ClipBox; boxItem: SwarmItem | null; blend: string },
    key: number
  ): SwarmItem | null {
    if (el === html || el === body) return null;
    if (el.id === 'profileContainer' || el.classList.contains('nguyen-root') || el.classList.contains('nguyen-snap-section') || el.classList.contains('nguyen-bento-grid')) {
      return null;
    }
    const tag = el.localName;
    const bgc = cs.backgroundColor;
    const bgi = cs.backgroundImage;
    const bgVisible = (alphaOf(bgc) > 0.01 && !sameColor(bgc, pageBgColor)) || bgi !== 'none';

    const sides = (['top', 'right', 'bottom', 'left'] as const).map((s) => {
      const w = parseFloat(cs.getPropertyValue(`border-${s}-width`)) || 0;
      const st = cs.getPropertyValue(`border-${s}-style`);
      const c = cs.getPropertyValue(`border-${s}-color`);
      return w > 0 && st !== 'none' && st !== 'hidden' && alphaOf(c) > 0.02 ? { s, w, st, c } : null;
    });
    const nb = sides.filter(Boolean).length;
    const shadow = cs.boxShadow && cs.boxShadow !== 'none';
    const backdrop = (cs.backdropFilter && cs.backdropFilter !== 'none') || (cs.getPropertyValue('-webkit-backdrop-filter') && cs.getPropertyValue('-webkit-backdrop-filter') !== 'none');
    const b = conv(r, ctx.layer);

    if (tag === 'hr') {
      const c = sides[0] ? sides[0].c : alphaOf(bgc) > 0.01 ? bgc : 'rgb(200,200,200)';
      const y = b.y + b.h / 2;
      lineItem([{ x: b.x, y }, { x: b.x + b.w, y }], c, Math.max(1, Math.min(b.h, 2)), null, ctx, key);
      return null;
    }

    const sameAsPage = alphaOf(bgc) > 0.01 && sameColor(bgc, pageBgColor) && bgi === 'none';
    if (!bgVisible && !shadow && !backdrop) {
      if (nb === 0) return null;
      if (nb < 4) {
        for (const sd of sides) {
          if (!sd) continue;
          const hw = sd.w / 2;
          let pts: Pt[];
          if (sd.s === 'top') pts = [{ x: b.x, y: b.y + hw }, { x: b.x + b.w, y: b.y + hw }];
          else if (sd.s === 'bottom') pts = [{ x: b.x, y: b.y + b.h - hw }, { x: b.x + b.w, y: b.y + b.h - hw }];
          else if (sd.s === 'left') pts = [{ x: b.x + hw, y: b.y }, { x: b.x + hw, y: b.y + b.h }];
          else pts = [{ x: b.x + b.w - hw, y: b.y }, { x: b.x + b.w - hw, y: b.y + b.h }];
          const dash = sd.st === 'dashed' ? `${sd.w * 3} ${sd.w * 2}` : sd.st === 'dotted' ? `${sd.w} ${sd.w * 1.5}` : null;
          lineItem(pts, sd.c, sd.w, dash, ctx, key);
        }
        return null;
      }
    }
    if (sameAsPage && nb === 0 && !shadow && !backdrop) return null;
    let cssText = styleString(cs, RECT_PROPS);
    if (el.classList.contains('nguyen-glass')) {
      cssText += 'border:1px solid rgba(255,255,255,0.2);';
    }
    return add({
      kind: 'rect',
      layer: ctx.layer,
      blend: cs.mixBlendMode !== 'normal' ? cs.mixBlendMode : ctx.blend || '',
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

  function emitPseudoBox(
    el: Element,
    cs: CSSStyleDeclaration,
    r: DOMRect,
    ctx: { op: number; layer: 'world' | 'over'; clip: ClipBox; boxItem: SwarmItem | null; blend: string; key: () => number },
    which: '::before' | '::after',
    empty: boolean
  ): void {
    const ps = getComputedStyle(el, which);
    const c = ps.content;
    if (!c || c === 'none' || c === 'normal' || ps.display === 'none' || ps.visibility !== 'visible') return;
    if (
      ps.getPropertyValue('mask-composite') === 'exclude' ||
      ps.getPropertyValue('-webkit-mask-composite') === 'xor' ||
      el.classList.contains('nguyen-glass')
    ) {
      return;
    }
    const pop = parseFloat(ps.opacity);
    if (!(pop > 0.03)) return;
    const n = (v: string) => parseFloat(v) || 0;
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
    if (ps.position === 'absolute') {
      if (cs.position === 'static') return;
      bw = w + n(ps.paddingLeft) + n(ps.paddingRight) + n(ps.borderLeftWidth) + n(ps.borderRightWidth);
      bh = h + n(ps.paddingTop) + n(ps.paddingBottom) + n(ps.borderTopWidth) + n(ps.borderBottomWidth);
      L = ps.left !== 'auto' ? pad.l + n(ps.left) : ps.right !== 'auto' ? pad.r - n(ps.right) - bw : pad.l;
      T = ps.top !== 'auto' ? pad.t + n(ps.top) : ps.bottom !== 'auto' ? pad.b - n(ps.bottom) - bh : pad.t;
      const m = ps.transform.match(/^matrix\(([^)]+)\)$/);
      if (m) {
        const k = m[1].split(',').map(Number);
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
    emitBox(document.createElement('span'), ps, fake, { ...ctx, op: ctx.op * pop }, ctx.key());
  }

  function mediaFor(el: Element, cs: CSSStyleDeclaration): { el: Element; sig: string; transparentPh: boolean } | null {
    const tag = el.localName;
    const fit = `object-fit:${cs.objectFit};object-position:${cs.objectPosition};`;
    if (tag === 'img') {
      const src = imgSrc(el as HTMLImageElement);
      if (!src) return null;
      const m = document.createElement('img');
      m.src = src;
      m.decoding = 'async';
      m.setAttribute('style', fit + 'display:block;width:100%;height:100%;');
      m.draggable = false;
      return { el: m, sig: src, transparentPh: el.classList.contains('nguyen-discord-decor') || el.classList.contains('avatar-frame') };
    }
    if (tag === 'svg') {
      const m = cloneStyled(el);
      m.setAttribute('width', '100%');
      m.setAttribute('height', '100%');
      const mStyle = (m as HTMLElement | SVGElement).style;
      mStyle.display = 'block';
      mStyle.overflow = 'visible';
      mStyle.margin = '0';
      mStyle.position = 'static';
      mStyle.transformOrigin = '50% 50%';
      const h = m.outerHTML;
      return { el: m, sig: h.length + ':' + h.slice(0, 160), transparentPh: true };
    }
    if (tag === 'video') {
      const poster = videoPoster(el as HTMLVideoElement);
      if (poster) {
        const m = document.createElement('img');
        m.src = poster;
        m.setAttribute('style', 'object-fit:contain;object-position:center;display:block;width:100%;height:100%;background:transparent;');
        m.draggable = false;
        return { el: m, sig: poster.slice(0, 140), transparentPh: true };
      }
      const d = document.createElement('div');
      d.setAttribute('style', 'background:rgba(24,26,32,0.5);width:100%;height:100%;');
      return { el: d, sig: 'video', transparentPh: false };
    }
    if (tag === 'canvas') {
      const src = canvasPixels(el as HTMLCanvasElement);
      if (src) {
        const m = document.createElement('img');
        m.src = src;
        m.setAttribute('style', 'display:block;width:100%;height:100%;object-fit:contain;');
        return { el: m, sig: src.slice(0, 120) + src.length, transparentPh: true };
      }
    }
    return null;
  }

  function emitMedia(
    el: Element,
    cs: CSSStyleDeclaration,
    r: DOMRect,
    ctx: { op: number; layer: 'world' | 'over'; clip: ClipBox; boxItem: SwarmItem | null; blend: string },
    key: number
  ): void {
    let src: Element = el;
    let scs = cs;
    if (el.localName === 'picture') {
      const innerImg = el.querySelector('img');
      if (!innerImg) return;
      src = innerImg;
      scs = css(innerImg);
    }
    const m = mediaFor(src, scs);
    if (!m) return;
    const b = conv(r, ctx.layer);
    add({
      kind: 'image',
      layer: ctx.layer,
      ...b,
      blend: cs.mixBlendMode !== 'normal' ? cs.mixBlendMode : ctx.blend || '',
      media: m.el,
      frame: styleString(cs, [
        'border-top-width',
        'border-right-width',
        'border-bottom-width',
        'border-left-width',
        'border-top-style',
        'border-right-style',
        'border-bottom-style',
        'border-left-style',
        'border-top-color',
        'border-right-color',
        'border-bottom-color',
        'border-left-color'
      ]),
      radius: cs.borderRadius,
      shadow: cs.boxShadow !== 'none' ? cs.boxShadow : '',
      bg: alphaOf(cs.backgroundColor) > 0.01 ? cs.backgroundColor : '',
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

  function emitForm(
    el: Element,
    cs: CSSStyleDeclaration,
    r: DOMRect,
    ctx: { op: number; layer: 'world' | 'over'; clip: ClipBox; boxItem: SwarmItem | null; blend: string },
    key: number
  ): void {
    const tag = el.localName;
    const type = (el.getAttribute('type') || '').toLowerCase();
    if (type === 'hidden') return;
    const b = conv(r, ctx.layer);
    const boxIt = emitBox(el, cs, r, ctx, key);
    let text = '';
    if (tag === 'input' || tag === 'textarea') {
      text = (el as HTMLInputElement | HTMLTextAreaElement).value || el.getAttribute('placeholder') || '';
    }
    if (!text.trim()) return;
    const root = document.createElement('div');
    root.setAttribute(
      'style',
      styleString(cs, TEXT_PROPS) +
        'display:flex;align-items:center;padding:4px 10px;margin:0;box-sizing:border-box;width:100%;height:100%;overflow:hidden;white-space:pre;'
    );
    root.textContent = text;
    textItem(
      { ...b, layer: ctx.layer, key: key + 0.5, op: ctx.op, clip: clipFor(r, ctx.clip, ctx.layer), parentBox: boxIt || ctx.boxItem, blend: ctx.blend || '' },
      root,
      { ...b },
      cs
    );
  }

  function walk(
    el: Element,
    ctx: { op: number; layer: 'world' | 'over'; clip: ClipBox; zTop: number | null; posd: boolean; boxItem: SwarmItem | null; blend: string },
    parent: DomNode | null
  ): void {
    if (items.length >= MAX_ITEMS) return;
    if (shouldSkipEl(el)) return;
    const tag = el.localName;
    const cs = css(el);
    const disp = cs.display;
    if (disp === 'none') return;

    const op = ctx.op * parseFloat(cs.opacity);
    if (!(op > 0.03) && el !== html && el !== body) return;

    if (disp === 'contents') {
      const keyFn = () => (ctx.zTop || 0) * 1e7 + (ctx.posd ? 5e6 : 0) + order++;
      let run: Node[] = [];
      const flushRun = () => {
        if (run.some((n) => /\S/.test((n as Text).data || ''))) {
          emitRun(el, cs, run, { ...ctx, key: keyFn });
        }
        run = [];
      };
      for (const c of kidsOf(el)) {
        if (c.nodeType === 3) run.push(c);
        else if (c.nodeType === 1) {
          flushRun();
          walk(c as Element, ctx, parent);
        }
      }
      flushRun();
      return;
    }

    const r = el.getBoundingClientRect();
    const isRootShell = el === html || el === body;
    if (!isRootShell) {
      const clipsSelf = cs.overflowX !== 'visible' && cs.overflowY !== 'visible';
      if (clipsSelf && (r.width <= 2 || r.height <= 2)) return;
      if (cs.position === 'absolute' && /rect\(0px,? 0px,? 0px,? 0px\)/.test(cs.clip)) return;
      if (/inset\(50%\)|circle\(0px/.test(cs.clipPath)) return;
    }

    let layer = ctx.layer;
    let clip = ctx.clip;
    let zTop = ctx.zTop;
    let posd = ctx.posd;
    const pos = cs.position;
    if (pos === 'fixed' && layer !== 'over') {
      layer = 'over';
      clip = viewClip;
    }

    const pe = el.parentElement;
    const flexItem = pos === 'static' && pe !== null && /flex|grid/.test(css(pe).display);
    if (pos !== 'static' || flexItem) {
      if (cs.zIndex !== 'auto') {
        if (zTop == null) zTop = parseInt(cs.zIndex, 10) || 0;
      } else if (pos !== 'static') {
        posd = true;
      }
    }
    const keyFn = () => (zTop || 0) * 1e7 + (posd ? 5e6 : 0) + order++;

    const visible = cs.visibility === 'visible';
    const box = conv(r, layer);
    const emit = !isRootShell && visible && inBounds(box, layer) && !!intersect(ltrb(r), clip);

    const node: DomNode = {
      el,
      tag,
      cls: (el.getAttribute && el.getAttribute('class')) || '',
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
    if (!isRootShell && (cs.overflowX !== 'visible' || cs.overflowY !== 'visible')) {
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

    const blend = cs.mixBlendMode !== 'normal' ? cs.mixBlendMode : ctx.blend;
    const kctx = { op, layer, clip: kidClip, zTop, posd, boxItem, key: keyFn, blend };

    if (cs.contentVisibility === 'hidden') {
      node.end = items.length;
      return;
    }

    const kids = kidsOf(el);
    const emptyEl = !kids.some((k) => (k.nodeType === 3 && /\S/.test((k as Text).data)) || k.nodeType === 1);
    const directText = kids.some((n) => n.nodeType === 3 && /\S/.test((n as Text).data));
    const kinds: number[] = [];
    let allRun = !el.shadowRoot;
    let anyText = directText || (emptyEl && hasPseudoText(el));

    for (const n of kids) {
      if (n.nodeType === 3) {
        kinds.push(1);
        continue;
      }
      if (n.nodeType !== 1 || SKIP_TAGS.has((n as Element).localName)) {
        kinds.push(0);
        continue;
      }
      const nel = n as Element;
      const d = css(nel).display;
      if (d === 'none') {
        kinds.push(0);
        continue;
      }
      let inl = false;
      const nt = nel.localName;
      if (nel.shadowRoot || nt === 'slot') inl = false;
      else if (nt === 'br' || nt === 'wbr') inl = true;
      else if (d === 'inline') inl = allInline(nel);
      else if (directText && d.startsWith('inline')) inl = true;
      if (inl && !anyText && /\S/.test(nel.textContent || '')) anyText = true;
      kinds.push(inl ? 1 : 2);
      if (!inl) allRun = false;
    }

    if (allRun && anyText && !isRootShell) {
      if (emit) emitLeaf(el, cs, r, kctx, keyFn());
      node.end = items.length;
      return;
    }

    if (emit) emitPseudoBox(el, cs, r, kctx, '::before', emptyEl);

    let run: Node[] = [];
    const flush = () => {
      if (!run.length) return;
      const hasText = run.some((n) => (n.nodeType === 3 ? /\S/.test((n as Text).data) : /\S/.test((n as Element).textContent || '')));
      if (hasText) {
        if (visible) emitRun(el, cs, run, kctx);
      } else {
        for (const n of run) if (n.nodeType === 1) walk(n as Element, { ...kctx }, node);
      }
      run = [];
    };

    kids.forEach((n, i) => {
      if (kinds[i] === 1) run.push(n);
      else if (kinds[i] === 2) {
        flush();
        walk(n as Element, { ...kctx }, node);
      }
    });
    flush();

    if (emit) emitPseudoBox(el, cs, r, kctx, '::after', emptyEl);
    node.end = items.length;
  }

  walk(html, { op: 1, layer: 'world', clip: fullWorldClip, zTop: null, posd: false, boxItem: null, blend: '' }, null);

  // Repeated siblings -> master + ⌥-drag duplicates
  const groups: DupGroup[] = [];
  const kindsSig = (n: DomNode) => {
    let s = '';
    for (let i = n.start; i < n.end; i++) s += items[i].kind[0];
    return s;
  };
  const similar = (a: Box, b: Box, loose: boolean) =>
    a.w > 0 && b.w > 0 && a.h > 0 && b.h > 0 && a.h / b.h < 1.8 && b.h / a.h < 1.8 && (loose || (a.w / b.w < 1.6 && b.w / a.w < 1.6));

  function findGroups(node: DomNode, inCopy: boolean): void {
    if (inCopy) return;
    const buckets = new Map<string, DomNode[]>();
    for (const k of node.kids) {
      const n = k.end - k.start;
      if (n < 1 || n > 28) continue;
      if (n === 1 && items[k.start].kind === 'text' && (items[k.start].text || '').length > 40) continue;
      const sig = `${k.tag}|${k.cls}|${k.layer}|${kindsSig(k)}`;
      const list = buckets.get(sig) || [];
      list.push(k);
      buckets.set(sig, list);
    }
    const copies = new Set<DomNode>();
    for (const list of buckets.values()) {
      if (list.length < 2) continue;
      const m = list[0];
      const loose = m.end - m.start === 1 && items[m.start].kind === 'text';
      const members = list.filter((k) => similar(k.box, m.box, loose));
      if (members.length < 2) continue;
      const g: DupGroup = {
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

  const twinKey = new Map<string, SwarmItem>();
  for (const it of items) {
    if (it.kind !== 'text' || it.copyOf || !it.text || !it.tb) continue;
    const k = `${it.layer}|${Math.round(it.tb.x / 4)}|${Math.round(it.tb.y / 4)}|${it.text}`;
    const m = twinKey.get(k);
    if (m) it.twinOf = m;
    else twinKey.set(k, it);
  }

  // Tasks graph
  const tasks: SwarmTask[] = [];
  const mk = (y: number, spec: TaskSpec, deps: SwarmTask[], layer: 'world' | 'over'): SwarmTask => {
    const t: SwarmTask = { id: tasks.length, y, gate: y, layer, spec, deps, state: 'wait', doneAt: 0 };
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
    const y = it.kind === 'text' && it.tb ? it.tb.y : it.y;
    let spec: TaskSpec;
    if (it.kind === 'rect') spec = { type: 'rect', it };
    else if (it.kind === 'image') spec = { type: 'image', it };
    else if (it.kind === 'line') spec = { type: 'line', it };
    else spec = { type: 'text', it };
    it.task = mk(y, spec, deps, it.layer);
    it.final = [it.task];
  }

  for (let gi = groups.length - 1; gi >= 0; gi--) {
    const g = groups[gi];
    const mItems = items.slice(g.master.start, g.master.end);
    const masterFinals: SwarmTask[] = [];
    for (const it of mItems) if (it.final) masterFinals.push(...it.final);
    if (g.master.start < g.master.end && items[g.master.start].parentBox?.final) {
      masterFinals.push(...(items[g.master.start].parentBox?.final || []));
    }
    g.src = { items: mItems, box: g.master.box };
    g.dst = g.copies.map((c, k) => {
      const its = items.slice(c.start, c.end).filter((it) => it.group === g);
      const minY = Math.min(...its.map((it) => (it.kind === 'text' && it.tb ? it.tb.y : it.y)));
      const task = mk(minY, { type: 'dup', g, k }, masterFinals, c.layer);
      for (const it of its) {
        it.dupTask = task;
        it.final = [task];
        const m = it.copyOf;
        let type: 'edit' | 'swap' | 'restyle' | null = null;
        if (m) {
          if (it.kind === 'text' && it.sig !== m.sig) type = 'edit';
          else if (it.kind === 'image' && it.sig !== m.sig) type = 'swap';
          else if (it.kind === 'rect' && it.sig !== m.sig) type = 'restyle';
        }
        if (type) {
          const editSpec: TaskSpec = { type, it };
          it.editTask = mk(it.kind === 'text' && it.tb ? it.tb.y : it.y, editSpec, [task], c.layer);
          it.final = [task, it.editTask];
        }
      }
      return { items: its, box: c.box, task };
    });
  }

  // Guides & snapping across world vertical bands
  const guides: Guide[] = [];
  const texts = items.filter((it) => it.kind === 'text' && it.task && it.layer === 'world' && (it.fs || 0) >= 12 && it.tb && it.tb.w > 24);
  const BAND = 820;
  const bands = new Map<number, SwarmItem[]>();
  for (const it of texts) {
    if (!it.tb) continue;
    const bk = Math.floor(it.tb.y / BAND);
    const list = bands.get(bk) || [];
    list.push(it);
    bands.set(bk, list);
  }

  for (const [, list] of [...bands.entries()].sort((a, b) => a[0] - b[0])) {
    if (guides.length >= 8) break;
    const byX = new Map<number, SwarmItem[]>();
    for (const it of list) {
      if (!it.tb) continue;
      const x = Math.round(it.tb.x);
      const arr = byX.get(x) || [];
      arr.push(it);
      byX.set(x, arr);
    }
    let bestX: [number, SwarmItem[]] | null = null;
    for (const [x, l] of byX) {
      if (l.length >= 2 && (!bestX || l.length > bestX[1].length)) bestX = [x, l];
    }
    if (bestX) {
      const members = [...bestX[1]].sort((a, b) => (b.fs || 0) - (a.fs || 0)).slice(0, 2);
      const gy = Math.max(0, Math.min(...members.map((m) => m.tb?.y || 0)) - 28);
      const dummyTask = mk(gy, { type: 'rect', it: members[0] }, [], 'world');
      const g: Guide = {
        axis: 'x',
        layer: 'world',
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
      dummyTask.spec = { type: 'guide', g };
      guides.push(g);
      for (const m of members) {
        if (m.task && m.task.spec.type === 'text' && m.tb) {
          m.task.spec.snap = g;
          m.task.spec.snapDx = m.tb.x - bestX[0];
          g.deps.push(m.task);
        }
      }
    }

    const byY = new Map<number, SwarmItem[]>();
    for (const it of list) {
      if (!it.tb) continue;
      const y = Math.round(it.tb.y);
      const arr = byY.get(y) || [];
      arr.push(it);
      byY.set(y, arr);
    }
    let bestY: [number, SwarmItem[]] | null = null;
    for (const [y, l] of byY) {
      if (l.length >= 2 && (!bestY || l.length > bestY[1].length)) bestY = [y, l];
    }
    if (bestY) {
      const m = bestY[1].find((it) => it.task && it.task.spec.type === 'text' && !it.task.spec.snap);
      if (m && m.task && m.task.spec.type === 'text') {
        const dummyTask = mk(Math.max(0, bestY[0] - 24), { type: 'rect', it: m }, [], 'world');
        const g: Guide = {
          axis: 'y',
          layer: 'world',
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
        dummyTask.spec = { type: 'guide', g };
        guides.push(g);
        m.task.spec.snap = g;
      }
    }
  }

  for (const it of items) {
    if (it.kind === 'text' && it.task && it.task.spec.type === 'text' && (it.fs || 0) >= 28 && it.tb && it.tb.h < 400) {
      it.task.spec.grow = true;
    }
  }

  // Propagate earliest gate top-down across dependency chains
  for (const t of tasks) t.gate = t.y;
  for (let i = tasks.length - 1; i >= 0; i--) {
    const t = tasks[i];
    for (const d of t.deps) {
      if (t.gate < d.gate) d.gate = t.gate;
    }
  }

  return { items, tasks, groups, guides, docW, docH };
}

// -------------------------------------------------------------- text reveal

function wsOf(n: Node, root: HTMLElement): string {
  for (let e: Node | null = n; e && e !== root.parentNode; e = e.parentNode) {
    if (e instanceof HTMLElement && e.style && e.style.whiteSpace) return e.style.whiteSpace;
  }
  return 'normal';
}

function prepText(it: SwarmItem): void {
  if (!it.full) return;
  const live = it.full.cloneNode(true) as HTMLElement;
  const units: TextUnit[] = [];
  let seq = '';
  const boxes: HTMLElement[] = [];

  (function rec(n: Node, box: HTMLElement | null) {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) {
        const txt = c as Text;
        let s = txt.data;
        const ws = wsOf(n, live);
        if (!/^pre|break-spaces/.test(ws)) s = s.replace(/[\t\n\r ]+/g, ' ');
        if (!s.length) {
          txt.remove();
          continue;
        }
        units.push({ t: txt, s, len: s.length, box });
        seq += s;
      } else if (c.nodeType === 1) {
        const cel = c as Element;
        const cssSt = (cel as HTMLElement).style;
        if (ATOMIC.has(cel.localName) || cel instanceof SVGElement || (!/\S/.test(cel.textContent || '') && cssSt && boxyStyle(cssSt))) {
          units.push({ e: cel, len: 1, box, on: true });
          seq += '□';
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
    if (u.t) u.t.data = '';
    else if (u.e && 'style' in u.e) {
      (u.e as HTMLElement | SVGElement).style.visibility = 'hidden';
      u.on = false;
    }
  }
  for (const b of boxes) {
    b.style.visibility = 'hidden';
  }
  it.live = live;
  it.units = units;
  it.seq = seq;
  it.total = seq.length;
  it.shown = 0;
  it.rshown = 0;
}

function revealText(it: SwarmItem, n: number): Node | null {
  if (!it.units || !it.live) return null;
  let left = n;
  let last: Node | null = null;
  for (const u of it.units) {
    const k = left <= 0 ? 0 : left >= u.len ? u.len : left;
    left -= k;
    if (u.t && u.s !== undefined) {
      const want = k === u.len ? u.s : u.s.slice(0, k);
      if (u.t.data !== want) u.t.data = want;
      if (k) last = u.t;
    } else if (u.e && 'style' in u.e) {
      const on = k > 0;
      if (u.on !== on) {
        (u.e as HTMLElement | SVGElement).style.visibility = on ? '' : 'hidden';
        u.on = on;
      }
      if (on) last = u.e;
    }
    if (k && u.box) {
      for (let b: Node | null = u.box; b && b !== it.live; b = b.parentNode) {
        if (b instanceof HTMLElement && b.style.visibility === 'hidden') {
          b.style.visibility = '';
        }
      }
    }
  }
  return last;
}

// ------------------------------------------------------------------ styles

const SHADOW_STYLE = `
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

// ------------------------------------------------------------------- view

function bgClassFor(mode: CanvasBgMode): string {
  switch (mode) {
    case 'white':
      return 'bg-white';
    case 'aurora':
      return 'bg-aurora';
    case 'sunset':
      return 'bg-sunset';
    case 'nebula':
      return 'bg-nebula';
    case 'sakura':
      return 'bg-sakura';
    case 'dark':
      return 'bg-dark';
    case 'scrim':
      return 'bg-scrim';
    default:
      return '';
  }
}

function presetToBgMode(p: BgPreset): CanvasBgMode {
  switch (p) {
    case 'white':
      return 'white';
    case 'aurora':
      return 'aurora';
    case 'sunset':
      return 'sunset';
    case 'nebula':
      return 'nebula';
    case 'sakura':
      return 'sakura';
    case 'obsidian':
      return 'dark';
    case 'user-live':
      return 'scrim';
  }
}

class SwarmView {
  host: HTMLDivElement;
  root: ShadowRoot;
  canvasBg: HTMLDivElement;
  private bgLayers: [HTMLDivElement, HTMLDivElement];
  private activeBgLayer = 0;
  port: HTMLDivElement;
  world: HTMLDivElement;
  over: HTMLDivElement;
  bgPopup: HTMLDivElement;
  bgCarousel: HTMLDivElement;
  bgTrack: HTMLDivElement;
  bgStatusEl: HTMLSpanElement;
  bgRailThumb: HTMLDivElement;
  welcomeCaption: HTMLDivElement;
  ov: SVGSVGElement;
  badges: HTMLDivElement;
  cursorsEl: HTMLDivElement;
  rulers: HTMLDivElement;
  skipBtn: HTMLButtonElement;
  W = window.innerWidth;
  H = window.innerHeight;
  lightRulers = false;
  private carouselScroll = 0;

  private cursorEls = new Map<number, { el: HTMLDivElement; svg: SVGSVGElement; shape: string; hx: number; hy: number }>();
  private settleTimers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();
  private nodeSrc = new WeakMap<HTMLElement, SwarmItem>();
  private nodeCss = new WeakMap<HTMLElement, string>();
  private lastOv = '';
  private lastBadges = '';
  private rulersOn = false;

  constructor(onSkip: () => void) {
    for (const old of document.querySelectorAll('[data-swarm-rebuild]')) old.remove();
    const host = document.createElement('div');
    host.id = 'swarmRebuildHost';
    host.setAttribute('data-swarm-rebuild', '');
    host.style.cssText = 'position:fixed;inset:0;z-index:120;pointer-events:none;opacity:1;transition:opacity .42s ease;';
    this.host = host;

    const cardsHtml = BG_PRESETS.map((p) => {
      const cls = bgClassFor(presetToBgMode(p.id)) || 'bg-dark';
      return `<div class="bg-card${p.id === 'white' ? ' is-selected' : ''}" data-bg-opt="${p.id}">
        <div class="bg-card-art ${cls}" data-art="${p.id}"></div>
        <div class="bg-card-grad"></div>
        ${p.badge ? `<span class="bg-card-badge">${p.badge}</span>` : ''}
        <span class="bg-card-check">✓</span>
        <div class="bg-card-meta">
          <span class="bg-card-name">${p.name}</span>
          <span class="bg-card-sub" data-sub="${p.id}">${p.sub}</span>
        </div>
      </div>`;
    }).join('');

    const root = host.attachShadow({ mode: 'open' });
    this.root = root;
    root.innerHTML = `<style>${SHADOW_STYLE}</style>
<div class="canvas-bg"><div class="cbg-layer is-top"></div><div class="cbg-layer"></div></div>
<div class="port"><div class="world"></div></div>
<div class="layer over"></div>
<div class="bg-popup" data-swarm-popup>
  <div class="bg-popup-head">
    <div class="bg-popup-brand">
      <span class="bg-popup-icon">✦</span>
      <span class="bg-popup-title">Background Studio</span>
    </div>
    <span class="bg-popup-status" data-popup-status>Previewing · Blank White</span>
    <span class="bg-popup-pill">${BG_PRESETS.length} Themes</span>
  </div>
  <div class="bg-carousel" data-bg-carousel>
    <div class="bg-track" data-bg-track>${cardsHtml}</div>
  </div>
  <div class="bg-rail">
    <div class="bg-rail-track"><div class="bg-rail-thumb" data-bg-thumb></div></div>
    <span class="bg-rail-hint">Drag to browse · Click to preview</span>
  </div>
</div>
<div class="welcome-caption"></div>
<svg class="ov"></svg>
<div class="badges"></div>
<div class="cursors"></div>
<div class="rulers"></div>
<button type="button" class="skip-pill" data-swarm-skip title="Skip animation (Esc)">Skip · Esc</button>`;

    this.canvasBg = root.querySelector('.canvas-bg') as HTMLDivElement;
    const layers = root.querySelectorAll<HTMLDivElement>('.cbg-layer');
    this.bgLayers = [layers[0], layers[1]];
    this.port = root.querySelector('.port') as HTMLDivElement;
    this.world = root.querySelector('.world') as HTMLDivElement;
    this.over = root.querySelector('.over') as HTMLDivElement;
    this.bgPopup = root.querySelector('[data-swarm-popup]') as HTMLDivElement;
    this.bgCarousel = root.querySelector('[data-bg-carousel]') as HTMLDivElement;
    this.bgTrack = root.querySelector('[data-bg-track]') as HTMLDivElement;
    this.bgStatusEl = root.querySelector('[data-popup-status]') as HTMLSpanElement;
    this.bgRailThumb = root.querySelector('[data-bg-thumb]') as HTMLDivElement;
    this.welcomeCaption = root.querySelector('.welcome-caption') as HTMLDivElement;
    this.ov = root.querySelector('.ov') as SVGSVGElement;
    this.badges = root.querySelector('.badges') as HTMLDivElement;
    this.cursorsEl = root.querySelector('.cursors') as HTMLDivElement;
    this.rulers = root.querySelector('.rulers') as HTMLDivElement;
    this.skipBtn = root.querySelector('[data-swarm-skip]') as HTMLButtonElement;

    this.skipBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      onSkip();
    });

    document.documentElement.appendChild(host);
    this.measure();
  }

  measure(): void {
    this.W = window.innerWidth;
    this.H = window.innerHeight;
  }

  setCanvasBg(mode: CanvasBgMode, instant = false): void {
    const cls = bgClassFor(mode);
    if (!cls || mode === 'none') {
      this.bgLayers[0].classList.remove('is-top');
      this.bgLayers[1].classList.remove('is-top');
      return;
    }
    const prevIdx = this.activeBgLayer;
    const nextIdx = 1 - prevIdx;
    const nextEl = this.bgLayers[nextIdx];
    const prevEl = this.bgLayers[prevIdx];
    if (instant) {
      nextEl.style.transition = 'none';
      prevEl.style.transition = 'none';
    }
    nextEl.className = `cbg-layer ${cls} is-top`;
    prevEl.classList.remove('is-top');
    if (instant) {
      void nextEl.offsetHeight;
      nextEl.style.transition = '';
      prevEl.style.transition = '';
    }
    this.activeBgLayer = nextIdx;
  }

  setLightTheme(light: boolean): void {
    this.lightRulers = light;
    this.rulers.classList.toggle('is-light', light);
  }

  setActiveBuildMode(active: boolean): void {
    this.skipBtn.classList.toggle('on', active);
  }

  syncUserLivePreview(): void {
    const art = this.bgPopup.querySelector<HTMLDivElement>('[data-art="user-live"]');
    const sub = this.bgPopup.querySelector<HTMLSpanElement>('[data-sub="user-live"]');
    if (!art || !sub) return;
    art.replaceChildren();
    art.style.backgroundImage = '';

    const bgVideo = document.getElementById('bgVideo') as HTMLVideoElement | null;
    const videoSrc = bgVideo?.currentSrc || bgVideo?.querySelector('source')?.getAttribute('src') || '';
    if (bgVideo && videoSrc) {
      const mini = document.createElement('video');
      mini.src = videoSrc;
      mini.muted = true;
      mini.playsInline = true;
      mini.autoplay = true;
      mini.loop = true;
      mini.preload = 'auto';
      mini.setAttribute('aria-hidden', 'true');
      art.className = 'bg-card-art bg-dark';
      art.appendChild(mini);
      void mini.play().catch(() => {});
      sub.textContent = 'Live Video';
      return;
    }

    const bgImg = document.querySelector<HTMLElement>('.bg-image');
    const imgStyle = bgImg ? getComputedStyle(bgImg).backgroundImage : '';
    if (imgStyle && imgStyle !== 'none') {
      art.className = 'bg-card-art bg-dark';
      art.style.backgroundImage = imgStyle;
      sub.textContent = 'Custom Image';
      return;
    }

    art.className = 'bg-card-art bg-aurora';
    sub.textContent = 'Active Theme';
  }

  setPopupOpen(open: boolean): void {
    if (open) {
      this.syncUserLivePreview();
      this.setCarouselScroll(0);
    }
    this.bgPopup.classList.toggle('is-open', open);
    if (!open) this.setPopupHover(null);
  }

  setPopupStatus(text: string): void {
    this.bgStatusEl.textContent = text;
  }

  setPopupHover(opt: BgPreset | null): void {
    for (const el of this.bgPopup.querySelectorAll<HTMLElement>('[data-bg-opt]')) {
      el.classList.toggle('is-hovered', el.dataset.bgOpt === opt);
    }
  }

  setPopupSelected(opt: BgPreset): void {
    for (const el of this.bgPopup.querySelectorAll<HTMLElement>('[data-bg-opt]')) {
      el.classList.toggle('is-selected', el.dataset.bgOpt === opt);
    }
  }

  getMaxCarouselScroll(): number {
    const sw = this.bgTrack.scrollWidth;
    const cw = this.bgCarousel.clientWidth;
    if (sw > cw) return Math.max(0, sw - cw);
    const estCardW = this.W < 480 ? 148 : 168;
    const estViewW = Math.min(530, this.W - 60);
    return Math.max(0, BG_PRESETS.length * estCardW - estViewW);
  }

  getCarouselScroll(): number {
    return this.carouselScroll;
  }

  setCarouselScroll(px: number): void {
    const maxS = this.getMaxCarouselScroll();
    const clamped = clamp(px, 0, maxS);
    this.carouselScroll = clamped;
    this.bgTrack.style.transform = `translate3d(${f1(-clamped)}px,0,0)`;
    const ratio = maxS > 0 ? clamped / maxS : 0;
    const thumbW = maxS > 0 ? clamp((this.bgCarousel.clientWidth / Math.max(1, this.bgTrack.scrollWidth)) * 100, 22, 65) : 100;
    this.bgRailThumb.style.width = `${f1(thumbW)}%`;
    this.bgRailThumb.style.left = `${f1((100 - thumbW) * ratio)}%`;
  }

  getCarouselScrollTargetFor(opt: BgPreset): number {
    const el = this.bgPopup.querySelector<HTMLElement>(`[data-bg-opt="${opt}"]`);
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

  getCarouselDragAnchor(fracX: number): Pt {
    const r = this.bgCarousel.getBoundingClientRect();
    if (r.width > 40 && r.height > 30) {
      return { x: r.left + r.width * fracX, y: r.top + r.height * 0.54 };
    }
    return { x: this.W * 0.5 + (fracX - 0.5) * Math.min(460, this.W * 0.7), y: this.H * 0.45 };
  }

  getPopupOptionCenter(opt: BgPreset): Pt {
    const el = this.bgPopup.querySelector<HTMLElement>(`[data-bg-opt="${opt}"]`);
    if (el) {
      const r = el.getBoundingClientRect();
      if (r.width > 10 && r.height > 10) {
        return { x: clamp(r.left + r.width * 0.52, 28, this.W - 28), y: r.top + r.height * 0.5 };
      }
    }
    return { x: this.W * 0.5, y: this.H * 0.45 };
  }

  setWelcomeCaption(text: string | null): void {
    if (text === null) {
      this.welcomeCaption.classList.remove('on');
      this.welcomeCaption.textContent = '';
    } else {
      this.welcomeCaption.classList.add('on');
      this.welcomeCaption.textContent = text;
    }
  }

  syncWorld(): void {
    this.world.style.transform = `translate3d(${-window.scrollX}px,${-window.scrollY}px,0)`;
  }

  resetStage(): void {
    const miniVideo = this.bgPopup.querySelector<HTMLVideoElement>('video');
    if (miniVideo) {
      miniVideo.pause();
      miniVideo.removeAttribute('src');
      miniVideo.load();
      miniVideo.remove();
    }
    this.world.replaceChildren();
    this.over.replaceChildren();
    this.ov.innerHTML = '';
    this.badges.innerHTML = '';
    this.rulers.innerHTML = '';
    this.setPopupOpen(false);
    this.setPopupSelected('white');
    this.setPopupStatus('Previewing · Blank White');
    this.setCarouselScroll(0);
    this.setWelcomeCaption(null);
    this.lastOv = '';
    this.lastBadges = '';
    this.rulersOn = false;
  }

  mount(model: DocumentModel): void {
    this.world.replaceChildren();
    this.over.replaceChildren();
    this.world.style.width = model.docW + 'px';
    this.world.style.height = model.docH + 'px';

    const byLayer: Record<'world' | 'over', SwarmItem[]> = { world: [], over: [] };
    for (const it of model.items) byLayer[it.layer].push(it);

    for (const layer of ['world', 'over'] as const) {
      const list = byLayer[layer].sort((a, b) => a.key - b.key);
      const frag = document.createDocumentFragment();
      for (const it of list) frag.appendChild(this.makeNode(it));
      (layer === 'world' ? this.world : this.over).appendChild(frag);
    }
  }

  private makeNode(it: SwarmItem): HTMLDivElement {
    const n = document.createElement('div');
    n.style.display = 'none';
    it.node = n;
    if (it.kind === 'rect') {
      n.className = 'it r';
      const f = document.createElement('div');
      f.className = 'f';
      n.appendChild(f);
    } else if (it.kind === 'image') {
      n.className = (it.transparentPh ? 'it m trph' : 'it m') + (it.w <= 48 && it.h <= 48 ? ' sm' : '');
      n.innerHTML = IMG_ICON;
    } else if (it.kind === 'text') {
      n.className = 'it t';
      prepText(it);
    } else if (it.kind === 'line') {
      n.className = 'it l';
      n.innerHTML = '<svg width="1" height="1"><path fill="none"/></svg>';
    }
    if (it.op < 0.999) n.style.opacity = String(it.op);
    if (it.blend) n.style.mixBlendMode = it.blend;
    return n;
  }

  renderItem(it: SwarmItem): void {
    const tw = it.twinOf;
    if (tw && it.twinVer !== tw.v) {
      it.twinVer = tw.v;
      it.vis = tw.vis;
      it.shown = tw.total ? Math.round(((tw.shown || 0) / tw.total) * (it.total || 0)) : it.total;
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
      if (n.style.display !== 'none') n.style.display = 'none';
      return;
    }
    if (n.style.display === 'none') n.style.display = '';
    if (it.settle) {
      it.settle = false;
      n.classList.add('settle');
      const prev = this.settleTimers.get(n);
      if (prev) clearTimeout(prev);
      this.settleTimers.set(
        n,
        setTimeout(() => n.classList.remove('settle'), 340)
      );
    }

    if (it.kind === 'line' && it.pts) {
      n.style.transform = `translate(${it.dx}px,${it.dy}px)`;
      const pts = it.pts.slice(0, it.placed || 0);
      const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join(' ') + (it.shut ? ' Z' : '');
      const path = n.firstChild?.firstChild as SVGPathElement | null;
      if (path) {
        path.setAttribute('d', d);
        path.setAttribute('stroke', it.stroke || '#fff');
        path.setAttribute('stroke-width', String(it.sw || 1));
        path.setAttribute('stroke-linecap', 'square');
        if (it.dash) path.setAttribute('stroke-dasharray', it.dash);
      }
      return;
    }

    const w = it.draw ? it.draw.w : it.w;
    const h = it.draw ? it.draw.h : it.h;
    let tf = `translate(${it.x + it.dx}px,${it.y + it.dy}px)`;
    if (it.scale !== 1) tf += ` scale(${it.scale})`;
    n.style.transform = tf;
    n.style.width = w + 'px';
    n.style.height = h + 'px';

    const c = it.clip;
    n.style.clipPath =
      it.done && c
        ? `inset(${Math.max(0, c.t - it.y)}px ${Math.max(0, it.x + it.w - c.r)}px ${Math.max(0, it.y + it.h - c.b)}px ${Math.max(0, c.l - it.x)}px)`
        : '';

    if (it.kind === 'rect') {
      const css = (it.mode === 'master' ? it.copyOf?.css : it.css) || '';
      if (this.nodeCss.get(n) !== css && n.firstChild instanceof HTMLElement) {
        n.firstChild.setAttribute('style', css);
        this.nodeCss.set(n, css);
      }
      n.classList.toggle('st', !!it.styled);
      const radius = (it.mode === 'master' ? it.copyOf?.radius : it.radius) || '0px';
      n.style.borderRadius = it.styled ? radius : '0px';
    } else if (it.kind === 'image') {
      const src = it.mode === 'master' && it.copyOf ? it.copyOf : it;
      if (this.nodeSrc.get(n) !== src && src.media) {
        const old = n.querySelector('.md');
        const m = src.media.cloneNode(true) as HTMLElement | SVGElement;
        m.classList.add('md');
        if (old) {
          m.classList.add('swap');
          old.replaceWith(m);
        } else {
          n.appendChild(m);
        }
        this.nodeSrc.set(n, src);
        if (src.frame) {
          let fr = n.querySelector('.fr') as HTMLDivElement | null;
          if (!fr) {
            fr = document.createElement('div');
            fr.className = 'fr';
            n.appendChild(fr);
          }
          fr.setAttribute('style', `${src.frame}border-radius:${src.radius || '0px'};`);
        }
      }
      n.classList.toggle('st', !!it.styled);
      n.style.borderRadius = it.styled ? src.radius || '0px' : '0px';
      n.style.boxShadow = it.styled ? src.shadow || '' : '';
      n.style.backgroundColor = it.styled && src.bg ? src.bg : '';
    } else if (it.kind === 'text') {
      let content: HTMLElement | undefined;
      if (it.mode === 'master' && it.copyOf?.full) {
        if (!it.masterClone) it.masterClone = it.copyOf.full.cloneNode(true) as HTMLElement;
        content = it.masterClone;
      } else {
        content = it.live;
      }
      if (!content) return;
      if (n.firstChild !== content) {
        n.textContent = '';
        n.appendChild(content);
      }
      if (it.mode !== 'master' && it.rshown !== it.shown) {
        it.lastRevealNode = revealText(it, it.shown || 0);
        it.rshown = it.shown;
      }
      content.classList.toggle('sa', !!it.selAll);
      const wantCaret = !!it.editing && !it.selAll && it.mode !== 'master';
      if (wantCaret) {
        if (!it.caret) {
          it.caret = document.createElement('span');
          it.caret.className = 'caret';
        }
        const last = it.lastRevealNode;
        if (last && last.parentNode) last.parentNode.insertBefore(it.caret, last.nextSibling);
        else content.insertBefore(it.caret, content.firstChild);
      } else if (it.caret && it.caret.parentNode) {
        it.caret.remove();
      }
      if (it.scale !== 1 && it.tb) {
        const ox = it.tb.x - it.x + (it.align === 'center' ? it.tb.w / 2 : it.align === 'right' || it.align === 'end' ? it.tb.w : 0);
        n.style.transformOrigin = `${ox}px ${it.tb.y - it.y}px`;
      }
    }
  }

  renderCursors(E: SwarmEngine): void {
    const sx = window.scrollX;
    const sy = window.scrollY;
    const seen = new Set<number>();
    for (const c of E.cursors) {
      let entry = this.cursorEls.get(c.id);
      if (!entry) {
        const el = document.createElement('div');
        el.className = 'cursor';
        const svg = document.createElementNS(SVGNS, 'svg');
        svg.setAttribute('width', '28');
        svg.setAttribute('height', '28');
        svg.setAttribute('viewBox', '0 0 28 28');
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = c.name;
        tag.style.background = c.color;
        tag.style.color = c.ink;
        el.append(svg, tag);
        this.cursorsEl.appendChild(el);
        entry = { el, svg, shape: '', hx: 5, hy: 3.5 };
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

  renderOverlay(E: SwarmEngine): void {
    const sx = window.scrollX;
    const sy = window.scrollY;
    const W = this.W;
    const H = this.H;
    const X = (x: number, st: boolean) => f1(st ? x : x - sx);
    const Y = (y: number, st: boolean) => f1(st ? y : y - sy);
    let s = '';
    let b = '';

    for (const g of E.guides) {
      if (!g.vis || g.op <= 0) continue;
      const st = g.layer !== 'world';
      const sw = 1 + g.flash;
      const flt = g.flash > 0 ? ` style="filter:drop-shadow(0 0 ${f1(2 + g.flash * 3)}px ${RED})"` : '';
      if (g.axis === 'x') {
        const x = X(g.cur, st);
        s += `<line x1="${x}" x2="${x}" y1="0" y2="${H}" stroke="${RED}" stroke-width="${sw}" opacity="${f1(g.op)}"${flt}/>`;
      } else {
        const y = Y(g.cur, st);
        s += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="${RED}" stroke-width="${sw}" opacity="${f1(g.op)}"${flt}/>`;
      }
    }

    for (const it of E.editLines) {
      if (!it.pts) continue;
      const st = it.layer !== 'world';
      const pts = it.pts.slice(0, it.placed || 0).map((p) => [X(p.x + it.dx, st), Y(p.y + it.dy, st)]);
      const o = it.owner;
      const all = o ? [...pts, [X(o.x, o.sticky), Y(o.y, o.sticky)]] : pts;
      s += `<polyline points="${all.map((p) => p.join(',')).join(' ')}${it.shut && pts[0] ? ' ' + pts[0].join(',') : ''}" fill="none" stroke="${BLUE}" stroke-width="1.5"/>`;
      for (const p of pts) s += `<circle cx="${p[0]}" cy="${p[1]}" r="3.6" fill="#fff" stroke="${BLUE}" stroke-width="1.5"/>`;
    }

    const rt = E.rulers.t;
    for (const c of E.cursors) {
      if (!c.ov) continue;
      const st = c.sticky;
      for (const v of c.ov()) {
        if (v.t === 'box') {
          const x = X(v.b.x, st);
          const y = Y(v.b.y, st);
          const w = f1(v.b.w);
          const h = f1(v.b.h);
          const col = v.color === 'red' ? RED : BLUE;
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
        } else if (v.t === 'measure') {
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

  renderRulers(E: SwarmEngine): void {
    const t = E.rulers.t;
    if (t <= 0.001 || this.W < 480) {
      if (this.rulersOn) {
        this.rulers.innerHTML = '';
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
    const tickCol = this.lightRulers ? '#cbd5e1' : '#5E5E5E';
    let u = '';
    let a = '';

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
        if (v.t !== 'box' || !v.handles) continue;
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
      const st = g.layer !== 'world';
      if (g.axis === 'x') {
        const x = f1(st ? g.cur : g.cur - sx);
        u += `<line x1="${x}" x2="${x}" y1="0" y2="${RULER}" stroke="${RED}"/><text x="${f1(x + 4)}" y="11" class="rtext" style="fill:${RED}">${Math.round(g.cur)}</text>`;
      } else {
        const y = f1(st ? g.cur : g.cur - sy);
        a += `<line y1="${y}" y2="${y}" x1="0" x2="${RULER}" stroke="${RED}"/>`;
      }
    }

    this.rulers.innerHTML =
      `<div class="ruler ruler-top" style="transform:translateY(${f1((t - 1) * 100)}%)"><svg width="${W}" height="${RULER}">${u}</svg></div>` +
      `<div class="ruler ruler-left" style="transform:translateX(${f1((t - 1) * 100)}%)"><svg width="${RULER}" height="${H}">${a}</svg></div>` +
      `<div class="ruler-corner" style="opacity:${f1(t)}"></div>`;
  }

  render(E: SwarmEngine): void {
    this.syncWorld();
    if (E.items) for (const it of E.items) this.renderItem(it);
    this.renderOverlay(E);
    this.renderCursors(E);
    this.renderRulers(E);
  }
}

// ----------------------------------------------------------------- engine

class SwarmEngine {
  view: SwarmView;
  items: SwarmItem[] | null = null;
  tasks: SwarmTask[] = [];
  groups: DupGroup[] = [];
  guides: Guide[] = [];
  guideDeps = new Map<Guide, SwarmTask[]>();
  editLines = new Set<SwarmItem>();
  cursors: Cursor[] = [];
  docH = window.innerHeight;
  mode: 'idle' | 'welcome-build' | 'welcome-orbit' | 'build' = 'idle';
  buildingStarted = false;
  autoTour = false;
  tourV = 0;
  tourAcc = 0;
  frontier = 140;
  tempo = 2.4;
  speed = 1.65;
  time = 0;
  rulers = { want: 0, t: 0, lastNeed: -10 };
  nextId = 0;
  spawnCooldown = 0;
  releasing = false;
  completedFired = false;
  mouse: Pt | null = null;
  private lastT: Pt | null = null;
  private tv: Pt = { x: 0, y: 0 };
  onComplete: (() => void) | null = null;
  onWelcomeReady: (() => void) | null = null;

  constructor(view: SwarmView) {
    this.view = view;
  }

  private get minAgents(): number {
    return window.innerWidth < 640 ? 5 : 7;
  }

  private get maxAgents(): number {
    return window.innerWidth < 640 ? 9 : 16;
  }

  private fromViewport(x: number, y: number): Pt {
    return { x: x + window.scrollX, y: y + window.scrollY };
  }

  private taskY(t: SwarmTask): number {
    return t.layer === 'world' ? t.y : window.scrollY + t.y;
  }

  makeCursor(x: number, y: number, home = false): Cursor {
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
      shape: 'arrow',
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

  startWelcomeBuild(): void {
    this.mode = 'welcome-build';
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

    // Lead agents drive the Act 1 white canvas -> BG popup -> Obsidian Dark -> Scythe & Editorial Welcome build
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

  startFullBuild(m: DocumentModel, carry?: SnapshotCursor[]): void {
    this.mode = 'build';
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
        c.angle = ((((snap.angle + 180) % 360) + 360) % 360) - 180;
        c.sticky = true;
      }
      this.cursors.push(c);
    }

    // Lead cursor opens Background Studio carousel & tries themes before choosing Your Background
    const lead = this.cursors[0];
    lead.sticky = true;
    lead.gen = this.choreoBrowseAndSelectBackground(
      lead,
      {
        tryPresets: ['sunset', 'nebula'],
        finalPreset: 'user-live',
        finalBgMode: 'scrim'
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

  snapshotCursors(): SnapshotCursor[] {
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

  releaseAll(): void {
    if (this.releasing) return;
    this.releasing = true;
    this.autoTour = false;
    this.rulers.want = 0;
    for (const c of this.cursors) {
      c.task = null;
      c.ov = null;
      c.follow = false;
      c.shape = 'arrow';
      c.leaving = true;
      c.gen = this.leave(c);
    }
  }

  bounds(it: SwarmItem): Box {
    if (it.kind === 'text' && it.tb) {
      let h = it.tb.h;
      const lh = it.lh || 18;
      if (it.editing && !it.selAll && it.total) {
        const lines = Math.max(1, Math.round(it.tb.h / lh));
        h = Math.min(it.tb.h, Math.max(lh, Math.ceil(((it.shown || 0) / it.total) * lines) * lh));
      }
      const s = it.scale;
      const ax = it.align === 'center' ? (it.tb.w * (1 - s)) / 2 : it.align === 'right' || it.align === 'end' ? it.tb.w * (1 - s) : 0;
      return { x: it.tb.x + it.dx + ax, y: it.tb.y + it.dy, w: it.tb.w * s, h: h * s };
    }
    return {
      x: it.x + it.dx,
      y: it.y + it.dy,
      w: it.draw ? it.draw.w : it.w,
      h: it.draw ? it.draw.h : it.h
    };
  }

  unionBounds(list: SwarmItem[]): Box {
    const bs = list.map((it) => this.bounds(it));
    if (!bs.length) return { x: 0, y: 0, w: 0, h: 0 };
    const x = Math.min(...bs.map((b) => b.x));
    const y = Math.min(...bs.map((b) => b.y));
    return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y };
  }

  underline(it: SwarmItem, b: Box): Box {
    const lh = it.lh || 18;
    const fs = it.fs || 16;
    const tbW = it.tb ? it.tb.w : b.w;
    return { x: b.x, y: b.y + (lh * 0.5 + fs * 0.42) * it.scale, w: Math.min(b.w, tbW * it.scale), h: 0 };
  }

  selection(it: SwarmItem, extra?: Partial<OverlayBoxItem>): OverlayBoxItem {
    const b = this.bounds(it);
    return {
      t: 'box',
      b,
      handles: true,
      badge: `${Math.round(b.w)} × ${Math.round(b.h)}`,
      rulerLines: true,
      underline: it.kind === 'text' ? this.underline(it, b) : undefined,
      ...extra
    };
  }

  private available(): SwarmTask[] {
    const out: SwarmTask[] = [];
    for (const t of this.tasks) {
      if (t.state !== 'wait') continue;
      if (t.layer === 'world' && t.gate > this.frontier) continue;
      if (t.layer === 'over' && t.y > Math.max(this.frontier, 180)) continue;
      let ok = true;
      for (const d of t.deps) {
        if (d.state !== 'done') {
          ok = false;
          break;
        }
      }
      if (ok) out.push(t);
    }
    return out;
  }

  private backlog(): number {
    let n = 0;
    for (const t of this.tasks) {
      if (t.state !== 'done' && (t.layer !== 'world' || t.gate <= this.frontier)) n += 1;
    }
    return n;
  }

  private pick(c: Cursor, list: SwarmTask[]): SwarmTask | null {
    let best: SwarmTask | null = null;
    let bestS = Infinity;
    const top = window.scrollY - 30;
    const bot = window.scrollY + window.innerHeight;
    const cy = c.sticky ? c.y + window.scrollY : c.y;
    for (const t of list) {
      const y = this.taskY(t);
      const u = y >= top && y <= bot ? 0 : y < top ? 1 : 2;
      const s = u * 1e6 + (u === 1 ? top - y : y) * 0.78 + Math.abs(y - cy) * 0.22 - (t.spec.type === 'guide' ? 50000 : 0);
      if (s < bestS) {
        bestS = s;
        best = t;
      }
    }
    return best;
  }

  private activeWorldBottom(): number {
    let maxB = 0;
    for (const t of this.tasks) {
      if (t.layer !== 'world') continue;
      if (t.state === 'done') continue;
      if (t.state === 'wait') {
        if (t.gate > this.frontier) continue;
        let depsReady = true;
        for (const d of t.deps) {
          if (d.state !== 'done') {
            depsReady = false;
            break;
          }
        }
        if (!depsReady) continue;
      }
      let bottom = t.y + 40;
      const sp = t.spec;
      if ('it' in sp) {
        bottom = sp.it.y + sp.it.h;
      } else if (sp.type === 'dup') {
        const dst = sp.g.dst[sp.k];
        if (dst) bottom = dst.box.y + dst.box.h;
      }
      if (bottom > maxB) maxB = bottom;
    }
    return maxB;
  }

  private tourStep(dt: number): void {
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
      const anyBlockedBehindScroll = bl === 0 && this.tasks.some((t) => t.state === 'wait');
      target = anyBlockedBehindScroll || bl <= 8 ? 500 : bl <= 14 ? 220 : 0;
    }
    this.tourV += (target - this.tourV) * Math.min(1, dt * 3.8);
    this.tourAcc += this.tourV * dt;
    if (this.tourAcc >= 1) {
      const stepPx = Math.min(Math.floor(this.tourAcc), Math.max(0, Math.ceil(maxY - window.scrollY)));
      this.tourAcc -= Math.floor(this.tourAcc);
      if (stepPx > 0) window.scrollBy({ top: stepPx, behavior: 'instant' });
    }
  }

  step(rawDt: number): void {
    const dt = Math.min(rawDt, 0.05);
    this.time += dt;

    if (this.rulers.want > 0) this.rulers.lastNeed = this.time;
    const rt = this.time - this.rulers.lastNeed < 0.7 ? 1 : 0;
    this.rulers.t += (rt - this.rulers.t) * Math.min(1, dt * 10);
    if (Math.abs(rt - this.rulers.t) < 0.002) this.rulers.t = rt;

    for (const g of this.guides) {
      if (!g.vis) continue;
      if (g.flash > 0) g.flash = Math.max(0, g.flash - dt * 1.5);
      const deps = this.guideDeps.get(g) || [];
      if (g.shownAt === null) g.shownAt = this.time;
      if (!g.dragging && g.op > 0 && this.time - g.shownAt > 4.5 && !deps.some((t) => t.state === 'active')) {
        g.op = Math.max(0, g.op - dt * 1.4);
      } else if (!g.dragging && deps.length && deps.every((t) => t.state === 'done')) {
        const last = Math.max(0, ...deps.map((t) => t.doneAt));
        if (this.time - last > 0.7 && g.op > 0) g.op = Math.max(0, g.op - dt * 1.4);
      }
    }

    if (this.mode === 'welcome-orbit') {
      const center = this.fromViewport(window.innerWidth * 0.5, window.innerHeight * 0.48);
      this.follow(dt, this.cursors, center, 1.05);
      return;
    }

    if (this.mode === 'welcome-build') {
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

    // Strict top-to-bottom frontier advancement kept inside viewport until at bottom + auto-scroll tour
    const maxY = Math.max(0, this.docH - window.innerHeight);
    const atBottom = window.scrollY >= maxY - 4;
    const targetFrontier = atBottom ? this.docH + 120 : Math.min(this.docH, window.scrollY + window.innerHeight - 96);
    this.frontier = Math.min(targetFrontier, Math.max(this.frontier + 580 * dt, window.scrollY + 240));
    if (this.autoTour) this.tourStep(dt);

    const avail = this.available();
    this.tempo = clamp(2.2 + (avail.length / Math.max(1, this.cursors.length)) * 0.5, 2.2, 4.4) * this.speed;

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
      t.state = 'active';
      c.task = t;
      c.worked = true;
      c.idleFor = 0;
      if (t.layer !== 'world' && !c.sticky) {
        c.sticky = true;
        c.x -= window.scrollX;
        c.y -= window.scrollY;
      } else if (t.layer === 'world' && c.sticky) {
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
          c.task.state = 'done';
          c.task.doneAt = this.time;
          c.task = null;
          c.ov = null;
          if (c.sticky) {
            c.sticky = false;
            c.x += window.scrollX;
            c.y += window.scrollY;
          }
          c.shape = 'arrow';
        }
        c.gen = null;
        if (c.leaving) {
          const idx = this.cursors.indexOf(c);
          if (idx >= 0) this.cursors.splice(idx, 1);
        }
      }
    }

    const scrollSettled = !this.autoTour || maxY <= 4 || window.scrollY >= maxY - 12;
    if (!this.completedFired && scrollSettled && this.tasks.every((t) => t.state === 'done') && !this.cursors.some((c) => c.task)) {
      this.completedFired = true;
      this.onComplete?.();
    }
  }

  private follow(dt: number, list: Cursor[], target: Pt, scale = 1): void {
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
    const want: Array<[number, number]> = [];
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
        fx = fx * 0.7 + (ax / wsum) * 0.3;
        fy = fy * 0.7 + (ay / wsum) * 0.3;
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
      const d = ((((Math.atan2(c.vy, c.vx) * 180) / Math.PI + 128 - c.angle + 540) % 360) + 360) % 360 - 180;
      c.angle += d * Math.min(1, dt * 8);
      c.press = Math.max(0, c.press - dt * 6);
    }
  }

  // ------------------------------------------------------- Act 1 & BG picker choreography

  private *waitReal(secs: number): Generator<undefined, void, number> {
    let n = 0;
    while (n < secs) {
      n += (yield undefined) || 0;
    }
  }

  private *moveReal(
    c: Cursor,
    target: Pt | (() => Pt),
    durSec: number,
    onStep?: (e: number) => void
  ): Generator<undefined, void, number> {
    const get = typeof target === 'function' ? target : () => target;
    const x0 = c.x;
    const y0 = c.y;
    let t = 0;
    while (t < durSec) {
      t += (yield undefined) || 0;
      const k = Math.min(1, t / Math.max(0.05, durSec));
      const e = easeInOut(k);
      const p = get();
      c.x = x0 + (p.x - x0) * e;
      c.y = y0 + (p.y - y0) * e;
      onStep?.(e);
    }
    const p = get();
    c.x = p.x;
    c.y = p.y;
    onStep?.(1);
  }

  private *dragCarouselTo(lead: Cursor, opt: BgPreset): Generator<undefined, void, number> {
    const startScroll = this.view.getCarouselScroll();
    const targetScroll = this.view.getCarouselScrollTargetFor(opt);
    const delta = targetScroll - startScroll;
    if (Math.abs(delta) < 18) return;

    const grabFrac = delta > 0 ? 0.72 : 0.28;
    const anchor = this.view.getCarouselDragAnchor(grabFrac);
    lead.shape = 'arrow';
    yield* this.moveReal(lead, anchor, 0.28);

    lead.shape = 'ew';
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
    lead.shape = 'arrow';
    yield* this.waitReal(0.1);
  }

  private *choreoBrowseAndSelectBackground(
    lead: Cursor,
    plan: { tryPresets: BgPreset[]; finalPreset: BgPreset; finalBgMode: CanvasBgMode },
    onPicked: () => void
  ): Generator<undefined, void, number> {
    lead.shape = 'arrow';
    this.view.setPopupStatus('Previewing · Blank White');
    yield* this.moveReal(lead, () => ({ x: this.view.W * 0.5, y: Math.max(84, this.view.H * 0.34) }), 0.32);
    lead.press = 1;
    this.view.setPopupOpen(true);
    this.view.setPopupSelected('white');
    yield* this.waitReal(0.32);

    const findDef = (id: BgPreset) => BG_PRESETS.find((p) => p.id === id) || BG_PRESETS[0];

    for (const preset of plan.tryPresets) {
      yield* this.dragCarouselTo(lead, preset);
      yield* this.moveReal(lead, () => this.view.getPopupOptionCenter(preset), 0.3);
      this.view.setPopupHover(preset);
      yield* this.waitReal(0.15);

      lead.press = 1;
      const def = findDef(preset);
      this.view.setPopupSelected(preset);
      this.view.setPopupStatus(`Previewing · ${def.name}`);
      this.view.setCanvasBg(presetToBgMode(preset));
      this.view.setLightTheme(preset === 'white');
      yield* this.waitReal(0.46);
    }

    yield* this.dragCarouselTo(lead, plan.finalPreset);
    yield* this.moveReal(lead, () => this.view.getPopupOptionCenter(plan.finalPreset), 0.32);
    this.view.setPopupHover(plan.finalPreset);
    yield* this.waitReal(0.16);

    lead.press = 1;
    const finalDef = findDef(plan.finalPreset);
    this.view.setPopupSelected(plan.finalPreset);
    this.view.setPopupStatus(`Applied · ${finalDef.name}`);
    this.view.setCanvasBg(plan.finalBgMode);
    this.view.setLightTheme(false);
    yield* this.waitReal(0.34);

    this.view.setPopupOpen(false);
    yield* this.waitReal(0.2);
    onPicked();
  }

  private *choreoWelcomeLead(
    lead: Cursor,
    scyther: Cursor,
    helper: Cursor,
    framer: Cursor,
    typer: Cursor
  ): Generator<undefined, void, number> {
    yield* this.choreoBrowseAndSelectBackground(
      lead,
      {
        tryPresets: ['aurora'],
        finalPreset: 'obsidian',
        finalBgMode: 'dark'
      },
      () => {
        document.body.classList.remove('swarm-welcome-hidden');
        this.view.setCanvasBg('none');
      }
    );

    const vw = this.view.W;
    const vh = this.view.H;
    const focalY = vh * 0.43;

    // 1. Companion guides: vertical center axis & horizon focus line
    helper.follow = false;
    helper.sticky = true;
    const gx: Guide = {
      axis: 'x',
      layer: 'over',
      pos: vw * 0.5,
      cur: 20,
      op: 1,
      flash: 0,
      dragging: true,
      vis: false,
      shownAt: this.time,
      task: { id: -1, y: 0, gate: 0, layer: 'over', spec: { type: 'guide', g: null as unknown as Guide }, deps: [], state: 'active', doneAt: 0 },
      deps: []
    };
    gx.task.spec = { type: 'guide', g: gx };
    this.guides.push(gx);
    helper.gen = this.dragGuide(helper, gx);

    const gy: Guide = {
      axis: 'y',
      layer: 'over',
      pos: focalY,
      cur: 20,
      op: 1,
      flash: 0,
      dragging: true,
      vis: false,
      shownAt: this.time,
      task: { id: -2, y: 0, gate: 0, layer: 'over', spec: { type: 'guide', g: null as unknown as Guide }, deps: [], state: 'active', doneAt: 0 },
      deps: []
    };
    gy.task.spec = { type: 'guide', g: gy };
    this.guides.push(gy);

    let framerDone = false;
    let scytherDone = false;
    let brandDone = false;
    let typerDone = false;

    const readElBox = (id: string, fb: Box): Box => {
      const el = document.getElementById(id);
      if (!el) return fb;
      const r = el.getBoundingClientRect();
      return r.width > 8 && r.height > 8 ? { x: r.left, y: r.top, w: r.width, h: r.height } : fb;
    };

    // 2. Framer pulls horizon guide, snaps viewfinder frame & top domain pill
    framer.follow = false;
    framer.sticky = true;
    framer.gen = (function* (eng: SwarmEngine): Generator<undefined, void, number> {
      try {
        yield* eng.dragGuide(framer, gy);
        gy.dragging = false;
        gy.flash = 1;
        document.body.classList.add('swarm-wg-frame');

        const pillFb: Box = { x: vw * 0.5 - 125, y: 28, w: 250, h: 28 };
        const tb = readElBox('welcomeTopPill', pillFb);
        const pg: Box = { x: tb.x, y: tb.y, w: 0, h: tb.h };
        framer.shape = 'cross';
        yield* eng.moveTo(framer, { x: tb.x, y: tb.y }, { speed: 1.35 });
        framer.press = 1;
        framer.ov = () => [{ t: 'box', b: pg, handles: true, badge: `${Math.round(pg.w)} × ${Math.round(tb.h)}` }];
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
        document.body.classList.add('swarm-wg-top');
        framer.shape = 'arrow';
        yield* eng.wait(0.16);
        framer.ov = null;
        gy.op = 0;
        framer.follow = true;
      } finally {
        framerDone = true;
      }
    })(this);

    // 3. Scyther frames and reveals the 3D ASCII Scythe + Silver-Pearl wisps
    scyther.follow = false;
    scyther.sticky = true;
    const minDim = Math.min(vw, vh);
    const fw = clamp(minDim * 0.54, 220, 400);
    const fh = clamp(minDim * 0.56, 220, 410);
    const fx0 = (vw - fw) * 0.5;
    const fy0 = clamp(focalY - fh * 0.5, 64, Math.max(64, vh - fh - 160));
    const ghost: Box = { x: fx0, y: fy0, w: 0, h: 0 };

    scyther.gen = (function* (eng: SwarmEngine): Generator<undefined, void, number> {
      try {
        scyther.shape = 'cross';
        yield* eng.moveTo(scyther, { x: fx0, y: fy0 }, { speed: 1.25 });
        scyther.press = 1;
        scyther.ov = () => [
          {
            t: 'box',
            b: ghost,
            handles: true,
            badge: `${Math.round(ghost.w)} × ${Math.round(ghost.h)}`,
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
        scyther.shape = 'arrow';
        gx.dragging = false;
        gx.flash = 1;
        document.body.classList.add('swarm-wg-scythe');
        yield* eng.wait(0.38);
        scyther.ov = null;
        gx.op = 0;
        scyther.follow = true;
        helper.follow = true;
      } finally {
        scytherDone = true;
      }
    })(this);

    // 4. Lead drafts the Orbitron wordmark + hairline diamond divider box
    yield* this.wait(0.32);
    try {
      const brandFb: Box = { x: vw * 0.5 - 150, y: vh - 168, w: 300, h: 68 };
      const bb = readElBox('welcomeBrand', brandFb);
      const bgGhost: Box = { x: bb.x, y: bb.y, w: 0, h: 0 };
      lead.shape = 'cross';
      yield* this.moveTo(lead, { x: bb.x, y: bb.y }, { speed: 1.28 });
      lead.press = 1;
      lead.ov = () => [
        {
          t: 'box',
          b: bgGhost,
          handles: true,
          badge: `${Math.round(bgGhost.w)} × ${Math.round(bgGhost.h)}`,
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
      document.body.classList.add('swarm-wg-brand');
      lead.shape = 'arrow';
      yield* this.wait(0.2);
      lead.ov = null;
      lead.follow = true;
    } finally {
      brandDone = true;
    }

    // 5. Typer constructs & live-types the monochrome liquid-glass CTA pill
    typer.follow = false;
    typer.sticky = true;
    const cueEl = document.getElementById('welcomeEnterCue');
    const lblEl = document.getElementById('welcomeEnterLabel');
    const capText = cueEl?.getAttribute('data-default-label') || 'Click anywhere to enter';
    const ctaFb: Box = { x: vw * 0.5 - 140, y: vh - 84, w: 280, h: 44 };
    const cb = readElBox('welcomeEnterCue', ctaFb);
    const capBox: Box = { x: cb.x, y: cb.y, w: 0, h: cb.h };

    typer.gen = (function* (eng: SwarmEngine): Generator<undefined, void, number> {
      try {
        yield* eng.wait(0.15);
        typer.shape = 'cross';
        yield* eng.moveTo(typer, { x: cb.x, y: cb.y }, { speed: 1.32 });
        typer.press = 1;
        typer.ov = () => [{ t: 'box', b: capBox, handles: true, badge: `${Math.round(capBox.w)} × ${Math.round(cb.h)}` }];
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
        if (lblEl) lblEl.textContent = '';
        document.body.classList.add('swarm-wg-cta');
        typer.shape = 'ibeam';
        typer.ov = () => [{ t: 'box', b: capBox }];
        let shown = 0;
        while (shown < capText.length) {
          const dt = (yield undefined) || 0;
          shown = Math.min(capText.length, shown + Math.max(1, Math.round(dt * 44)));
          if (lblEl) lblEl.textContent = capText.slice(0, shown);
        }
        restoreWelcomeCueLabel();
        typer.shape = 'arrow';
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
      const dt = (yield undefined) || 0;
      waitElapsed += dt;
    }

    // Finish Welcome construction -> cursors orbit freely around the live gate
    lead.follow = true;
    this.rulers.want = 0;
    this.mode = 'welcome-orbit';
    this.view.setActiveBuildMode(false);
    document.body.classList.remove(
      'swarm-welcome-hidden',
      'swarm-welcome-staging',
      'swarm-welcome-revealing',
      'swarm-wg-frame',
      'swarm-wg-top',
      'swarm-wg-scythe',
      'swarm-wg-brand',
      'swarm-wg-cta'
    );
    restoreWelcomeCueLabel();
    this.onWelcomeReady?.();
  }

  // ------------------------------------------------------- generators

  private *wait(t: number): Generator<undefined, void, number> {
    let n = 0;
    while (n < t) {
      const dt = (yield undefined) || 0;
      n += dt * this.tempo;
    }
  }

  private *moveTo(
    c: Cursor,
    target: Pt | (() => Pt),
    o: { speed?: number; drag?: boolean; bend?: number; onStep?: () => void } = {}
  ): Generator<undefined, void, number> {
    const get = typeof target === 'function' ? target : () => target;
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
    const bend = (o.bend !== undefined ? o.bend : (Math.random() < 0.5 ? -1 : 1) * rand(0.04, 0.14)) * Math.min(dist, 560);
    let t = 0;
    while (t < dur) {
      const dt = (yield undefined) || 0;
      t += dt * this.tempo;
      const k = Math.min(1, t / dur);
      const e = o.drag || k < 0.15 ? easeInOut(k) : easeOut(k);
      const p = get();
      const dx = p.x - x0;
      const dy = p.y - y0;
      const L = Math.hypot(dx, dy) || 1;
      const off = Math.sin(Math.PI * e) * bend;
      c.x = x0 + dx * e + (-dy / L) * off;
      c.y = y0 + dy * e + (dx / L) * off;
      o.onStep?.();
    }
    const p = get();
    c.x = p.x;
    c.y = p.y;
    o.onStep?.();
  }

  private *click(c: Cursor): Generator<undefined, void, number> {
    c.press = 1;
    yield* this.wait(0.06);
  }

  private *typeText(it: SwarmItem): Generator<undefined, void, number> {
    const N = it.total || 0;
    const seq = it.seq || '';
    const k = clamp(70 / Math.max(1, N), 0.06, 1);
    let budget = 0;
    let i = it.shown || 0;
    while (i < N) {
      const dt = (yield undefined) || 0;
      budget += dt * this.tempo;
      while (i < N && budget > 0) {
        const ch = seq[i];
        let d = rand(0.01, 0.03);
        if (ch === ' ') d += rand(0, 0.02);
        if (ch === '\n') d += 0.06;
        budget -= d * k;
        i++;
      }
      it.shown = i;
      bump(it);
    }
  }

  private *idle(c: Cursor): Generator<undefined, void, number> {
    for (;;) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const sx = window.scrollX;
      const sy = window.scrollY;
      const p = c.sticky
        ? { x: rand(vw * 0.18, vw * 0.82), y: rand(vh * 0.18, vh * 0.82) }
        : { x: rand(sx + vw * 0.18, sx + vw * 0.82), y: rand(sy + vh * 0.18, sy + vh * 0.82) };
      yield* this.moveTo(c, p, { speed: 0.45 });
      let w = rand(0.25, 0.75);
      while (w > 0) {
        const dt = (yield undefined) || 0;
        w -= dt;
      }
    }
  }

  private *leave(c: Cursor): Generator<undefined, void, number> {
    const vw = window.innerWidth;
    const sx = window.scrollX;
    const curScreenX = c.sticky ? c.x : c.x - sx;
    const right = curScreenX > vw * 0.5;
    const refScreenY = c.sticky ? c.y : c.y - window.scrollY;
    yield* this.moveTo(
      c,
      () => (c.sticky ? { x: right ? window.innerWidth + 180 : -180, y: refScreenY } : this.fromViewport(right ? window.innerWidth + 180 : -180, refScreenY)),
      { speed: 1.0 }
    );
  }

  private run(c: Cursor, t: SwarmTask): Generator<undefined, void, number> {
    const s = t.spec;
    switch (s.type) {
      case 'rect':
        return this.drawBox(c, s.it);
      case 'image':
        return this.drawBox(c, s.it, true);
      case 'line':
        return this.drawLine(c, s.it);
      case 'text':
        return this.drawText(c, s.it, s.snap || null, !!s.grow);
      case 'guide':
        return this.dragGuide(c, s.g);
      case 'dup':
        return this.duplicate(c, s.g, s.k);
      case 'edit':
        return this.editText(c, s.it);
      case 'restyle':
      case 'swap':
        return this.restyle(c, s.it);
    }
  }

  private *drawBox(c: Cursor, it: SwarmItem, isImg = false): Generator<undefined, void, number> {
    c.shape = 'cross';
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
        k = Math.min(1, k + (((yield undefined) || 0) * this.tempo) / 0.35);
        const e = easeOut(k);
        it.draw = { w: w0 + (it.w - w0) * e, h: h0 + (it.h - h0) * e };
        bump(it);
      }
    }
    it.draw = null;
    bump(it);
    c.shape = 'arrow';
    yield* this.wait(rand(0.12, 0.2));
    it.styled = true;
    bump(it);
    yield* this.waitReal(isImg ? (it.w <= 48 && it.h <= 48 ? 0.14 : 0.22) : 0.12);
    c.ov = null;
    it.done = true;
    bump(it);
  }

  private *drawLine(c: Cursor, it: SwarmItem): Generator<undefined, void, number> {
    if (!it.pts || !it.pts.length) return;
    c.shape = 'pen-add';
    yield* this.moveTo(c, it.pts[0]);
    yield* this.click(c);
    it.vis = true;
    it.edit = true;
    it.placed = 1;
    it.owner = c;
    bump(it);
    this.editLines.add(it);
    c.shape = 'pen';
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

  private *drawText(c: Cursor, it: SwarmItem, guide: Guide | null, grow: boolean): Generator<undefined, void, number> {
    if (!it.tb) return;
    if (guide) {
      if (guide.axis === 'x') {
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
    c.shape = 'cross';
    yield* this.moveTo(c, { x: b0.x, y: b0.y });
    const lineH = Math.min(b0.h, lh * it.scale);
    if (b0.w < 140 && it.tb.h < lh * 1.6) {
      yield* this.click(c);
    } else {
      c.press = 1;
      const ghost: Box = { x: b0.x, y: b0.y, w: 0, h: 0 };
      c.ov = () => [{ t: 'box', b: ghost, handles: true, badge: `${Math.round(ghost.w)} × ${Math.round(ghost.h)}`, rulerLines: true }];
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
    c.shape = 'ibeam';
    c.ov = () => [{ t: 'box', b: this.bounds(it) }];
    yield* this.moveTo(c, { x: c.x + rand(-22, 10), y: c.y + rand(8, 22) }, { speed: 1.5 });
    yield* this.typeText(it);
    yield* this.wait(0.08);
    it.editing = false;
    bump(it);
    c.shape = 'arrow';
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
      while (guide.task.state !== 'done' && waited < 1.1) {
        waited += ((yield undefined) || 0) * this.tempo;
      }
      if (guide.task.state !== 'done') guide = null;
    }

    if (guide) {
      const u = this.bounds(it);
      const a = { x: u.x + Math.min(u.w * 0.4, 54) + rand(-6, 6), y: u.y + Math.min(u.h * 0.5, 20) };
      yield* this.moveTo(c, a);
      c.press = 1;
      const p = { x: a.x - it.dx, y: a.y - it.dy };
      const m = {
        x: p.x + (guide.axis === 'x' ? -rand(2, 5) : rand(-6, 6)),
        y: p.y + (guide.axis === 'y' ? -rand(2, 5) : rand(-3, 3))
      };
      const drag = () => {
        let h = c.x - p.x;
        let v = c.y - p.y;
        if (guide && guide.axis === 'x' && Math.abs(h) < 9) {
          if (h !== 0 && it.dx !== 0) guide.flash = 1;
          h = 0;
        }
        if (guide && guide.axis === 'y' && Math.abs(v) < 9) {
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
        k = Math.min(1, k + (((yield undefined) || 0) * this.tempo) / 0.22);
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

  private *dragGuide(c: Cursor, g: Guide): Generator<undefined, void, number> {
    this.rulers.want += 1;
    try {
      const r = rand(-0.14, 0.14);
      const from = (): Pt => {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const base =
          g.axis === 'x'
            ? { x: 10, y: vh * (0.45 + r) }
            : { x: vw * 0.3 + r * 180, y: 10 };
        return g.layer === 'world' ? this.fromViewport(base.x, base.y) : base;
      };
      c.shape = 'arrow';
      yield* this.moveTo(c, from);
      while (this.rulers.t < 0.9 && window.innerWidth >= 480) yield undefined;
      c.press = 1;
      c.shape = g.axis === 'x' ? 'ew' : 'ns';
      g.vis = true;
      g.dragging = true;
      g.op = 1;
      const upd = () => {
        g.cur = g.axis === 'x' ? c.x : c.y;
      };
      upd();
      const to = (): Pt => {
        const s = from();
        return g.axis === 'x' ? { x: g.pos, y: s.y + 36 } : { x: s.x + 28, y: g.pos };
      };
      yield* this.moveTo(c, to, { speed: 0.72, drag: true, onStep: upd });
      g.cur = g.pos;
      g.dragging = false;
      c.shape = 'arrow';
      yield* this.wait(0.18);
    } finally {
      this.rulers.want -= 1;
    }
  }

  private *duplicate(c: Cursor, g: DupGroup, k: number): Generator<undefined, void, number> {
    const dst = g.dst[k];
    let src = g.src;
    const cand = [g.src, ...g.dst.filter((d) => d.task.state === 'done')];
    const dd = (a: { box: Box }) => Math.hypot(a.box.x - dst.box.x, a.box.y - dst.box.y);
    for (const s of cand) if (dd(s) < dd(src)) src = s;
    const sb = this.unionBounds(src.items);
    c.shape = 'arrow';
    const u = { x: sb.x + Math.min(sb.w * 0.45, 70) + rand(-6, 6), y: sb.y + Math.min(sb.h * 0.45, 30) + rand(-4, 4) };
    yield* this.moveTo(c, u);
    yield* this.click(c);
    c.ov = () => [{ t: 'box', b: sb, handles: true, badge: `${Math.round(sb.w)} × ${Math.round(sb.h)}` }];
    yield* this.wait(rand(0.1, 0.18));
    c.shape = 'dup';
    yield* this.wait(0.08);
    c.press = 1;

    const ox = src.box.x - dst.box.x;
    const oy = src.box.y - dst.box.y;
    for (const it of dst.items) {
      it.vis = true;
      it.mode = 'master';
      it.dx = ox;
      it.dy = oy;
      if (it.kind === 'rect' || it.kind === 'image') {
        it.styled = true;
        it.draw = null;
      }
      if (it.kind === 'line' && it.pts) {
        it.placed = it.pts.length;
      }
      bump(it);
    }

    const m = { x: u.x - ox, y: u.y - oy };
    c.ov = () => {
      const cb = this.unionBounds(dst.items);
      const h: OverlayEntry[] = [
        { t: 'box', b: sb, color: 'red' },
        { t: 'box', b: cb, color: 'red' }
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
      if (!it.editTask) it.mode = 'own';
      if (it.kind === 'text' && it.mode === 'own') it.shown = it.total;
      bump(it);
    }
    yield* this.wait(0.06);
    c.shape = 'arrow';
    c.ov = () => {
      const cb = this.unionBounds(dst.items);
      return [{ t: 'box', b: cb, handles: true, badge: `${Math.round(cb.w)} × ${Math.round(cb.h)}` }];
    };
    yield* this.wait(0.22);
    for (const it of dst.items) {
      if (!it.editTask) {
        it.done = true;
        bump(it);
      }
    }
  }

  private spacing(a: Box, b: Box): OverlayMeasureItem | null {
    const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    if (oy > 0) {
      const y = Math.max(a.y, b.y) + oy / 2;
      const [l, r] = a.x < b.x ? [a, b] : [b, a];
      const gap = r.x - (l.x + l.w);
      if (gap > 0) return { t: 'measure', a: { x: l.x + l.w, y }, b: { x: r.x, y }, label: String(Math.round(gap)) };
    } else if (ox > 0) {
      const x = Math.max(a.x, b.x) + ox / 2;
      const [t, btm] = a.y < b.y ? [a, b] : [b, a];
      const gap = btm.y - (t.y + t.h);
      if (gap > 0) return { t: 'measure', a: { x, y: t.y + t.h }, b: { x, y: btm.y }, label: String(Math.round(gap)) };
    }
    return null;
  }

  private *editText(c: Cursor, it: SwarmItem): Generator<undefined, void, number> {
    c.shape = 'arrow';
    const b = this.bounds(it);
    const lh = it.lh || 18;
    yield* this.moveTo(c, { x: b.x + Math.min(b.w * 0.5, 50) + rand(-5, 5), y: b.y + Math.min(lh, b.h) * 0.55 });
    yield* this.click(c);
    it.selAll = true;
    it.editing = true;
    bump(it);
    c.shape = 'ibeam';
    c.ov = () => [{ t: 'box', b: this.bounds(it) }];
    yield* this.wait(rand(0.14, 0.24));
    it.mode = 'own';
    it.selAll = false;
    it.shown = 0;
    bump(it);
    yield* this.typeText(it);
    yield* this.wait(0.06);
    it.editing = false;
    bump(it);
    c.shape = 'arrow';
    c.ov = () => [this.selection(it)];
    yield* this.wait(0.18);
    c.ov = null;
    it.done = true;
    bump(it);
  }

  private *restyle(c: Cursor, it: SwarmItem): Generator<undefined, void, number> {
    c.shape = 'arrow';
    const b = this.bounds(it);
    yield* this.moveTo(c, { x: b.x + Math.min(b.w * 0.5, 55) + rand(-5, 5), y: b.y + Math.min(b.h * 0.5, 28) + rand(-4, 4) });
    yield* this.click(c);
    c.ov = () => [this.selection(it)];
    yield* this.wait(rand(0.1, 0.18));
    it.mode = 'own';
    bump(it);
    yield* this.wait(0.24);
    c.ov = null;
    it.done = true;
    bump(it);
  }
}

// ---------------------------------------------------------------- controller

function restoreWelcomeCueLabel(): void {
  const cue = document.getElementById('welcomeEnterCue');
  const lbl = document.getElementById('welcomeEnterLabel');
  if (!cue || !lbl) return;
  lbl.textContent = cue.getAttribute('data-default-label') || 'Click anywhere to enter';
}

export function initSwarmCursorsEffect(): SwarmBuildController {
  const noop: SwarmBuildController = {
    runWelcomePhase: () => {},
    runHeroBuildPhase: () => {},
    runBentoEncorePhase: () => {},
    skip: () => {}
  };

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.classList.remove('swarm-boot-white');
    return noop;
  }

  let view: SwarmView | null = null;
  let engine: SwarmEngine | null = null;
  let rafId: number | null = null;
  let lastNow = 0;
  let sessionSeq = 0;
  let timers: ReturnType<typeof setTimeout>[] = [];
  let activeMode: 'idle' | 'welcome' | 'build' = 'idle';

  function clearAllTimers(): void {
    while (timers.length) {
      const id = timers.pop();
      if (id !== undefined) clearTimeout(id);
    }
  }

  function after(ms: number, seq: number, fn: () => void): void {
    const id = setTimeout(() => {
      if (seq === sessionSeq) fn();
    }, ms);
    timers.push(id);
  }

  function clearBodyFlags(): void {
    document.documentElement.classList.remove('swarm-boot-white');
    document.body.classList.remove(
      'swarm-capturing',
      'swarm-rebuilding',
      'swarm-welcome-hidden',
      'swarm-welcome-staging',
      'swarm-welcome-revealing',
      'swarm-wg-frame',
      'swarm-wg-top',
      'swarm-wg-scythe',
      'swarm-wg-brand',
      'swarm-wg-cta'
    );
    restoreWelcomeCueLabel();
  }

  function ensureRunning(): { v: SwarmView; e: SwarmEngine } {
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
    view.host.style.opacity = '1';
    if (rafId === null) {
      lastNow = performance.now();
      const loop = (now: number) => {
        if (!view || !engine) {
          rafId = null;
          return;
        }
        const dt = Math.min(0.05, Math.max(0.002, (now - lastNow) / 1000));
        lastNow = now;
        try {
          engine.step(dt);
          view.render(engine);
        } catch (err) {
          console.error('[swarm-cursors]', err);
          teardownImmediate();
          return;
        }
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }
    return { v: view, e: engine };
  }

  function teardownImmediate(): void {
    sessionSeq += 1;
    clearAllTimers();
    activeMode = 'idle';
    clearBodyFlags();
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (view) {
      view.setActiveBuildMode(false);
      view.setCanvasBg('none');
      view.resetStage();
      view.host.remove();
      view = null;
    }
    engine = null;
  }

  function finishBuildGracefully(seq: number): void {
    if (seq !== sessionSeq) return;
    activeMode = 'idle';
    document.body.classList.remove(
      'swarm-rebuilding',
      'swarm-capturing',
      'swarm-welcome-hidden',
      'swarm-welcome-staging',
      'swarm-welcome-revealing',
      'swarm-wg-frame',
      'swarm-wg-top',
      'swarm-wg-scythe',
      'swarm-wg-brand',
      'swarm-wg-cta'
    );
    restoreWelcomeCueLabel();
    if (!view || !engine) return;
    view.setActiveBuildMode(false);
    view.setCanvasBg('none');
    engine.releaseAll();
    after(180, seq, () => {
      if (view) view.host.style.opacity = '0';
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

  let lastMouse: Pt | null = null;
  window.addEventListener(
    'pointermove',
    (e: PointerEvent) => {
      lastMouse = { x: e.clientX, y: e.clientY };
      if (engine) engine.mouse = lastMouse;
    },
    { passive: true }
  );
  document.documentElement.addEventListener('pointerleave', () => {
    lastMouse = null;
    if (engine) engine.mouse = null;
  });

  window.addEventListener('resize', () => {
    view?.measure();
  });

  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape' && activeMode !== 'idle') {
      skip();
    }
  });

  function runWelcomePhase(): void {
    const seq = ++sessionSeq;
    clearAllTimers();
    clearBodyFlags();
    const { v, e } = ensureRunning();
    activeMode = 'welcome';
    document.body.classList.add('swarm-welcome-hidden', 'swarm-welcome-staging');
    v.resetStage();
    v.setCanvasBg('white', true);
    v.setLightTheme(true);
    v.setActiveBuildMode(true);
    e.onComplete = null;
    e.onWelcomeReady = () => {
      if (seq !== sessionSeq) return;
      // Welcome stays in live Boids orbit until user clicks #welcomeOverlay
    };
    e.startWelcomeBuild();
  }

  function runFullWebsiteBuild(): void {
    const carry = engine ? engine.snapshotCursors() : undefined;
    const seq = ++sessionSeq;
    clearAllTimers();
    clearBodyFlags();

    window.scrollTo({ top: 0, behavior: 'instant' });
    const { v, e } = ensureRunning();
    activeMode = 'build';
    v.resetStage();
    v.setCanvasBg('white', true);
    v.setLightTheme(true);
    v.setActiveBuildMode(true);

    // Wait briefly for .profile-entered layout & white fade-in, then capture full document (Hero + Bento)
    after(120, seq, () => {
      v.measure();
      window.scrollTo({ top: 0, behavior: 'instant' });
      document.body.classList.add('swarm-capturing');
      document.getElementById('nguyenBento')?.classList.add('is-revealed');
      void document.body.offsetHeight;

      let model: DocumentModel;
      try {
        model = captureFullDocumentModel();
      } catch (err) {
        console.error('[swarm-cursors] full capture failed', err);
        teardownImmediate();
        return;
      } finally {
        document.body.classList.remove('swarm-capturing');
      }

      if (!model.tasks.length) {
        teardownImmediate();
        return;
      }
      document.body.classList.add('swarm-rebuilding');
      v.mount(model);
      e.onComplete = () => {
        after(550, seq, () => finishBuildGracefully(seq));
      };
      e.startFullBuild(model, carry);
    });

    // Safety watchdog so live foreground can never stay hidden
    after(32000, seq, () => {
      finishBuildGracefully(seq);
    });
  }

  function runHeroBuildPhase(): void {
    runFullWebsiteBuild();
  }

  function runBentoEncorePhase(): void {
    runFullWebsiteBuild();
  }

  function skip(): void {
    if (activeMode === 'idle' && !view) {
      clearBodyFlags();
      return;
    }
    const seq = ++sessionSeq;
    clearAllTimers();
    activeMode = 'idle';
    clearBodyFlags();
    if (view) {
      view.setActiveBuildMode(false);
      view.setCanvasBg('none');
      view.setPopupOpen(false);
      view.setWelcomeCaption(null);
      view.host.style.opacity = '0';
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

  const replayBtn = document.getElementById('replayAiBuildBtn') as HTMLButtonElement | null;
  if (replayBtn) {
    replayBtn.addEventListener('click', () => {
      runFullWebsiteBuild();
    });
  }

  return { runWelcomePhase, runHeroBuildPhase, runBentoEncorePhase, skip };
}
