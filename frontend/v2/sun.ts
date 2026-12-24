/** The sun as Home Assistant's sun.sun gives it: height above the horizon and compass bearing, in degrees. */
export interface Sun { elevation: number; azimuth: number }
const RAD = Math.PI / 180;
/** Where the sun stands over a place at a moment, within a fraction of a degree. */
export function sunOver(at: number, latitude: number, longitude: number): Sun {
  const n = at / 86_400_000 - 10_957.5, g = (357.528 + .9856003 * n) * RAD, l = (280.46 + .9856474 * n + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * RAD, tilt = 23.439 * RAD;
  const right = Math.atan2(Math.cos(tilt) * Math.sin(l), Math.cos(l)), lean = Math.asin(Math.sin(tilt) * Math.sin(l));
  const hour = (280.46061837 + 360.98564736629 * n + longitude) * RAD - right, la = latitude * RAD;
  const height = Math.asin(Math.sin(la) * Math.sin(lean) + Math.cos(la) * Math.cos(lean) * Math.cos(hour));
  const bearing = Math.atan2(-Math.sin(hour) * Math.cos(lean), Math.cos(la) * Math.sin(lean) - Math.sin(la) * Math.cos(lean) * Math.cos(hour));
  return { elevation: height / RAD, azimuth: (bearing / RAD + 360) % 360 };
}
/** The way of the sun over the day of a moment, one point every quarter of an hour. */
export function sunPath(at: number, latitude: number, longitude: number): Sun[] {
  const start = new Date(at).setHours(0, 0, 0, 0);
  return Array.from({ length: 97 }, (_, i) => sunOver(start + i * 900_000, latitude, longitude));
}
