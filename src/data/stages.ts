import type { StageDefinition } from '../types';
import { STAGES_1_TO_4 } from './stages1to4';
import { STAGES_5_TO_8 } from './stages5to8';
import { STAGE_9 } from './stage9';
import { STAGE_10 } from './stage10';

export const ALL_STAGES: StageDefinition[] = [...STAGES_1_TO_4, ...STAGES_5_TO_8, STAGE_9, STAGE_10];

export function getStageById(id: string): StageDefinition | undefined {
  return ALL_STAGES.find((s) => s.id === id);
}

export function getStageByNumber(num: number): StageDefinition | undefined {
  return ALL_STAGES.find((s) => s.number === num);
}
