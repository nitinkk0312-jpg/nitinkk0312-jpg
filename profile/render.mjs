import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import { THEMES, escXml, shortHash, wrapText } from './lib/theme.mjs';
import { buildFontFaceCss } from './lib/font.mjs';
import { renderIcon } from './lib/icons.mjs';
import { buildSampleData, computeStreaks, levelToIndex } from './lib/sample.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const AVATAR_PATH = path.join(__dirname, 'avatar.jpg');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT_DIR, 'README.md');

const LOOP_SEC = 12;

/**
 * Reads profile/avatar.jpg directly without resizing, re-compressing, or altering colors.
 */
async function loadOriginalAvatar() {
  const buf = await fs.readFile(AVATAR_PATH);
  const meta = await sharp(buf).metadata();
  const mime = meta.format === 'png' ? 'image/png' : 'image/jpeg';
  return {
    dataUri: `data:${mime};base64,${buf.toString('base64')}`,
    width: meta.width || 439,
    height: meta.height || 551,
  };
}

function wrapSvg({ width, height, fontCss, extraCss, body }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img">
  <style>
    ${fontCss}
    text {
      font-family: 'JetBrains Mono', monospace;
    }
    .sans {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
    }
    .pop { opacity: 1; }
    .drop { opacity: 1; }
    .flip { opacity: 1; }
    .fade { opacity: 1; }
    ${extraCss}
  </style>
  ${body}
</svg>
`;
}

async function renderHeaderCard(config, avatar, theme) {
  const width = 1280;
  const height = 420;
  const isDark = theme.mode === 'dark';

  // Sophisticated navy, white, and electric-blue palette
  const palette = isDark
    ? {
        bgStart: '#0A1120',
        bgEnd: '#0F1A30',
        border: '#1E2D4A',
        glow: '#2563EB',
        namePrimary: '#FFFFFF',
        accent: '#38BDF8',
        subtitle: '#E2E8F0',
        secondary: '#94A3B8',
        divider: '#1E2D4A',
        photoBorder: '#2C4166',
        shadowColor: '#020617',
        shadowOpacities: [0.42, 0.28, 0.16],
      }
    : {
        bgStart: '#FFFFFF',
        bgEnd: '#F3F7FC',
        border: '#D5E0EE',
        glow: '#2563EB',
        namePrimary: '#0B1938',
        accent: '#2563EB',
        subtitle: '#1E293B',
        secondary: '#475569',
        divider: '#DCE5F0',
        photoBorder: '#CBD8E8',
        shadowColor: '#0B1938',
        shadowOpacities: [0.10, 0.06, 0.03],
      };

  // Preserve exact original aspect ratio (439:551 -> 271x340)
  const photoH = 340;
  const photoW = Math.round(photoH * (avatar.width / avatar.height));
  const photoX = 52;
  const photoY = Math.round((height - photoH) / 2);

  const contentX = photoX + photoW + 56;
  const firstName = String(config.name || 'NITIN').toUpperCase();
  const lastName = 'KASHYAP';
  const subtitleText = 'B.Tech CSE | Data Science';
  const locText = config.location || 'Lucknow, India';
  const handleText = `@${config.username}`;

  // Keep JetBrains Mono subsetted for the handle text
  const fontCss = await buildFontFaceCss(handleText);

  const body = `
    <defs>
      <linearGradient id="hdr-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${palette.bgStart}"/>
        <stop offset="100%" stop-color="${palette.bgEnd}"/>
      </linearGradient>
      <radialGradient id="hdr-glow" cx="0.88" cy="0.18" r="0.55">
        <stop offset="0%" stop-color="${palette.glow}" stop-opacity="${isDark ? '0.16' : '0.07'}"/>
        <stop offset="100%" stop-color="${palette.glow}" stop-opacity="0"/>
      </radialGradient>
      <clipPath id="avatar-clip" clipPathUnits="userSpaceOnUse">
        <rect x="${photoX}" y="${photoY}" width="${photoW}" height="${photoH}" rx="16"/>
      </clipPath>
    </defs>

    <!-- Header card background -->
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="16" fill="url(#hdr-bg)" stroke="${palette.border}" stroke-width="1.5"/>
    <rect x="2" y="2" width="${width - 4}" height="${height - 4}" rx="15" fill="url(#hdr-glow)"/>

    <!-- Professional soft layered drop shadow beneath the photo card (no filter on photo) -->
    <rect x="${photoX - 2}" y="${photoY + 10}" width="${photoW + 4}" height="${photoH + 2}" rx="18" fill="${palette.shadowColor}" fill-opacity="${palette.shadowOpacities[2]}"/>
    <rect x="${photoX - 1}" y="${photoY + 6}" width="${photoW + 2}" height="${photoH}" rx="17" fill="${palette.shadowColor}" fill-opacity="${palette.shadowOpacities[1]}"/>
    <rect x="${photoX}" y="${photoY + 3}" width="${photoW}" height="${photoH}" rx="16" fill="${palette.shadowColor}" fill-opacity="${palette.shadowOpacities[0]}"/>

    <!-- Sharp original portrait with preserved natural colors and exact aspect ratio -->
    <image href="${avatar.dataUri}" xlink:href="${avatar.dataUri}" x="${photoX}" y="${photoY}" width="${photoW}" height="${photoH}" clip-path="url(#avatar-clip)" preserveAspectRatio="xMidYMid meet"/>
    <rect x="${photoX}" y="${photoY}" width="${photoW}" height="${photoH}" rx="16" fill="none" stroke="${palette.photoBorder}" stroke-width="1.5"/>

    <!-- Professional Name Section -->
    <text class="sans" x="${contentX}" y="168" font-size="48" font-weight="800" letter-spacing="1.2">
      <tspan fill="${palette.namePrimary}">${escXml(firstName)} </tspan><tspan fill="${palette.accent}">${escXml(lastName)}</tspan>
    </text>

    <!-- Accent divider -->
    <rect x="${contentX}" y="192" width="60" height="4" rx="2" fill="${palette.accent}"/>
    <line x1="${contentX + 72}" y1="194" x2="1224" y2="194" stroke="${palette.divider}" stroke-width="1.5"/>

    <!-- Subtitle -->
    <text class="sans" x="${contentX}" y="240" font-size="23" font-weight="600" letter-spacing="0.2" fill="${palette.subtitle}">${escXml(subtitleText)}</text>

    <!-- Location & GitHub handle -->
    <g transform="translate(${contentX}, 268)">
      <g transform="translate(0, 2) scale(0.75)" fill="none" stroke="${palette.accent}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10Z"/>
        <circle cx="12" cy="11" r="2.2"/>
      </g>
      <text class="sans" x="26" y="16" font-size="17" font-weight="500" fill="${palette.secondary}">${escXml(locText)}<tspan fill="${isDark ? '#475569' : '#CBD5E1'}">   |   </tspan><tspan font-family="'JetBrains Mono', monospace" font-size="14">${escXml(handleText)}</tspan></text>
    </g>
  `;

  return wrapSvg({ width, height, fontCss, extraCss: '', body });
}

async function renderAboutCard(config, theme) {
  const width = 1280;
  const commits = config.about ?? [];
  const rowH = 44;
  const startY = 86;
  const height = startY + commits.length * rowH + 26;

  const headerTitle = '$ git log --graph --oneline';
  const branchTag = '(HEAD -> main)';

  const rowsSvg = [];
  let textUsed = headerTitle + branchTag;

  const lineStartY = startY + 8;
  const lineEndY = startY + Math.max(0, commits.length - 1) * rowH + 8;
  const lineLen = Math.max(1, lineEndY - lineStartY);

  commits.forEach((item, idx) => {
    const y = startY + idx * rowH;
    const hash = shortHash(`${item.message}|${item.date}|${idx}`);
    const delay = (0.2 + idx * 0.28).toFixed(2);
    const isHead = idx === 0;
    const msg = item.message ?? '';
    const date = item.date ?? '';
    textUsed += hash + msg + date;

    const headBadge = isHead
      ? `<text x="164" y="${y + 13}" font-size="14" font-weight="700" fill="${theme.accent}">${escXml(branchTag)}</text>`
      : '';
    const msgX = isHead ? 298 : 164;

    rowsSvg.push(`
      <g class="fade" style="animation-delay:${delay}s">
        <rect x="46" y="${y + 1}" width="14" height="14" rx="3" fill="${isHead ? theme.squares[4] : theme.squares[2]}" stroke="${theme.bg}" stroke-width="2"/>
        <text x="78" y="${y + 13}" font-size="14" font-weight="700" fill="${theme.secondary}">${hash}</text>
        ${headBadge}
        <text x="${msgX}" y="${y + 13}" font-size="15" font-weight="${isHead ? '700' : '400'}" fill="${theme.text}">${escXml(msg)}</text>
        <text x="1238" y="${y + 13}" font-size="13" font-weight="400" text-anchor="end" fill="${theme.secondary}">${escXml(date)}</text>
      </g>
    `);
  });

  const fontCss = await buildFontFaceCss(textUsed);
  const extraCss = `
    @keyframes drawBranch {
      0%, 2% { stroke-dashoffset: ${lineLen}; }
      18%, 84% { stroke-dashoffset: 0; }
      92%, 100% { stroke-dashoffset: ${lineLen}; }
    }
    @keyframes fadeRow {
      0%, 3% { opacity: 0; transform: translateX(-8px); }
      10%, 84% { opacity: 1; transform: translateX(0); }
      90%, 100% { opacity: 0; transform: translateX(-8px); }
    }
    @media (prefers-reduced-motion: no-preference) {
      .branch-line {
        stroke-dasharray: ${lineLen};
        stroke-dashoffset: 0;
        animation: drawBranch ${LOOP_SEC}s ease-out infinite both;
      }
      .fade { animation: fadeRow ${LOOP_SEC}s ease-out infinite both; }
    }
  `;

  const body = `
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1.5"/>
    <rect x="38" y="26" width="12" height="12" rx="2.5" fill="${theme.accent}"/>
    <text x="60" y="37" font-size="15" font-weight="700" fill="${theme.secondary}">${escXml(headerTitle)}</text>
    <line class="branch-line" x1="53" y1="${lineStartY}" x2="53" y2="${lineEndY}" stroke="${theme.squares[2]}" stroke-width="3" stroke-linecap="round"/>
    ${rowsSvg.join('\n    ')}
  `;

  return wrapSvg({ width, height, fontCss, extraCss, body });
}

async function renderStackCard(config, theme) {
  const width = 1280;
  const tools = config.stack ?? [];
  const cols = 8;
  const rows = Math.ceil(tools.length / cols);
  const tileW = 134;
  const tileH = 104;
  const gap = 18;
  const startX = 41;
  const startY = 74;
  const height = startY + rows * tileH + (rows - 1) * gap + 32;

  const title = '// TECH STACK';
  const countLabel = `${tools.length} tools`;
  let textUsed = title + countLabel;

  const tiles = tools.map((tool, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = startX + c * (tileW + gap);
    const y = startY + r * (tileH + gap);
    const delay = (idx * 0.08).toFixed(2);
    const shortName = tool.length > 13 ? tool.replace('Adobe ', '') : tool;
    textUsed += shortName;

    return `
      <g class="flip" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="10" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1.2"/>
        <rect x="${x + tileW - 14}" y="${y + 8}" width="6" height="6" rx="1.5" fill="${theme.squares[(idx % 4) + 1]}"/>
        ${renderIcon(tool, x + (tileW - 32) / 2, y + 20, 32, theme.text)}
        <text x="${x + tileW / 2}" y="${y + 82}" font-size="12" font-weight="700" text-anchor="middle" fill="${theme.text}">${escXml(shortName)}</text>
      </g>
    `;
  });

  const fontCss = await buildFontFaceCss(textUsed);
  const extraCss = `
    @keyframes flipTile {
      0%, 2% { opacity: 0; transform: scaleX(0.15) scaleY(0.9); }
      9%, 84% { opacity: 1; transform: scaleX(1) scaleY(1); }
      90%, 100% { opacity: 0; transform: scaleX(0.15) scaleY(0.9); }
    }
    @media (prefers-reduced-motion: no-preference) {
      .flip {
        transform-box: fill-box;
        transform-origin: center;
        animation: flipTile ${LOOP_SEC}s ease-out infinite both;
      }
    }
  `;

  const body = `
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1.5"/>
    <rect x="41" y="26" width="12" height="12" rx="2.5" fill="${theme.accent}"/>
    <text x="62" y="37" font-size="15" font-weight="700" fill="${theme.secondary}">${escXml(title)}</text>
    <text x="1239" y="37" font-size="13" font-weight="400" text-anchor="end" fill="${theme.secondary}">${escXml(countLabel)}</text>
    ${tiles.join('\n    ')}
  `;

  return wrapSvg({ width, height, fontCss, extraCss, body });
}

async function renderStatsCard(data, theme) {
  const width = 630;
  const height = 340;
  const title = '// GITHUB STATS';
  const sampleTag = data.isSample ? 'Sample data' : '';

  const metrics = [
    { label: 'Commits', value: data.stats.commits },
    { label: 'PRs', value: data.stats.prs },
    { label: 'Issues', value: data.stats.issues },
    { label: 'Stars', value: data.stats.stars },
    { label: 'Repos', value: data.stats.repos },
  ];

  let textUsed = title + sampleTag;
  const maxBlocks = 10;
  const blockW = 54;
  const blockH = 14;
  const blockGap = 4;
  const baseY = 274;
  const colSpacing = 108;
  const startX = 68;

  const colsSvg = [];
  metrics.forEach((m, idx) => {
    const x = startX + idx * colSpacing;
    const count = m.value <= 0 ? 1 : Math.min(maxBlocks, Math.max(1, Math.round(Math.log10(m.value + 1) * 3.4)));
    const valStr = String(m.value);
    textUsed += m.label + valStr;

    for (let b = 0; b < count; b++) {
      const y = baseY - (b + 1) * (blockH + blockGap);
      const shadeIdx = Math.min(4, Math.floor((b / maxBlocks) * 4) + 1);
      const delay = (idx * 0.14 + b * 0.06).toFixed(2);
      colsSvg.push(
        `<rect class="drop" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="3" fill="${theme.squares[shadeIdx]}"/>`
      );
    }

    const topY = baseY - count * (blockH + blockGap) - 10;
    const numDelay = (idx * 0.14 + count * 0.06 + 0.08).toFixed(2);
    colsSvg.push(
      `<text class="fade" style="animation-delay:${numDelay}s" x="${x + blockW / 2}" y="${topY}" font-size="15" font-weight="700" text-anchor="middle" fill="${theme.text}">${escXml(valStr)}</text>`
    );
    colsSvg.push(
      `<text x="${x + blockW / 2}" y="${baseY + 24}" font-size="13" font-weight="400" text-anchor="middle" fill="${theme.secondary}">${escXml(m.label)}</text>`
    );
  });

  const fontCss = await buildFontFaceCss(textUsed);
  const extraCss = `
    @keyframes dropBlock {
      0%, 2% { opacity: 0; transform: translateY(-22px); }
      9%, 84% { opacity: 1; transform: translateY(0); }
      90%, 100% { opacity: 0; transform: translateY(-10px); }
    }
    @keyframes fadeNum {
      0%, 4% { opacity: 0; }
      11%, 84% { opacity: 1; }
      90%, 100% { opacity: 0; }
    }
    @media (prefers-reduced-motion: no-preference) {
      .drop { animation: dropBlock ${LOOP_SEC}s cubic-bezier(0.2, 0.8, 0.2, 1) infinite both; }
      .fade { animation: fadeNum ${LOOP_SEC}s ease-out infinite both; }
    }
  `;

  const body = `
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1.5"/>
    <rect x="30" y="26" width="12" height="12" rx="2.5" fill="${theme.accent}"/>
    <text x="50" y="37" font-size="15" font-weight="700" fill="${theme.secondary}">${escXml(title)}</text>
    ${sampleTag ? `<text x="598" y="37" font-size="12" font-weight="400" text-anchor="end" fill="${theme.secondary}">${escXml(sampleTag)}</text>` : ''}
    <line x1="42" y1="${baseY}" x2="588" y2="${baseY}" stroke="${theme.border}" stroke-width="1.5"/>
    ${colsSvg.join('\n    ')}
  `;

  return wrapSvg({ width, height, fontCss, extraCss, body });
}

async function renderLanguagesCard(data, theme) {
  const width = 630;
  const height = 340;
  const title = '// TOP LANGUAGES';
  const sampleTag = data.isSample ? 'Sample data' : '';

  const rawLangs = data.languages ?? [];
  const totalBytes = rawLangs.reduce((s, l) => s + (l.size ?? 0), 0) || 1;
  const top = rawLangs.slice(0, 4);
  const restSize = rawLangs.slice(4).reduce((s, l) => s + (l.size ?? 0), 0);
  const slices = top.map((l) => ({ name: l.name, size: l.size }));
  if (restSize > 0) slices.push({ name: 'Other', size: restSize });

  // Largest-remainder method so percentages sum to exactly 100
  const exact = slices.map((s) => (s.size / totalBytes) * 100);
  const floors = exact.map((v) => Math.floor(v));
  let rem = 100 - floors.reduce((a, b) => a + b, 0);
  const order = exact
    .map((v, i) => ({ i, frac: v - floors[i] }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < rem; k++) {
    floors[order[k % order.length].i]++;
  }

  const palette = theme.mode === 'light'
    ? ['#9A0B10', '#E1141A', '#F08A80', '#F7C6BF', '#C9B2AD']
    : ['#FF5A5E', '#E1141A', '#9A1218', '#5A0D12', '#4D3233'];

  const langEntries = slices.map((s, i) => ({
    name: s.name,
    pct: floors[i],
    color: palette[i % palette.length],
  })).filter((l) => l.pct > 0);

  // Build 100 cells (10x10)
  const cells = [];
  for (const l of langEntries) {
    for (let k = 0; k < l.pct; k++) {
      cells.push(l.color);
    }
  }
  while (cells.length < 100) cells.push(theme.squares[0]);

  const gridX = 36;
  const gridY = 74;
  const sq = 19;
  const step = 22;

  const rectsSvg = [];
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gridX + c * step;
    const y = gridY + r * step;
    const delay = (i * 0.016).toFixed(3);
    rectsSvg.push(
      `<rect class="pop" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${cells[i]}"/>`
    );
  }

  let textUsed = title + sampleTag;
  const legendSvg = langEntries.map((l, idx) => {
    const ly = 96 + idx * 42;
    const pctText = `${l.pct}%`;
    textUsed += l.name + pctText;
    const delay = (0.3 + idx * 0.14).toFixed(2);
    return `
      <g class="fade" style="animation-delay:${delay}s">
        <rect x="296" y="${ly - 13}" width="16" height="16" rx="3.5" fill="${l.color}"/>
        <text x="322" y="${ly}" font-size="15" font-weight="700" fill="${theme.text}">${escXml(l.name)}</text>
        <text x="588" y="${ly}" font-size="15" font-weight="400" text-anchor="end" fill="${theme.secondary}">${escXml(pctText)}</text>
      </g>
    `;
  });

  const fontCss = await buildFontFaceCss(textUsed);
  const extraCss = `
    @keyframes popSq {
      0%, 2% { opacity: 0; transform: scale(0.35); }
      8%, 84% { opacity: 1; transform: scale(1); }
      90%, 100% { opacity: 0; transform: scale(0.35); }
    }
    @keyframes fadeLeg {
      0%, 3% { opacity: 0; transform: translateX(6px); }
      10%, 84% { opacity: 1; transform: translateX(0); }
      90%, 100% { opacity: 0; transform: translateX(6px); }
    }
    @media (prefers-reduced-motion: no-preference) {
      .pop { transform-box: fill-box; transform-origin: center; animation: popSq ${LOOP_SEC}s ease-out infinite both; }
      .fade { animation: fadeLeg ${LOOP_SEC}s ease-out infinite both; }
    }
  `;

  const body = `
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1.5"/>
    <rect x="30" y="26" width="12" height="12" rx="2.5" fill="${theme.accent}"/>
    <text x="50" y="37" font-size="15" font-weight="700" fill="${theme.secondary}">${escXml(title)}</text>
    ${sampleTag ? `<text x="598" y="37" font-size="12" font-weight="400" text-anchor="end" fill="${theme.secondary}">${escXml(sampleTag)}</text>` : ''}
    ${rectsSvg.join('\n    ')}
    ${legendSvg.join('\n    ')}
  `;

  return wrapSvg({ width, height, fontCss, extraCss, body });
}

