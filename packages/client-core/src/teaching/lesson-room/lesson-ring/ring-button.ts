import { ringRefusalSchema, ringStatusSchema, type RingCallee } from '@ab/shared';
import { z } from 'zod';
import { ringButtonKindSchema, ringChipSchema } from './lesson-ring.schemas';
import type { RingButtonView } from './lesson-ring.types';

/** A refusal the person cannot act on hides the button (docs/76 §9.3). */
const KIND_OF = z.record(ringRefusalSchema, ringButtonKindSchema).readonly().decode({
  ring_off: 'hidden',
  outside_window: 'hidden',
  not_platform: 'hidden',
  group_lesson: 'hidden',
  no_callee: 'hidden',
  callee_in_room: 'in_room',
  already_ringing: 'ringing',
  ring_limit: 'spent',
});

const CHIP_OF = z.record(ringStatusSchema, ringChipSchema.nullable()).readonly().decode({
  ringing: null,
  joined: 'joined',
  declined: 'declined',
  missed: 'missed',
});

export const ringButtonView = (
  callee: Pick<RingCallee, 'refusal' | 'last' | 'left'>,
): RingButtonView => ({
  kind: callee.refusal === null ? 'ring' : KIND_OF[callee.refusal],
  chip: callee.last === null ? null : CHIP_OF[callee.last.status],
  left: callee.left,
});
