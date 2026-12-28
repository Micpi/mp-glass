/// <reference types="vite/client" />
/** package.json version, injected at build time (vite.config.ts). */
declare const __MP_GLASS_VERSION__: string;
/** The files of the dashboard, then those of its translations: written in the bootstrap once the build knows their names. */
declare const __MP_GLASS_FILES__: { house: string[]; words: string[] };
