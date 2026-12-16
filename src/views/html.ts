/** Escapes dynamic values for safe HTML text and attribute interpolation. */
export function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Renders a Font Awesome class, image URL, or inline SVG icon safely. */
export function renderIcon(iconStr?: string, extraClass?: string): string {
  if (!iconStr) return '';
  const cls = extraClass ? ` ${esc(extraClass)}` : '';
  const trimmed = iconStr.trim();
  if (trimmed.startsWith('<svg')) {
    return `<span class="svg-icon${cls}">${trimmed}</span>`;
  }
  if (/^https?:\/\/.+\.(svg|png|jpg|jpeg|gif|webp)/i.test(trimmed) || (/^https?:\/\//i.test(trimmed) && trimmed.endsWith('.svg'))) {
    return `<img class="svg-icon${cls}" src="${esc(trimmed)}" alt="icon">`;
  }
  return `<i class="${esc(trimmed)}${cls}"></i>`;
}
