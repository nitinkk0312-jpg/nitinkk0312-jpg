import crypto from 'node:crypto';

export const THEMES = {
  light: {
    mode: 'light',
    bg: '#FBF3EC',
    border: '#EAD3CC',
    text: '#1E0B0C',
    secondary: '#7A5E5A',
    // Empty -> full (levels 0..4)
    squares: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
    // 7 shades for avatar: level 0 (empty) + 6 foreground shades (lightest -> darkest)
    avatarShades: ['#F1E2DD', '#F9DAD5', '#F7C6BF', '#F08A80', '#E1141A', '#B80F14', '#9A0B10'],
    accent: '#E1141A',
    accentSoft: '#F7C6BF',
    surface: '#F4EAE2',
  },
  dark: {
    mode: 'dark',
    bg: '#140A0B',
    border: '#2E1A1C',
    text: '#FBF3EC',
    secondary: '#A98F8B',
    // Empty -> full (levels 0..4)
    squares: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
    // 7 shades for avatar: level 0 (empty) + 6 foreground shades (darkest -> brightest, flipped for dark mode!)
    avatarShades: ['#24100F', '#420B0E', '#5A0D12', '#9A1218', '#C9141A', '#E1141A', '#FF5A5E'],
    accent: '#FF5A5E',
    accentSoft: '#5A0D12',
    surface: '#1D0F10',
  },
};

export function escXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function shortHash(text) {
  return crypto.createHash('sha256').update(String(text)).digest('hex').slice(0, 7);
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function wrapText(text, maxChars) {
  const words = String(text ?? '').trim().split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}
