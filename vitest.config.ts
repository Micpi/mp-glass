import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };
export default defineConfig({ define: { __MP_GLASS_VERSION__: JSON.stringify(version) }, test: { setupFiles: ['tests/setup.ts'], include: ['tests/**/*.test.ts'] } });