async function renderStreakCard(data, theme) {
  const width = 1280;
  const height = 276;
  const title = '// CONTRIBUTION STREAK';
  const sampleTag = data.isSample ? 'Sample data' : '';
  const streak = computeStreaks(data.calendar);
  const weeks = data.calendar?.weeks ?? [];

  const graphX = 36;
  const graphY = 74;
  const sq = 13;
  const step = 16;

  const rectsSvg = [];
  let streakOrder = 0;

  weeks.slice(-53).forEach((week, wIdx) => {
    (week.contributionDays ?? []).forEach((day, dIdx) => {
      const x = graphX + wIdx * step;
      const y = graphY + dIdx * step;
      const lvl = levelToIndex(day.contributionLevel, day.contributionCount);
      const baseDelay = (wIdx * 0.016 + dIdx * 0.01).toFixed(3);
      const isStreakDay = streak.longest.dates.has(day.date);

      rectsSvg.push(
        `<rect class="pop" style="animation-delay:${baseDelay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${theme.squares[lvl]}"/>`
      );

      if (isStreakDay) {
        const sDelay = (1.15 + streakOrder * 0.045).toFixed(3);
        streakOrder++;
        rectsSvg.push(
          `<rect class="streak-hi" style="animation-delay:${sDelay}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${theme.accent}" stroke="${theme.text}" stroke-width="1.2"/>`
        );
      }
    });
  });

  const fmtDate = (iso) => iso || '—';
  const totalStr = String(streak.totalContributions);
  const curStr = `${streak.current.count} days`;
  const curRange = streak.current.count > 0 ? `${fmtDate(streak.current.start)} -> ${fmtDate(streak.current.end)}` : 'No active streak';
  const longStr = `${streak.longest.count} days`;
  const longRange = streak.longest.count > 0 ? `${fmtDate(streak.longest.start)} -> ${fmtDate(streak.longest.end)}` : '—';

  const labels = [
    { k: 'Total Contributions', v: totalStr, sub: 'Past 12 months' },
    { k: 'Current Streak', v: curStr, sub: curRange },
    { k: 'Longest Streak', v: longStr, sub: longRange },
  ];

  let textUsed = title + sampleTag;
  const statsSvg = labels.map((item, idx) => {
    const y = 74 + idx * 60;
    textUsed += item.k + item.v + item.sub;
    return `
      <g class="fade" style="animation-delay:${(0.35 + idx * 0.16).toFixed(2)}s">
        <rect x="910" y="${y}" width="332" height="50" rx="8" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
        <text x="926" y="${y + 21}" font-size="12" font-weight="400" fill="${theme.secondary}">${escXml(item.k)}</text>
        <text x="926" y="${y + 40}" font-size="11" font-weight="400" fill="${theme.secondary}">${escXml(item.sub)}</text>
        <text x="1226" y="${y + 32}" font-size="18" font-weight="700" text-anchor="end" fill="${idx === 2 ? theme.accent : theme.text}">${escXml(item.v)}</text>
      </g>
    `;
  });

  // Legend under graph
  const legendText = 'LessMoreLongest streak';
  textUsed += legendText;
  const legendSvg = `
    <g class="fade" style="animation-delay:0.8s">
      <text x="36" y="216" font-size="11" fill="${theme.secondary}">Less</text>
      ${theme.squares.map((c, i) => `<rect x="${70 + i * 16}" y="206" width="12" height="12" rx="2" fill="${c}"/>`).join('')}
      <text x="156" y="216" font-size="11" fill="${theme.secondary}">More</text>
      <rect x="220" y="206" width="12" height="12" rx="2" fill="${theme.accent}" stroke="${theme.text}" stroke-width="1"/>
      <text x="238" y="216" font-size="11" fill="${theme.secondary}">Longest streak</text>
    </g>
  `;

  const fontCss = await buildFontFaceCss(textUsed);
  const extraCss = `
    @keyframes popDay {
      0%, 2% { opacity: 0; transform: scale(0.3); }
      8%, 84% { opacity: 1; transform: scale(1); }
      90%, 100% { opacity: 0; transform: scale(0.3); }
    }
    @keyframes streakPulse {
      0%, 8% { opacity: 0; transform: scale(0.6); }
      14%, 84% { opacity: 1; transform: scale(1.06); }
      90%, 100% { opacity: 0; transform: scale(0.6); }
    }
    @keyframes fadeStat {
      0%, 3% { opacity: 0; transform: translateY(4px); }
      10%, 84% { opacity: 1; transform: translateY(0); }
      90%, 100% { opacity: 0; transform: translateY(4px); }
    }
    @media (prefers-reduced-motion: no-preference) {
      .pop { transform-box: fill-box; transform-origin: center; animation: popDay ${LOOP_SEC}s ease-out infinite both; }
      .streak-hi { transform-box: fill-box; transform-origin: center; animation: streakPulse ${LOOP_SEC}s ease-out infinite both; }
      .fade { animation: fadeStat ${LOOP_SEC}s ease-out infinite both; }
    }
  `;

  const body = `
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1.5"/>
    <rect x="36" y="26" width="12" height="12" rx="2.5" fill="${theme.accent}"/>
    <text x="56" y="37" font-size="15" font-weight="700" fill="${theme.secondary}">${escXml(title)}</text>
    ${sampleTag ? `<text x="1242" y="37" font-size="12" font-weight="400" text-anchor="end" fill="${theme.secondary}">${escXml(sampleTag)}</text>` : ''}
    ${rectsSvg.join('\n    ')}
    ${legendSvg}
    ${statsSvg.join('\n    ')}
  `;

  return wrapSvg({ width, height, fontCss, extraCss, body });
}

