import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

const PHONE='sensor.camille_telephone_zone';
/** À proximité tells another room, or that the device is away. */
const move=(page:Page,state:string)=>page.locator('mp-spatial-viewer').evaluate((element,{id,state})=>{
  const viewer=element as unknown as {hass:{states:Record<string,{attributes:Record<string,unknown>}>}},old=viewer.hass.states[id]!;
  viewer.hass={...viewer.hass,states:{...viewer.hass.states,[id]:{...old,state,attributes:{...old.attributes,area_id:null}}}} as typeof viewer.hass;
},{id:PHONE,state});

test('tracked devices stand in the room of their receiver, move with it and leave with it',async({page})=>{
  await page.goto('/?spatial&nearby');
  const beacons=page.locator('.beacon'),phone=page.locator(`[data-beacon="${PHONE}"]`);
  await expect(beacons).toHaveCount(3);
  await expect(phone).toBeVisible();
  await expect(phone).toHaveAttribute('title',/Salon/);
  const before=(await phone.boundingBox())!;
  await move(page,'Chambre');
  await expect(phone).toHaveAttribute('title',/Chambre/);
  await expect.poll(async()=>Math.abs((await phone.boundingBox())!.x-before.x)).toBeGreaterThan(60);
  await move(page,'Absent');
  await expect(beacons).toHaveCount(2);
});

test('a beacon opens its detail, and the rail keeps the devices off the plan',async({page})=>{
  await page.goto('/?spatial&nearby');
  await expect(page.locator(`[data-beacon="${PHONE}"]`)).toBeVisible();
  await page.locator(`[data-beacon="${PHONE}"]`).click();
  await expect(page.locator('mp-glass-detail dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  const toggle=page.getByRole('button',{name:'Appareils à proximité'});
  await toggle.click();
  await expect(page.locator('.beacon')).toHaveCount(0);
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('.beacon')).toHaveCount(0);
});

test('without À proximité the plan offers nothing of it',async({page})=>{
  await page.goto('/?spatial');
  await expect(page.locator('.room-marker').first()).toBeAttached();
  await expect(page.getByRole('button',{name:'Appareils à proximité'})).toHaveCount(0);
});
