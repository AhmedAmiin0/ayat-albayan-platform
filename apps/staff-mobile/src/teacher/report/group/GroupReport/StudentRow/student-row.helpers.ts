import type { ReportStep, ReportStepState } from '@ab/client-core';
import { t, type FilterPill } from '@ab/mobile-kit';

const LOOK = {
  sent: { tone: 'ok', glyph: 'fill' },
  missing: { tone: 'act', glyph: 'hollow' },
  sending: { tone: 'neutral', glyph: 'half' },
  failed: { tone: 'bad', glyph: 'half' },
  edited: { tone: 'act', glyph: 'half' },
} as const satisfies Record<ReportStepState, Pick<FilterPill<string>, 'tone' | 'glyph'>>;

/** A sign and a word, never the colour alone (docs/07); the open one keeps the sign's colour. */
export const pillOf = ({ id, name, state }: ReportStep): FilterPill<string> => ({
  ...LOOK[state],
  value: id,
  label: `${name} · ${t.reports.group[state]}`,
  keepTone: true,
});
