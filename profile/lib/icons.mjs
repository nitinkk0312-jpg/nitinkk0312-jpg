import * as si from 'simple-icons';

const SI_MAP = {
  java: si.siOpenjdk,
  python: si.siPython,
  'c++': si.siCplusplus,
  c: si.siC,
  html5: si.siHtml5,
  react: si.siReact,
  git: si.siGit,
  github: si.siGithub,
  vercel: si.siVercel,
  numpy: si.siNumpy,
  javascript: si.siJavascript,
  'next.js': si.siNextdotjs,
  instagram: si.siInstagram,
  email: si.siGmail,
};

// Simple crisp 24x24 line icons when simple-icons does not include a brand
const LINE_ICONS = {
  'power bi': `
    <rect x="4" y="13" width="3.5" height="7" rx="0.8" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <rect x="10.25" y="9" width="3.5" height="11" rx="0.8" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <rect x="16.5" y="4" width="3.5" height="16" rx="0.8" fill="none" stroke="currentColor" stroke-width="1.8"/>
  `,
  canva: `
    <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <path d="M15.2 9.2a4.2 4.2 0 1 0 0 5.6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  'adobe photoshop': `
    <rect x="3.5" y="3.5" width="17" height="17" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <path d="M7.5 16V8h2.6a2.2 2.2 0 0 1 0 4.4H7.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M16.2 11.4c-.5-.5-1.2-.7-1.9-.5-.7.2-1.1.7-1 1.3.1.6.7.9 1.5 1.1.9.2 1.5.6 1.5 1.4 0 .8-.7 1.3-1.7 1.3-.8 0-1.5-.3-1.9-.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
  `,
  'adobe acrobat': `
    <path d="M6 3.5h8.5L19 8v12.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-17a1 1 0 0 1 1-1Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M14 3.5V8.5h5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>
    <path d="M8.5 16.5c1.8-3.8 3-6.5 3.5-8 .5 1.5 1.7 4.2 3.5 8-2.2-.8-4.8-.8-7 0Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
  `,
  linkedin: `
    <rect x="3.5" y="3.5" width="17" height="17" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <circle cx="8" cy="8.2" r="1" fill="currentColor"/>
    <path d="M8 11v5.5M11.5 16.5V11m0 2c0-1.4 1.1-2.2 2.4-2.2s2.1.8 2.1 2.2v3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  default: `
    <rect x="4" y="4" width="16" height="16" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <path d="M9 9l-2.5 3L9 15M15 9l2.5 3-2.5 3M13 8l-2 8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
  `,
};

/**
 * Returns an inline <g> icon scaled into a `size`x`size` box at (x, y) using `color`.
 */
export function renderIcon(name, x, y, size, color) {
  const key = String(name ?? '').trim().toLowerCase();
  const icon = SI_MAP[key];
  const scale = size / 24;

  if (icon) {
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})" fill="${color}"><path d="${icon.path}"/></g>`;
  }

  const lineMarkup = LINE_ICONS[key] ?? LINE_ICONS.default;
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})" color="${color}">${lineMarkup}</g>`;
}
