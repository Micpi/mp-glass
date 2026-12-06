import { describe, expect, it } from 'vitest';
import { emptyThermalWeek, nextThermalSlot, thermalAutomation, thermalAutomationId, thermalScheduleFrom, validateThermalWeek } from '../shared/thermal-schedule';

describe('weekly thermostat program',()=>{
  it('creates one explicit start trigger per slot without turning on the climate unit',()=>{
    const week=emptyThermalWeek();week[0]!.push({start:420,end:540,temperature:21});week[3]!.push({start:720,end:900,temperature:23});
    const config=thermalAutomation('climate.bureau',week,16,30)!;
    expect(config.id).toBe('mp_nexus_thermal_bureau');
    expect(config.triggers).toEqual([{trigger:'time',at:'07:00:00',weekday:['mon'],id:'0'},{trigger:'time',at:'12:00:00',weekday:['thu'],id:'1'}]);
    expect(config.conditions).toEqual([{condition:'state',entity_id:'climate.bureau',state:['heat','cool']}]);
    expect(config.actions[0]!.choose[0]!.sequence[0]).toEqual({action:'climate.set_temperature',target:{entity_id:'climate.bureau'},data:{temperature:21}});
    expect(thermalScheduleFrom(config,16,30)).toEqual(week);
  });
  it('rejects overlaps, out-of-range values and unrelated stored automations',()=>{
    const week=emptyThermalWeek();week[0]!.push({start:420,end:600,temperature:21},{start:510,end:550,temperature:22});
    expect(validateThermalWeek(week,16,30)).toBeUndefined();
    week[0]!.pop();week[0]![0]!.temperature=33;
    expect(thermalAutomation('climate.bureau',week,16,30)).toBeUndefined();
    expect(thermalScheduleFrom({description:'Other automation'},16,30)).toBeUndefined();
    expect(thermalAutomationId('light.bureau')).toBeUndefined();
  });
});

it('uses the controller timezone and advances to the following scheduled start',()=>{
  const week=emptyThermalWeek();
  week[0]!.push({start:420,end:540,temperature:21},{start:720,end:840,temperature:22});
  expect(nextThermalSlot(week,new Date('2026-12-07T05:30:00Z'),'Europe/Paris')).toMatchObject({offset:0,slot:{start:420}});
  expect(nextThermalSlot(week,new Date('2026-12-07T06:00:00Z'),'Europe/Paris')).toMatchObject({offset:0,slot:{start:720}});
  expect(nextThermalSlot(week,new Date('2026-12-07T18:00:00Z'),'Europe/Paris')).toMatchObject({offset:7,slot:{start:420}});
  expect(nextThermalSlot(emptyThermalWeek(),new Date('2026-12-07T05:30:00Z'))).toBeUndefined();
});
