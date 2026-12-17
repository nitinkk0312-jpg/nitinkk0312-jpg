import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FONT_DIR = path.resolve(__dirname, '../../node_modules/@fontsource/jetbrains-mono/files');

let regularFontBuf = null;
let boldFontBuf = null;

async function loadFonts() {
  if (!regularFontBuf) {
    regularFontBuf = await fs.readFile(path.join(FONT_DIR, 'jetbrains-mono-latin-400-normal.woff2'));
  }
  if (!boldFontBuf) {
    boldFontBuf = await fs.readFile(path.join(FONT_DIR, 'jetbrains-mono-latin-700-normal.woff2'));
  }
}

/**
 * Builds @font-face CSS with JetBrains Mono subsetted strictly to the characters used in the card.
 */
export async function buildFontFaceCss(textUsed, { includeBold = true } = {}) {
  await loadFonts();
  const uniqueChars = [...new Set([...String(textUsed), ' '])].join('');

  const regularSub = await subsetFont(regularFontBuf, uniqueChars, { targetFormat: 'woff2' });
  const regularB64 = Buffer.from(regularSub).toString('base64');

  let css = `
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400;
      src: url('data:font/woff2;base64,${regularB64}') format('woff2');
    }
  `;

  if (includeBold) {
    const boldSub = await subsetFont(boldFontBuf, uniqueChars, { targetFormat: 'woff2' });
    const boldB64 = Buffer.from(boldSub).toString('base64');
    css += `
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 700;
      src: url('data:font/woff2;base64,${boldB64}') format('woff2');
    }
    `;
  }

  return css;
}
