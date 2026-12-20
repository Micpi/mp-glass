import { expect, test } from '@playwright/test';
import type { Hass } from '../../frontend/ha/client';
import type { SpatialPlan } from '../../shared/spatial';

for (const [width,height] of [[390,844],[1440,900]] as const) {
  test(`Bureau / Solemio depuis Climat à ${width}px`, async ({page}) => {
    page.setDefaultTimeout(15000);
    await page.setViewportSize({width,height});
    const wallpaper=width===390?'dunes':'nuit';
    await page.addInitScript(w=>localStorage.setItem('mp-nexus.appearance',JSON.stringify({wallpaper:w,nightWallpaper:w})),wallpaper);
    await page.goto('/?spatial&v2');
    const nexus=page.locator('mp-nexus-view-v2');
    const backdrop=nexus.locator('.backdrop').first();
    await expect(backdrop).toHaveCSS('background-image',new RegExp(wallpaper));
    await nexus.getByRole('group',{name:'Ambiance du plan'}).getByRole('button',{name:'Climat',exact:true}).click();
    const viewer=nexus.locator('mp-spatial-viewer').first();
    await viewer.evaluate((v: HTMLElement & {plan:SpatialPlan;hass:Hass;requestUpdate():void}) => {
      const plan=v.plan;
      const room=plan.floors[0]!.rooms.find(r=>r.id==='living')!;
      const id='climate.solemio', auto='automation.nexus_bureau';
      const fixture=v.hass.states['climate.cuisine']!;
      // Keep the plan object the page already holds. A clone is replaced on the next refresh, and that closes the popup.
      room.name='Bureau'; delete room.areaId; plan.floors[0]!.rooms=[room];
      room.entityIds=[id,'climate.secondaire'];
      const states:Hass['states']={...v.hass.states,[id]:{...fixture,entity_id:id,attributes:{...fixture.attributes,friendly_name:'Solemio'}},
        'climate.secondaire':{...fixture,entity_id:'climate.secondaire',attributes:{...fixture.attributes,friendly_name:'Secondaire'}},
        [auto]:{entity_id:auto,state:'on',attributes:{id:'mp_nexus_thermal_solemio'}}};
      const calls:string[]=[];
      v.dataset.calls='[]';
      const week=Array.from({length:7},()=>[{start:420,end:540,temperature:21}]);
      const hass: Hass={...v.hass,states,fetchWithAuth:async(path,init)=>{
        if(init?.method || !String(path).endsWith('/mp_nexus_thermal_solemio')) throw Error('Requête inattendue');
        return Response.json({description:'MP_NEXUS_THERMAL_V1:'+JSON.stringify(week)});
      },callService:async(domain,service,data)=>{
        calls.push([domain,service,data.entity_id].join('/'));v.dataset.calls=JSON.stringify(calls);
        const thermostat=states[id]!;
        if(domain==='automation' && data.entity_id===auto) states[auto]={...states[auto]!,state:service==='turn_off'?'off':'on'};
        if(service==='set_hvac_mode') states[id]={...thermostat,state:String(data.hvac_mode),attributes:{...thermostat.attributes,hvac_action:data.hvac_mode==='heat'?'heating':'idle'}};
        v.hass={...hass,states:{...states}};
      }};
      Object.assign(v.hass,hass);
      v.hass={...hass};
      v.requestUpdate();
    });
    await viewer.getByRole('button',{name:/^Climat · Bureau ·/}).click();
    const popup=viewer.locator('dialog.equipment-popup');
    await expect(popup.locator('.ambient-item')).toHaveCount(2);
    await popup.getByRole('button',{name:/Informations de Solemio/}).click();
    const card=popup.locator('mp-room-thermostat');
    await expect(card.locator('.identity')).toContainText('Solemio');
    expect(await popup.evaluate(e=>getComputedStyle(e).backdropFilter)).toContain('blur');
    const roomTone=await viewer.locator('.reading.temp').first().evaluate(e=>getComputedStyle(e).getPropertyValue('--tone').trim());
    expect(roomTone).toBeTruthy();
    expect(await card.locator('.window').evaluate(e=>getComputedStyle(e).getPropertyValue('--sky').trim())).toBe(roomTone);
    await expect(card.locator('[data-air=cool]')).toBeVisible();
    const calendar=()=>popup.getByRole('button',{name:'Programme hebdomadaire'});
    await expect(popup.locator('.schedule-preview')).toBeVisible();
    await calendar().click();
    await popup.getByRole('button',{name:'Mettre en pause'}).click();
    await expect(popup.locator('.program-status')).toHaveText('Mode manuel');
    await calendar().click();
    await expect(popup.locator('.schedule-preview')).toContainText('Programme en pause');
    await calendar().click();
    await popup.getByRole('button',{name:'Réactiver le programme'}).click();
    await expect(popup.locator('.program-status')).toHaveText('Programme actif');
    await expect(viewer).toHaveAttribute('data-calls',JSON.stringify(['automation/turn_off/automation.nexus_bureau','automation/turn_on/automation.nexus_bureau']));
    await calendar().click();
    await card.locator('.fan-disclosure summary').click();
    await card.getByRole('button',{name:'Forte',exact:true}).click();
    await expect(viewer).toHaveAttribute('data-calls',/climate\/set_fan_mode\/climate.solemio/);
    await expect(card.getByRole('button',{name:'Chauffage',exact:true})).toBeEnabled();
    await card.getByRole('button',{name:'Chauffage',exact:true}).click();
    await expect(card.locator('[data-air=heat]')).toBeVisible();
    for (const mode of ['Arrêt','Automatique']) {
      await card.getByRole('button',{name:mode,exact:true}).first().click();
      await expect(card.getByRole('group',{name:'Mode',exact:true}).getByRole('button',{name:mode,exact:true})).toHaveAttribute('aria-pressed','true');
      await expect(card.locator('.schedule-preview')).toHaveCount(0);
      if(mode==='Arrêt'){
        await expect(card.locator('[data-air]')).toHaveCount(0);
        await expect(card.getByRole('slider')).toHaveCount(0);
        await expect(card.locator('.set')).toHaveCount(0);
      }
      await calendar().click();
      await expect(popup.locator('.program-status')).toHaveText('Programme actif');
      await calendar().click();
    }
  });
}
