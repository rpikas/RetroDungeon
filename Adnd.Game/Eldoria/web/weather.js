// Weather simulation, stepped one game hour at a time and deterministic per hour.
// Winter (Greyhawk: Sunsebb, Needfest, Fireseek; Eldoria leaves out the festival week) brings snow that settles and lingers;
// from Readying onward the snow melts slowly. In the other months it rains, sometimes heavily (puddles) or with thunder.
const KINDS = {
  clear:    { cloud: 0.08, dark: 0,    rain: 0,   snow: 0,   hours: [6, 18] },
  partly:   { cloud: 0.4,  dark: 0.05, rain: 0,   snow: 0,   hours: [4, 12] },
  overcast: { cloud: 0.85, dark: 0.35, rain: 0,   snow: 0,   hours: [4, 12] },
  dark:     { cloud: 1,    dark: 0.8,  rain: 0,   snow: 0,   hours: [2, 6] },
  rain:     { cloud: 0.95, dark: 0.55, rain: 0.5, snow: 0,   hours: [2, 8] },
  heavy:    { cloud: 1,    dark: 0.85, rain: 1,   snow: 0,   hours: [1, 4] },
  storm:    { cloud: 1,    dark: 1,    rain: 1,   snow: 0,   hours: [1, 3], lightning: true },
  snow:     { cloud: 0.9,  dark: 0.4,  rain: 0,   snow: 0.8, hours: [3, 10] },
};
const START_MESSAGE = {
  clear: 'The sky clears.',
  partly: 'Some clouds drift across the sky.',
  overcast: 'The sky turns grey with clouds.',
  dark: 'Dark clouds gather overhead.',
  rain: 'It starts to rain.',
  heavy: 'The rain turns heavy.',
  storm: 'A thunderstorm breaks: dark clouds, heavy rain and lightning.',
  snow: 'It starts to snow.',
};
const WINTER = {
  clear:    { clear: 30, partly: 35, overcast: 25, dark: 10 },
  overcast: { clear: 10, partly: 20, overcast: 25, dark: 15, snow: 30 },
  dark:     { overcast: 15, partly: 5, dark: 25, snow: 55 },
  snow:     { clear: 10, partly: 20, overcast: 40, snow: 30 },
};
const MILD = {
  clear:    { clear: 30, partly: 40, overcast: 22, dark: 8 },
  overcast: { clear: 10, partly: 25, overcast: 25, dark: 15, rain: 25 },
  dark:     { overcast: 15, dark: 15, rain: 30, heavy: 25, storm: 15 },
  rain:     { overcast: 35, partly: 20, rain: 25, heavy: 20 },
  heavy:    { rain: 35, overcast: 30, partly: 10, heavy: 20, storm: 5 },
  storm:    { rain: 30, heavy: 35, overcast: 20, storm: 15 },
};
const GROUP = { clear: 'clear', partly: 'clear', overcast: 'overcast', dark: 'dark', rain: 'rain', heavy: 'heavy', storm: 'storm', snow: 'snow' };

function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const monthOf = hour => Math.floor((Math.floor(hour / 24) % 336) / 28);
const isWinter = month => month === 11 || month === 0;
const snowBucket = c => (c < 0.05 ? 0 : c < 0.5 ? 1 : 2);

export function createWeather(startHour) {
  let s = { kind: 'partly', until: startHour + 6, cover: isWinter(monthOf(startHour)) ? 0.6 : 0, wet: 0, last: startHour };
  try {
    const saved = JSON.parse(localStorage.getItem('eldoria.weather') ?? 'null');
    if (saved && KINDS[saved.kind] && Number.isFinite(saved.until) && Number.isFinite(saved.cover) && Number.isFinite(saved.wet) && Number.isFinite(saved.last)) s = saved;
  } catch { /* start with fresh weather */ }
  if (s.last > startHour) s.last = startHour;
  let bucket = snowBucket(s.cover);
  let puddles = s.wet > 0.4;

  const pick = (table, rnd) => {
    const entries = Object.entries(table);
    let r = rnd() * entries.reduce((a, [, w]) => a + w, 0);
    for (const [k, w] of entries) if ((r -= w) < 0) return k;
    return entries[0][0];
  };

  function step(hour, out) {
    const rnd = mulberry(hour * 2654435761 + 12345);
    const month = monthOf(hour);
    const winter = isWinter(month);
    if (hour >= s.until) {
      const prev = s.kind;
      const table = winter ? WINTER : MILD;
      let key = GROUP[prev];
      if (!table[key]) key = 'overcast';
      const next = pick(table[key], rnd);
      const wasSnow = prev === 'snow', wasRain = KINDS[prev].rain > 0;
      if (next !== prev) {
        if (wasSnow && next !== 'snow') out.push('The snow stops.');
        else if (wasRain && KINDS[next].rain === 0) out.push('The rain stops.');
        else out.push(START_MESSAGE[next]);
      }
      s.kind = next;
      const [lo, hi] = KINDS[next].hours;
      s.until = hour + lo + Math.floor(rnd() * (hi - lo + 1));
    }
    if (s.kind === 'snow') s.cover = Math.min(1, s.cover + 0.04);
    else if (!winter) s.cover = Math.max(0, s.cover - (month === 1 ? 0.004 : month === 2 ? 0.01 : 0.03));
    else s.cover = Math.max(0, s.cover - 0.0006);
    const rain = s.kind === 'rain' ? 0.04 : s.kind === 'heavy' || s.kind === 'storm' ? 0.3 : 0;
    s.wet = rain > 0 ? Math.min(1, s.wet + rain) : Math.max(0, s.wet - 0.2);

    const b = snowBucket(s.cover);
    if (b > bucket) out.push(b === 2 ? 'Snow lies thick on the ground.' : 'A thin layer of snow settles on the ground.');
    else if (b < bucket && b === 0) out.push('The last of the snow has melted away.');
    else if (b < bucket && !winter) out.push('The snow begins to melt.');
    bucket = b;
    if (!puddles && s.wet > 0.4) { puddles = true; out.push('Puddles form on the ground.'); }
    else if (puddles && s.wet < 0.15) { puddles = false; out.push('The puddles dry up.'); }
  }

  return {
    // Moves the weather up to the given absolute game hour; returns the log lines for the changes on the way.
    advanceTo(hour) {
      const out = [];
      if (hour - s.last > 24 * 60) s.last = hour - 24 * 60;
      if (hour <= s.last) return out;
      while (s.last < hour) { s.last++; step(s.last, out); }
      try { localStorage.setItem('eldoria.weather', JSON.stringify(s)); } catch { /* storage unavailable */ }
      return out;
    },
    // What the world draws: cloud cover and darkness, rain and snow intensity, lightning, snow on the ground and puddles (0..1).
    get render() {
      const k = KINDS[s.kind];
      return { cloud: k.cloud, dark: k.dark, rain: k.rain, snow: k.snow, lightning: !!k.lightning, cover: s.cover, puddle: Math.min(1, Math.max(0, (s.wet - 0.3) / 0.5)), wet: Math.min(1, s.wet) };
    },
  };
}
