import { DASHBOARD } from './dashboard';
import { DETAIL } from './detail';
import { EDITOR } from './editor';
import { PLAN } from './plan';
import { STUDIO } from './studio';
import { ZONES } from './zones';
import { LAUNDRY } from './laundry';
import { NEXUS, NEXUS_DE, NEXUS_IT } from './nexus';
import { APPEARANCE } from './appearance';
import { SCENES } from './scenes';
import { CUSTOMIZE } from './customize';
import { DAILY, DAILY_DE, DAILY_IT } from './daily';
import { MEDIA, MEDIA_DE, MEDIA_IT } from './media';
import { NEARBY } from './nearby';
import { SAUNA } from './sauna';
import { FURNITURE } from './furniture';
import { HABITS, HABITS_DE, HABITS_IT } from './habits';
import { DE } from './de';
import { IT } from './it';

/** Every French-keyed catalog, for tests that check consistent English and Russian translations. */
export const CATALOGS = { DASHBOARD, DETAIL, STUDIO, PLAN, EDITOR, ZONES, LAUNDRY, NEXUS, APPEARANCE, SCENES, CUSTOMIZE, DAILY, MEDIA, NEARBY, SAUNA, FURNITURE, HABITS };
export const CATALOG = { ...DASHBOARD, ...DETAIL, ...STUDIO, ...PLAN, ...EDITOR, ...ZONES, ...LAUNDRY, ...NEXUS, ...APPEARANCE, ...SCENES, ...CUSTOMIZE, ...DAILY, ...MEDIA, ...NEARBY, ...SAUNA, ...FURNITURE, ...HABITS };
/** German and Italian translations for the dashboard, device detail and core plan controls; untranslated messages fall back to English. */
type ExtraMessages = Partial<Record<keyof typeof CATALOG, string>>;
export const EXTRA_CATALOGS: Record<'de' | 'it', ExtraMessages> = { de: { ...DE, ...NEXUS_DE, ...DAILY_DE, ...MEDIA_DE, ...HABITS_DE }, it: { ...IT, ...NEXUS_IT, ...DAILY_IT, ...MEDIA_IT, ...HABITS_IT } };
/** A French text of the interface: `tsc` refuses one missing from the catalog. */
export type MessageKey = keyof typeof CATALOG;
