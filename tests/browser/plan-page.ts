import { expect, type Page } from '@playwright/test';

/** Studio, Plan 3D page: the panel shows one page at a time, from the house to a level, a room, then what it holds. */
export const openRoom = (page: Page, name: string) => page.getByRole('group', { name: 'Pièces du niveau' }).getByRole('button', { name: new RegExp(`^${name}(\\s|$)`) }).click();
/** A line of the room: its equipment, doors and windows, placed devices or furniture. */
export const openPart = (page: Page, name: string | RegExp) => page.getByRole('group', { name: 'Éléments de la pièce' }).getByRole('button', { name }).click();
/** One step back in the panel. */
export const back = (page: Page) => page.locator('mp-spatial-editor .panel button.back').click();
/** Adds something from the page of the room. */
export const addTo = (page: Page, name: string) => page.getByRole('group', { name: 'Ajouter à la pièce' }).getByRole('button', { name, exact: true }).click();
type Vector = { x: number; y: number; z: number; set(x: number, y: number, z: number): Vector; clone(): Vector; project(c: unknown): Vector };
type Viewer = HTMLElement & { scene: { camera: { position: Vector }; tween: number; renderer: { domElement: HTMLCanvasElement } } };
/** Where a point of the plan is on the screen, once the camera has stopped. */
export const onScreen = async (page: Page, [x, z]: readonly [number, number], y = .02) => {
  const viewer = page.locator('.workspace mp-spatial-viewer');
  await expect.poll(() => viewer.evaluate(el => (el as Viewer).scene.tween)).toBe(0);
  return viewer.evaluate((el, [x, y, z]) => { const { camera, renderer } = (el as Viewer).scene, p = camera.position.clone().set(x!, y!, z!).project(camera), box = renderer.domElement.getBoundingClientRect(); return { x: box.left + (p.x + 1) / 2 * box.width, y: box.top + (1 - p.y) / 2 * box.height }; }, [x, y, z]);
};