async function renderProjectsHeadingCard(theme) {
  const width = 1280;
  const height = 74;
  const title = '// FEATURED PROJECTS';
  const sub = 'Click any card to open repository';
  const fontCss = await buildFontFaceCss(title + sub);

  const sqs = [];
  for (let i = 0; i < 8; i++) {
    const x = 1096 + i * 18;
    const delay = (i * 0.08).toFixed(2);
    sqs.push(`<rect class="pop" style="animation-delay:${delay}s" x="${x}" y="31" width="12" height="12" rx="2.5" fill="${theme.squares[(i % 4) + 1]}"/>`);
  }

  const extraCss = `
    @keyframes popSq {
      0%, 2% { opacity: 0; transform: scale(0.3); }
      10%, 84% { opacity: 1; transform: scale(1); }
      90%, 100% { opacity: 0; transform: scale(0.3); }
    }
    @media (prefers-reduced-motion: no-preference) {
      .pop { transform-box: fill-box; transform-origin: center; animation: popSq ${LOOP_SEC}s ease-out infinite both; }
    }
  `;

  const body = `
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1.5"/>
    <rect x="36" y="31" width="12" height="12" rx="2.5" fill="${theme.accent}"/>
    <text x="58" y="42" font-size="16" font-weight="700" fill="${theme.text}">${escXml(title)}</text>
    <text x="276" y="42" font-size="13" font-weight="400" fill="${theme.secondary}">${escXml(sub)}</text>
    ${sqs.join('\n    ')}
  `;

  return wrapSvg({ width, height, fontCss, extraCss, body });
}

