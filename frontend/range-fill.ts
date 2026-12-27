/** Tells the style of each slider how far it is filled (`--v`, 0 to 1), so that every bar of Nexus is drawn the same way. */
export function fillRange(input: HTMLInputElement) {
  const min = Number(input.min) || 0, max = input.max === '' ? 100 : Number(input.max);
  input.style.setProperty('--v', String(Math.min(1, Math.max(0, (Number(input.value) - min) / (max - min || 1)))));
}
export const fillRanges = (root: ParentNode) => root.querySelectorAll<HTMLInputElement>('input[type=range]').forEach(fillRange);
/** While a slider is dragged, before anything is drawn again. */
export const followRange = (event: Event) => { const input = event.composedPath()[0]; if (input instanceof HTMLInputElement && input.type === 'range') fillRange(input); };
