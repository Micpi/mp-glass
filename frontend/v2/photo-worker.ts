import { readPhoto, type Guide } from './relight';

/** Reads a photo beside the page, so that the house never waits for its background. */
onmessage = (e: MessageEvent<{ data: Uint8ClampedArray; w: number; h: number; hint?: Guide; near?: number; also?: Guide }>) => {
  const { data, w, h, hint, near, also } = e.data, reading = readPhoto(data, w, h, hint, near, also);
  (self as unknown as { postMessage(value: unknown, moved: Transferable[]): void }).postMessage(reading, [reading.mask.buffer as ArrayBuffer]);
};