async function renderProjectCard(project, idx, theme) {
  const width = 630;
  const height = 228;
  const descLines = wrapText(project.description, 56).slice(0, 3);
  const tags = (project.tags ?? []).slice(0, 4);
  const langLabel = project.mainLanguage ?? project.language ?? '';

  let textUsed = (project.name ?? '') + langLabel + descLines.join('') + tags.join('');
  const fontCss = await buildFontFaceCss(textUsed);

  const cornerSqs = [];
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 4; c++) {
      const x = 526 + c * 18;
      const y = 26 + r * 18;
      const delay = ((r + c + idx) * 0.09).toFixed(2);
      const shade = theme.squares[((r * 4 + c) % 4) + 1];
      cornerSqs.push(`<rect class="pop" style="animation-delay:${delay}s" x="${x}" y="${y}" width="12" height="12" rx="2.5" fill="${shade}"/>`);
    }
  }

  let tagX = 32;
  const tagsSvg = tags.map((tag, tIdx) => {
    const w = Math.max(54, tag.length * 8.5 + 22);
    const x = tagX;
    tagX += w + 10;
    const delay = (0.35 + tIdx * 0.1).toFixed(2);
    return `
      <g class="fade" style="animation-delay:${delay}s">
        <rect x="${x}" y="176" width="${w}" height="26" rx="4" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
        <text x="${x + w / 2}" y="193" font-size="12" font-weight="400" text-anchor="middle" fill="${theme.secondary}">${escXml(tag)}</text>
      </g>
    `;
  });

  const extraCss = `
    @keyframes popSq {
      0%, 2% { opacity: 0; transform: scale(0.35); }
      10%, 84% { opacity: 1; transform: scale(1); }
      90%, 100% { opacity: 0; transform: scale(0.35); }
    }
    @keyframes fadeEl {
      0%, 3% { opacity: 0; transform: translateY(5px); }
      11%, 84% { opacity: 1; transform: translateY(0); }
      90%, 100% { opacity: 0; transform: translateY(5px); }
    }
    @media (prefers-reduced-motion: no-preference) {
      .pop { transform-box: fill-box; transform-origin: center; animation: popSq ${LOOP_SEC}s ease-out infinite both; }
      .fade { animation: fadeEl ${LOOP_SEC}s ease-out infinite both; }
    }
  `;

  const body = `
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1.5"/>
    ${cornerSqs.join('\n    ')}
    <g class="fade" style="animation-delay:0.1s">
      <rect x="32" y="30" width="14" height="14" rx="3" fill="${theme.accent}"/>
      <text x="56" y="42" font-size="19" font-weight="700" fill="${theme.text}">${escXml(project.name)}</text>
    </g>
    <g class="fade" style="animation-delay:0.2s">
      ${descLines.map((line, i) => `<text x="32" y="${80 + i * 22}" font-size="13.5" font-weight="400" fill="${theme.secondary}">${escXml(line)}</text>`).join('\n      ')}
    </g>
    <g class="fade" style="animation-delay:0.3s">
      <circle cx="38" cy="154" r="5" fill="${theme.accent}"/>
      <text x="52" y="159" font-size="13" font-weight="700" fill="${theme.text}">${escXml(langLabel)}</text>
    </g>
    ${tagsSvg.join('\n    ')}
  `;

  return wrapSvg({ width, height, fontCss, extraCss, body });
}

