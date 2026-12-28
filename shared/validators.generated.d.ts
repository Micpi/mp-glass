import type { ProjectConfig } from './models';
import type { SpatialPlan } from './spatial';
export function validProject(value: unknown): value is ProjectConfig;
export function validSpatial(value: unknown): value is SpatialPlan;
