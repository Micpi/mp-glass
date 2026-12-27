import { html } from 'lit';

/** The small controls every page of the Studio shares. `label` names the control; `text` is what is read beside it, when shorter. */
export const checkedOf = (e: Event) => (e.target as HTMLInputElement).checked;
export const valueOf = (e: Event) => (e.target as HTMLInputElement | HTMLSelectElement).value;
export const toggle = (label: string, on: boolean, update: (on: boolean) => void, text = label) => html`<label class="switch"><span>${text}</span><input type="checkbox" aria-label=${label} .checked=${on} @change=${(e: Event) => update(checkedOf(e))}></label>`;
export const choice = <T extends string>(label: string, current: T, options: readonly (readonly [T, string])[], update: (v: T) => void) => html`<label>${label}<select aria-label=${label} @change=${(e: Event) => update(valueOf(e) as T)}>${options.map(([id, text]) => html`<option value=${id} .selected=${id === current}>${text}</option>`)}</select></label>`;
export const range = (label: string, min: number, max: number, now: number, unit: string, update: (v: number) => void, name = label) => html`<label><span class="range-head"><span>${label}</span><strong>${now}${unit}</strong></span><input type="range" aria-label=${name} min=${min} max=${max} .value=${String(now)} @input=${(e: Event) => update(Number(valueOf(e)))}></label>`;
