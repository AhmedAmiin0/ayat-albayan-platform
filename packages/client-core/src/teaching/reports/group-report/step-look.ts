import type { Glyph, Tone } from '@ab/money';
import type { ReportStepState } from './group-report.types';

/** The sign beside each state's word in the row of students. */
export const STEP_LOOK = {
  sent: { tone: 'ok', glyph: 'fill' },
  missing: { tone: 'act', glyph: 'hollow' },
  sending: { tone: 'neutral', glyph: 'half' },
  failed: { tone: 'bad', glyph: 'struck' },
  edited: { tone: 'act', glyph: 'half' },
} as const satisfies Record<ReportStepState, { tone: Tone; glyph: Glyph }>;