async function renderLinkCard(link, idx, theme) {
  const width = 305;
  const height = 76;
  const fontCss = await buildFontFaceCss(link.label);

  const extraCss = `
    @keyframes popSq {
      0%, 2% { opacity: 0; transform: scale(0.35); }
      10%, 84% { opacity: 1; transform: scale(1); }
      90%, 100% { opacity: 0; transform: scale(0.35); }
    }
    @media (prefers-reduced-motion: no-preference) {
      .pop { transform-box: fill-box; transform-origin: center; animation: popSq ${LOOP_SEC}s ease-out infinite both; }
    }
  `;

  const delay = (idx * 0.12).toFixed(2);
  const body = `
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="12" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1.5"/>
    <rect class="pop" style="animation-delay:${delay}s" x="18" y="18" width="40" height="40" rx="8" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
    ${renderIcon(link.icon, 26, 26, 24, theme.accent)}
    <text x="74" y="44" font-size="16" font-weight="700" fill="${theme.text}">${escXml(link.label)}</text>
    <rect class="pop" style="animation-delay:${(idx * 0.12 + 0.15).toFixed(2)}s" x="268" y="25" width="10" height="10" rx="2" fill="${theme.squares[2]}"/>
    <rect class="pop" style="animation-delay:${(idx * 0.12 + 0.25).toFixed(2)}s" x="268" y="41" width="10" height="10" rx="2" fill="${theme.squares[4]}"/>
  `;

  return wrapSvg({ width, height, fontCss, extraCss, body });
}

