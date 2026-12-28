import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { build } from 'esbuild';
const require = createRequire(import.meta.url), Ajv = require('ajv').default, standalone = require('ajv/dist/standalone').default;
// The plan schema lives in one place and is embedded in the project schema, so a room never has two definitions.
const project = JSON.parse(await readFile('shared/project.schema.json', 'utf8'));
const { $schema, ...spatial } = JSON.parse(await readFile('shared/spatial.schema.json', 'utf8'));
project.properties.spatial = spatial;
await writeFile('shared/project.schema.json', `${JSON.stringify(project, null, 2)}\n`);
await copyFile('shared/project.schema.json', 'custom_components/mp_glass/project.schema.json');
await copyFile('shared/spatial.schema.json', 'custom_components/mp_glass/spatial.schema.json');
await copyFile('shared/spatial.schema.json', 'addons/mp_glass_spatial/spatial.schema.json');
await copyFile('custom_components/mp_glass/spatial_contract.py', 'addons/mp_glass_spatial/spatial_contract.py');
await copyFile('custom_components/mp_glass/spatial_gemini.py', 'addons/mp_glass_spatial/spatial_gemini.py');

// The checks are written out once here: built in the browser, they cost a fifth of a second at every opening of the dashboard.
const ajv = new Ajv({ strict: true, messages: false, code: { source: true, esm: true } });
// The plan has a check of its own, asked right after: not written twice.
ajv.addSchema({ ...project, $id: 'project', properties: { ...project.properties, spatial: { type: 'object' } } }).addSchema({ ...spatial, $id: 'spatial' });
// Only yes or no is asked: what describes each fault, three quarters of the text, is left out.
const code = standalone(ajv, { validProject: 'project', validSpatial: 'spatial' }).replace(/\{instancePath,schemaPath:[^{}]*(?:\{[^{}]*\}[^{}]*)?\}/g, '{}').replace(/\{instancePath:[^{}]*(?:\{[^{}]*\}[^{}]*)?\}/g, '{}');
const { outputFiles } = await build({ stdin: { contents: code, resolveDir: '.' }, bundle: true, format: 'esm', write: false, minify: true, target: 'es2022', logLevel: 'warning' });
await writeFile('shared/validators.generated.js', `/* Written by scripts/sync-schema.mjs from the two schemas: do not edit. */\n${outputFiles[0].text}`);
