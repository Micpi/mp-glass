import { existsSync, readFileSync } from 'node:fs';
import { parse } from 'acorn';
import { describe, expect, it } from 'vitest';

describe('built bootstrap', () => {
  it('stays readable by old tablets (ES2017, plus import() and import.meta)', () => {
    const code = readFileSync(new URL('../custom_components/mp_glass/www/mp-glass-bootstrap.js', import.meta.url), 'utf8');
    // Supported by iOS 12 and old Android WebViews, though standardised in ES2020.
    const es2017 = code.replace(/\bimport\(/g, '__import(').replace(/\bimport\.meta\b/g, '__meta');
    expect(() => parse(es2017, { ecmaVersion: 2017, sourceType: 'module' })).not.toThrow();
    expect(code).toContain('customElements.define(');
  });
  it('carries one version from package to integration, the cache key of the bundle Home Assistant serves', () => {
    const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
    const { version } = JSON.parse(read('package.json')) as { version: string };
    expect((JSON.parse(read('custom_components/mp_glass/manifest.json')) as { version: string }).version).toBe(version);
    // const.py puts the version in the URLs of the modules: left behind, browsers keep the previous bundle, whose chunks are gone.
    expect(read('custom_components/mp_glass/const.py')).toMatch(new RegExp(`^VERSION = "${version.replace(/\./g, '\\.')}"$`, 'm'));
    expect(read('custom_components/mp_glass/www/mp-glass-bootstrap.js')).toContain(version);
  });
  it('names the files of the dashboard, fetched together, and none that is missing', () => {
    const www = new URL('../custom_components/mp_glass/www/', import.meta.url), code = readFileSync(new URL('mp-glass-bootstrap.js', www), 'utf8');
    const files = JSON.parse(/\{"house":\[[^\]]*\],"words":\[[^\]]*\]\}/.exec(code)![0]) as { house: string[]; words: string[] };
    expect(files.house.length).toBeGreaterThanOrEqual(3); expect(files.words).toHaveLength(1);
    for (const file of [...files.house, ...files.words]) expect(existsSync(new URL(file.split('?')[0]!, www)), file).toBe(true);
    expect(files.house.some(file => /scene-/.test(file))).toBe(true);
    // The Studio and the translations stay out of what every screen downloads.
    const engine = files.house.map(file => readFileSync(new URL(file.split('?')[0]!, www), 'utf8')).join('');
    for (const apart of ['mp-spatial-editor', 'Сохранить']) expect(engine.includes(apart), apart).toBe(false);
    // Photos are files too, small thumbnails aside.
    expect(/data:image\/webp;base64,[^"']{8000}/.test(engine)).toBe(false);
  });
});