async function renderFooterCard(theme) {
  const width = 1280;
  const height = 108;
  const cmd = '$ git push origin main';
  const doneMsg = 'Everything up-to-date';
  const fontCss = await buildFontFaceCss(cmd + doneMsg);

  const barCount = 28;
  const barSqs = [];
  for (let i = 0; i < barCount; i++) {
    const x = 360 + i * 22;
    const delay = (0.25 + i * 0.045).toFixed(3);
    const shade = theme.squares[Math.min(4, Math.floor((i / barCount) * 4) + 1)];
    barSqs.push(
      `<rect x="${x}" y="46" width="16" height="16" rx="3" fill="${theme.squares[0]}"/>`
    );
    barSqs.push(
      `<rect class="pop" style="animation-delay:${delay}s" x="${x}" y="46" width="16" height="16" rx="3" fill="${shade}"/>`
    );
  }

  const extraCss = `
    @keyframes popBar {
      0%, 2% { opacity: 0; transform: scale(0.4); }
      7%, 84% { opacity: 1; transform: scale(1); }
      90%, 100% { opacity: 0; transform: scale(0.4); }
    }
    @keyframes fadeDone {
      0%, 13% { opacity: 0; transform: translateX(-6px); }
      18%, 84% { opacity: 1; transform: translateX(0); }
      90%, 100% { opacity: 0; transform: translateX(-6px); }
    }
    @media (prefers-reduced-motion: no-preference) {
      .pop { transform-box: fill-box; transform-origin: center; animation: popBar ${LOOP_SEC}s ease-out infinite both; }
      .fade-done { animation: fadeDone ${LOOP_SEC}s ease-out infinite both; }
    }
  `;

  const body = `
    <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1.5"/>
    <rect x="36" y="48" width="12" height="12" rx="2.5" fill="${theme.accent}"/>
    <text x="58" y="59" font-size="15" font-weight="700" fill="${theme.text}">${escXml(cmd)}</text>
    ${barSqs.join('\n    ')}
    <text class="fade-done" x="1242" y="59" font-size="15" font-weight="700" text-anchor="end" fill="${theme.accent}">${escXml(doneMsg)}</text>
  `;

  return wrapSvg({ width, height, fontCss, extraCss, body });
}

