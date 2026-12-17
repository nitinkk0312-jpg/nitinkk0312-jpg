import { mulberry32 } from './theme.mjs';

export function buildSampleData(username) {
  const rand = mulberry32(3122026);
  const weeks = [];
  const endDate = new Date('2026-12-16T00:00:00Z');
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - 52 * 7 - startDate.getUTCDay());

  let totalContributions = 0;
  const cursor = new Date(startDate);

  for (let w = 0; w < 53; w++) {
    const contributionDays = [];
    for (let d = 0; d < 7; d++) {
      if (cursor > endDate) break;
      const iso = cursor.toISOString().slice(0, 10);
      const r = rand();
      let count = 0;
      let level = 'NONE';
      // Create a realistic longest streak around weeks 34-36
      if (w >= 34 && w <= 36 && !(w === 36 && d > 3)) {
        count = 2 + Math.floor(rand() * 6);
      } else if (r > 0.42) {
        count = Math.floor(Math.pow(rand(), 1.6) * 9) + 1;
      }

      if (count >= 7) level = 'FOURTH_QUARTILE';
      else if (count >= 4) level = 'THIRD_QUARTILE';
      else if (count >= 2) level = 'SECOND_QUARTILE';
      else if (count >= 1) level = 'FIRST_QUARTILE';

      totalContributions += count;
      contributionDays.push({
        date: iso,
        contributionCount: count,
        contributionLevel: level,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    if (contributionDays.length > 0) {
      weeks.push({ contributionDays });
    }
  }

  return {
    isSample: true,
    username,
    stats: {
      commits: 184,
      prs: 19,
      issues: 12,
      stars: 14,
      repos: 16,
      followers: 24,
    },
    languages: [
      { name: 'JavaScript', size: 42000 },
      { name: 'Python', size: 28000 },
      { name: 'Java', size: 17000 },
      { name: 'HTML', size: 8000 },
      { name: 'CSS', size: 5000 },
    ],
    calendar: {
      totalContributions,
      weeks,
    },
  };
}

export function computeStreaks(calendar) {
  const days = [];
  for (const week of calendar?.weeks ?? []) {
    for (const day of week.contributionDays ?? []) {
      days.push(day);
    }
  }

  let longest = { count: 0, start: null, end: null, dates: new Set() };
  let runCount = 0;
  let runStart = null;
  let runDates = [];

  for (const day of days) {
    if ((day.contributionCount ?? 0) > 0) {
      if (runCount === 0) runStart = day.date;
      runCount++;
      runDates.push(day.date);
      if (runCount > longest.count) {
        longest = {
          count: runCount,
          start: runStart,
          end: day.date,
          dates: new Set(runDates),
        };
      }
    } else {
      runCount = 0;
      runStart = null;
      runDates = [];
    }
  }

  // Current streak: count backwards from last day (allow today to be 0 if yesterday > 0)
  let current = { count: 0, start: null, end: null };
  if (days.length > 0) {
    let idx = days.length - 1;
    if ((days[idx].contributionCount ?? 0) === 0 && idx > 0 && (days[idx - 1].contributionCount ?? 0) > 0) {
      idx--;
    }
    if ((days[idx]?.contributionCount ?? 0) > 0) {
      current.end = days[idx].date;
      while (idx >= 0 && (days[idx].contributionCount ?? 0) > 0) {
        current.count++;
        current.start = days[idx].date;
        idx--;
      }
    }
  }

  return {
    totalContributions: calendar?.totalContributions ?? days.reduce((s, d) => s + (d.contributionCount ?? 0), 0),
    longest,
    current,
    daysCount: days.length,
  };
}

export function levelToIndex(levelStr, count = 0) {
  switch (levelStr) {
    case 'FOURTH_QUARTILE': return 4;
    case 'THIRD_QUARTILE': return 3;
    case 'SECOND_QUARTILE': return 2;
    case 'FIRST_QUARTILE': return 1;
    case 'NONE': return 0;
    default:
      if (count >= 7) return 4;
      if (count >= 4) return 3;
      if (count >= 2) return 2;
      if (count >= 1) return 1;
      return 0;
  }
}
