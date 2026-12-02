// Seeded random numbers (mulberry32) so a screenshot scene plays the same
// way every time it is staged, and so a day's weather is fixed once rolled.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Roll the weather for a given day number: sunny most days, cloud sometimes,
// rain rarely (rain waters every plot for free, so it matters).
export function weatherForDay(day) {
  const roll = mulberry32(1000 + day)();
  if (roll < 0.15) return 'rain';
  if (roll < 0.4) return 'cloud';
  return 'sun';
}

export const WEATHER_LABEL = { sun: 'Sunny', cloud: 'Cloudy', rain: 'Rain' };
