import { describe, expect, it } from 'vitest';
import { flattenDxf, parseDxf } from '../shared/dxf';
import { furnitureParts } from '../shared/furniture';
import { openLevel, rebuildLevel } from '../shared/level';
import { examplePlan, FURNITURE_KINDS, FURNITURE_SIZES, furnitureCorners, parseSpatial, stackFloors, type SpatialFurniture } from '../shared/spatial';

const furnished = (...furniture: unknown[]) => { const plan = examplePlan(); plan.floors[0]!.rooms[0]!.furniture = furniture as SpatialFurniture[]; return plan; };
describe('furniture of the plan', () => {
  it('accepts every kind, refuses a repeated id, an unknown kind and absurd sizes', () => {
    expect(parseSpatial(furnished(...FURNITURE_KINDS.map(kind => ({ id: kind, kind, at: [2, 2], rotation: 90, width: 1 })))).floors[0]!.rooms[0]!.furniture).toHaveLength(FURNITURE_KINDS.length);
    for (const bad of [[{ id: 'a', kind: 'sofa', at: [1, 1] }, { id: 'a', kind: 'bed', at: [2, 2] }], [{ id: 'a', kind: 'piano', at: [1, 1] }], [{ id: 'a', kind: 'sofa', at: [1, 1], width: 40 }], [{ id: 'a', kind: 'sofa', at: [1, 1], rotation: -5 }], [{ id: 'a', kind: 'sofa', at: [1, 1], entityId: 'light.a' }]]) expect(() => parseSpatial(furnished(...bad))).toThrow();
  });
  it('draws each kind within its own footprint, close to the floor', () => {
    for (const kind of FURNITURE_KINDS) {
      const size = FURNITURE_SIZES[kind], parts = furnitureParts({ kind, ...size }); expect(Math.min(...parts.map(p => p.from)), kind).toBeLessThan(.1);
      for (const part of parts) { expect(part.to).toBeGreaterThan(part.from); for (const [x, y] of part.points) { expect(Math.abs(x), kind).toBeLessThanOrEqual(size.width / 2 + 1e-6); expect(Math.abs(y), kind).toBeLessThanOrEqual(size.depth / 2 + 1e-6); } }
    }
  });
  it('turns clockwise on the plan, its back first', () => { const [backLeft, backRight] = furnitureCorners({ id: 'a', kind: 'sofa', at: [0, 0], width: 2, depth: 1, rotation: 90 }); expect(backLeft!.map(v => Math.round(v * 100) / 100 + 0)).toEqual([.5, -1]); expect(backRight!.map(v => Math.round(v * 100) / 100 + 0)).toEqual([.5, 1]); });
  it('follows its room when the level is edited and when floors are stacked', () => {
    const plan = furnished({ id: 'a', kind: 'sofa', at: [1, 1] }), level = openLevel(plan.floors[0]!.rooms), step = 100 / level.frame.width * 1000;
    const moved = rebuildLevel(level, level.zones.map(z => z.id === 'living' ? { ...z, box_2d: [z.box_2d[0]!, z.box_2d[1]! - step, z.box_2d[2]!, z.box_2d[3]! - step] } : z), () => 'new').level;
    expect(moved.rooms[0]!.furniture![0]!.at[0]).toBeCloseTo(0, 1);
    plan.floors.push({ id: 'up', name: 'Up', elevation: 3, height: 2.5, rooms: [{ id: 'u', name: 'U', polygon: [[0, 0], [2, 0], [2, 2], [0, 2]], furniture: [{ id: 'b', kind: 'bed', at: [1, 1] }] }] });
    const up = stackFloors(plan.floors).find(f => f.id === 'up')!.rooms[0]!; expect(up.furniture![0]!.at).toEqual([(up.polygon[0]![0] + up.polygon[2]![0]) / 2, (up.polygon[0]![1] + up.polygon[2]![1]) / 2]);
  });
  it('places the blocks of a drawing, nested, turned and scaled ones too', () => {
    const line = (x0: number, y0: number, x1: number, y1: number) => `0\nLINE\n8\n0\n10\n${x0}\n20\n${y0}\n11\n${x1}\n21\n${y1}\n`, box = line(0, 0, 2, 0) + line(2, 0, 2, 1) + line(2, 1, 0, 1) + line(0, 1, 0, 0);
    const text = `0\nSECTION\n2\nBLOCKS\n0\nBLOCK\n2\nLIT\n10\n0\n20\n0\n${box}0\nENDBLK\n0\nBLOCK\n2\nCHAMBRE\n10\n0\n20\n0\n0\nINSERT\n8\nMOBILIER\n2\nLIT\n10\n10\n20\n0\n0\nENDBLK\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n0\nINSERT\n8\nPLAN\n2\nCHAMBRE\n10\n0\n20\n0\n50\n90\n41\n2\n42\n2\n0\nENDSEC\n0\nEOF\n`;
    const flat = flattenDxf(parseDxf(text)), bed = flat.placed.find(p => p.name === 'LIT')!; expect(flat.shapes).toHaveLength(4); expect(flat.shapes.every(s => s.layer === 'MOBILIER')).toBe(true);
    expect(bed.at.map(v => Math.round(v * 1000) / 1000)).toEqual([-1, 22]); expect(bed.size.map(v => Math.round(v * 1000) / 1000)).toEqual([4, 2]); expect(Math.round(bed.rotation)).toBe(90);
  });
});
