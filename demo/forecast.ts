import type { HAState } from '../shared/models';

/** Six invented days, told as Home Assistant's `weather.get_forecasts` tells them: four skies a day, its lowest, its highest and its wind. */
const WEEK: [string[], number, number, number][] = [
  [['clear-night', 'sunny', 'partlycloudy', 'rainy'], 9, 17, 12], [['rainy', 'pouring', 'rainy', 'windy'], 8, 12, 42], [['partlycloudy', 'sunny', 'sunny', 'clear-night'], 3, 11, 10],
  [['cloudy', 'snowy', 'snowy', 'cloudy'], -3, 1, 14], [['fog', 'cloudy', 'partlycloudy', 'clear-night'], -1, 7, 8], [['clear-night', 'sunny', 'cloudy', 'lightning-rainy'], 4, 13, 30],
];
export function exampleForecast(now?: HAState) {
  const start = new Date().setMinutes(0, 0, 0), first = new Date().setHours(0, 0, 0, 0), dayOf = (at: number) => Math.min(5, Math.floor((at - first) / 86_400_000 + .05));
  const warm = (at: number) => {
    const x = (at - first) / 86_400_000, d = Math.min(5, Math.floor(x)), h = (x - Math.floor(x)) * 24, k = (1 - Math.cos((h - 4 + 24) % 24 / 24 * 2 * Math.PI)) / 2, [, low, high] = WEEK[d]!, [, nextLow, nextHigh] = WEEK[Math.min(5, d + 1)]!, m = Math.max(0, (h - 19) / 5);
    return (low + (high - low) * k) * (1 - m) + (nextLow + (nextHigh - nextLow) * k) * m;
  };
  return Array.from({ length: 120 }, (_, i) => {
    const at = start + i * 3_600_000, x = new Date(at), [skies, , , wind] = WEEK[dayOf(at)]!, h = x.getHours(); let state = skies[Math.floor(h / 6)]!;
    if (state === 'sunny' && (h < 7 || h > 20)) state = 'clear-night'; if (state === 'clear-night' && h > 8 && h < 17) state = 'sunny'; if (!i && now && now.state !== 'clear-night') state = now.state;
    const wet = /rain|pour|snow/.test(state), fall = state === 'pouring' ? 3.4 : state === 'lightning-rainy' ? 2.6 : wet ? 1.1 : 0;
    return { datetime: x.toISOString(), condition: state, temperature: !i && now ? Number(now.attributes.temperature) : Math.round(warm(at) * 10) / 10, precipitation: Math.round(fall * (.7 + .5 * Math.sin(h * 2.1) ** 2) * 10) / 10, precipitation_probability: wet ? 60 + h * 7 % 35 : state === 'cloudy' ? 15 : 5, wind_speed: Math.round(wind * (.8 + .3 * Math.sin(h / 4))) };
  });
}
