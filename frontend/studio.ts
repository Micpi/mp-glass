/*
 * The Studio, apart from the dashboard: opened by an administrator from the sidebar, it brings the settings and the plan
 * editor that the screens of the house never need.
 */
import './index';
import { MPGlassSettings } from './settings';
import { defineElement } from './registry';

defineElement('mp-glass-settings', MPGlassSettings);
const registeredSettings = customElements.get('mp-glass-settings') as typeof MPGlassSettings | undefined;
if (registeredSettings && registeredSettings !== MPGlassSettings) {
  for (const key of Object.getOwnPropertyNames(MPGlassSettings.prototype)) {
    if (key === 'constructor') continue;
    const descriptor = Object.getOwnPropertyDescriptor(MPGlassSettings.prototype, key);
    if (descriptor) Object.defineProperty(registeredSettings.prototype, key, descriptor);
  }
  const sourceSettings = MPGlassSettings as unknown as { finalize(): void; elementStyles: unknown };
  const targetSettings = registeredSettings as unknown as { elementStyles: unknown };
  sourceSettings.finalize();
  Object.defineProperty(targetSettings, 'elementStyles', { configurable: true, value: sourceSettings.elementStyles });
}
