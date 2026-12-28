import { MPGlassLight, MPGlassGeneric } from './cards/light';
import { MPGlassCardEditor } from './cards/editor';
import { MPGlassLaundry, MPGlassLaundryEditor } from './cards/laundry';
import { MPGlassView } from './view';
import { MPNexusView } from './v2/view';
import { MPGlassStrategy } from './strategy';
import { LiveDashboardView } from './ha/live-view';
import { defineElement } from './registry';
import { followPage } from './i18n';
import type { Hass } from './ha/client';
// A screen that speaks another language than French asks for its texts at once; the dashboard waits for them.
void followPage();
export const generateMPGlassDashboard = (config: { debug?: boolean }, hass: Hass) => MPGlassStrategy.generate(config, hass);
declare global {
  interface Window { customCards?: Record<string, unknown>[]; customStrategies?: Record<string, unknown>[] }
}
class MPGlassLightV2 extends MPGlassLight {}
class MPGlassGenericV2 extends MPGlassGeneric {}
class MPGlassViewV2 extends MPGlassView {}
class MPGlassLightV3 extends MPGlassLight {}
class MPGlassGenericV3 extends MPGlassGeneric {}
class MPGlassViewV3 extends MPGlassView {}
class MPGlassLightV4 extends MPGlassLight {}
class MPGlassGenericV4 extends MPGlassGeneric {}
class MPGlassViewV4 extends MPGlassView {}
class MPGlassViewV5 extends MPGlassView {}
defineElement('mp-nexus-live-view', LiveDashboardView);
defineElement('mp-glass-view-v5', MPGlassViewV5);
defineElement('mp-nexus-view-v2', MPNexusView);
for (const [name, component] of Object.entries({ 'mp-glass-light':MPGlassLight, 'mp-glass-light-v2':MPGlassLightV2, 'mp-glass-light-v3':MPGlassLightV3, 'mp-glass-light-v4':MPGlassLightV4, 'mp-glass-generic':MPGlassGeneric, 'mp-glass-generic-v2':MPGlassGenericV2, 'mp-glass-generic-v3':MPGlassGenericV3, 'mp-glass-generic-v4':MPGlassGenericV4, 'mp-glass-card-editor':MPGlassCardEditor, 'mp-glass-laundry':MPGlassLaundry, 'mp-glass-laundry-editor':MPGlassLaundryEditor, 'mp-glass-view':MPGlassView, 'mp-glass-view-v2':MPGlassViewV2, 'mp-glass-view-v3':MPGlassViewV3, 'mp-glass-view-v4':MPGlassViewV4, 'll-strategy-dashboard-mp-glass':MPGlassStrategy })) {
  defineElement(name, component);
}
const registeredStrategy = customElements.get('ll-strategy-dashboard-mp-glass') as typeof MPGlassStrategy | undefined;
if (registeredStrategy && registeredStrategy !== MPGlassStrategy) {
  // shouldRegenerate goes with generate: both follow what this engine has generated.
  for (const key of ['generate', 'getCreateSuggestions', 'shouldRegenerate'] as const) {
    Object.defineProperty(registeredStrategy, key, { configurable: true, value: MPGlassStrategy[key].bind(MPGlassStrategy) });
  }
}
window.customStrategies ??= [];
if (!window.customStrategies.some(s=>s.type==='mp-glass')) window.customStrategies.push({ type:'mp-glass', strategyType:'dashboard', name:'MP Nexus Dashboard' });
window.customCards ??= [];
if (!window.customCards.some(c=>c.type==='mp-glass-light')) window.customCards.push({ type:'mp-glass-light',name:'MP Nexus Light',preview:true,getEntitySuggestion:(_hass:Hass,entityId:string)=>entityId.startsWith('light.') ? {config:{type:'custom:mp-glass-light',entity:entityId}} : null });
if (!window.customCards.some(c=>c.type==='mp-glass-laundry')) window.customCards.push({ type:'mp-glass-laundry',name:'MP Nexus Lave-linge',description:'Buanderie animée et suivi automatique des machines',preview:true });