function pictureTag(name, alt, widthAttr) {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg" />
  <img src="profile/cards/${name}-light.svg" alt="${escXml(alt)}" width="${widthAttr}" />
</picture>`;
}

function getEnabledProjects(config) {
  const list = Array.isArray(config.featuredProjects) ? config.featuredProjects : [];
  return list.filter((p) => p && p.enabled === true);
}

function buildReadme(config, enabledProjects) {
  const links = config.links ?? [];

  const projectSections = [];
  if (enabledProjects.length > 0) {
    projectSections.push(`<p align="center">\n${pictureTag('projects-heading', 'Featured projects', '100%')}\n</p>`);
    for (let i = 0; i < enabledProjects.length; i += 2) {
      const p1 = enabledProjects[i];
      const p2 = enabledProjects[i + 1];
      const pair = [];
      if (p1) {
        const href = p1.repoUrl ?? p1.url ?? '#';
        pair.push(`<a href="${escXml(href)}">\n${pictureTag(`project-${i + 1}`, `${p1.name} project card`, '49%')}\n</a>`);
      }
      if (p2) {
        const href = p2.repoUrl ?? p2.url ?? '#';
        pair.push(`<a href="${escXml(href)}">\n${pictureTag(`project-${i + 2}`, `${p2.name} project card`, '49%')}\n</a>`);
      }
      const align = pair.length === 1 ? 'left' : 'center';
      projectSections.push(`<p align="${align}">\n${pair.join('\n')}\n</p>`);
    }
  }

  const linksHtml = links
    .map((l, idx) => `<a href="${escXml(l.url)}">\n${pictureTag(`link-${idx + 1}`, `${l.label} link`, '23%')}\n</a>`)
    .join('\n');

  const projectsBlock = projectSections.length > 0 ? `\n${projectSections.join('\n\n')}\n` : '';

  return `<p align="center">
${pictureTag('header', `${config.name} — ${config.role}`, '100%')}
</p>

<p align="center">
${pictureTag('about', 'About me git log graph', '100%')}
</p>

<p align="center">
${pictureTag('stack', 'Tech stack grid', '100%')}
</p>

<p align="center">
${pictureTag('stats', 'GitHub stats', '49%')}
${pictureTag('languages', 'Top languages grid', '49%')}
</p>

<p align="center">
${pictureTag('streak', 'GitHub contribution streak', '100%')}
</p>
${projectsBlock}
<p align="center">
${linksHtml}
</p>

<p align="center">
${pictureTag('footer', 'git push origin main — Everything up-to-date', '100%')}
</p>
`;
}

async function cleanStaleProjectCards() {
  try {
    const existing = await fs.readdir(CARDS_DIR);
    await Promise.all(
      existing
        .filter((f) => /^(project-\d+|projects-heading)-(light|dark)\.svg$/.test(f))
        .map((f) => fs.unlink(path.join(CARDS_DIR, f)))
    );
  } catch {
    // Directory may not exist yet on first run
  }
}

async function fileExists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const writeReadme = args.has('--write-readme') || process.env.WRITE_README === 'true';
  const cleanProjects = args.has('--clean-projects') || writeReadme;
  const useSample = args.has('--use-sample') || process.env.USE_SAMPLE === 'true';

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const enabledProjects = getEnabledProjects(config);

  let data = null;
  let hasRealData = false;
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    data = { isSample: false, ...JSON.parse(raw) };
    hasRealData = true;
    console.log('Using fetched GitHub data from profile/data/github.json');
  } catch {
    const dataCardNames = [
      'stats-light.svg',
      'stats-dark.svg',
      'languages-light.svg',
      'languages-dark.svg',
      'streak-light.svg',
      'streak-dark.svg',
    ];
    const existingDataCards = await Promise.all(
      dataCardNames.map((f) => fileExists(path.join(CARDS_DIR, f)))
    );
    const allDataCardsExist = existingDataCards.every(Boolean);

    if (allDataCardsExist && !useSample) {
      console.log('No profile/data/github.json found — preserving existing stats, languages, and streak cards.');
    } else {
      data = buildSampleData(config.username);
      console.log('No profile/data/github.json found — using sample data with "Sample data" label.');
    }
  }

  const avatar = await loadOriginalAvatar();
  await fs.mkdir(CARDS_DIR, { recursive: true });
  if (cleanProjects) {
    await cleanStaleProjectCards();
  }

  const jobs = [];
  for (const mode of ['light', 'dark']) {
    const theme = THEMES[mode];
    jobs.push(['header', renderHeaderCard(config, avatar, theme), mode]);
    jobs.push(['about', renderAboutCard(config, theme), mode]);
    jobs.push(['stack', renderStackCard(config, theme), mode]);
    if (data) {
      jobs.push(['stats', renderStatsCard(data, theme), mode]);
      jobs.push(['languages', renderLanguagesCard(data, theme), mode]);
      jobs.push(['streak', renderStreakCard(data, theme), mode]);
    }

    if (enabledProjects.length > 0) {
      jobs.push(['projects-heading', renderProjectsHeadingCard(theme), mode]);
      enabledProjects.forEach((p, idx) => {
        jobs.push([`project-${idx + 1}`, renderProjectCard(p, idx, theme), mode]);
      });
    }

    (config.links ?? []).forEach((l, idx) => {
      jobs.push([`link-${idx + 1}`, renderLinkCard(l, idx, theme), mode]);
    });

    jobs.push(['footer', renderFooterCard(theme), mode]);
  }

  let checked = 0;
  let updated = 0;
  for (const [name, svgPromise, mode] of jobs) {
    const svg = await svgPromise;
    const outPath = path.join(CARDS_DIR, `${name}-${mode}.svg`);
    let prev = null;
    try {
      prev = await fs.readFile(outPath, 'utf8');
    } catch {
      // New file
    }
    if (prev !== svg) {
      await fs.writeFile(outPath, svg, 'utf8');
      updated++;
    }
    checked++;
  }

  if (writeReadme) {
    const readme = buildReadme(config, enabledProjects);
    await fs.writeFile(README_PATH, readme, 'utf8');
    console.log(`Processed ${checked} SVG cards (${updated} updated, ${enabledProjects.length} enabled project(s)) and updated README.md.`);
  } else {
    console.log(`Processed ${checked} SVG cards (${updated} updated, ${enabledProjects.length} enabled project(s); ${hasRealData ? 'live data' : 'cards-only, README.md preserved'}).`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
