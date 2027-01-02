import type { ReportStepState } from '@ab/client-core';
import { t, type StatusChipProps } from '@ab/web-kit';

const LOOK = {
  sent: { tone: 'ok', glyph: 'fill' },
  missing: { tone: 'act', glyph: 'hollow' },
  sending: { tone: 'neutral', glyph: 'half' },
  failed: { tone: 'bad', glyph: 'half' },
  edited: { tone: 'act', glyph: 'half' },
} as const satisfies Record<ReportStepState, Pick<StatusChipProps, 'tone' | 'glyph'>>;

/** A sign and a word, never the colour alone (docs/07). */
export const stepChip = (state: ReportStepState) => ({
  ...LOOK[state],
  label: t.reports.group[state],
});
