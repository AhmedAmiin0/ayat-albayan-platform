import type { Glyph, Tone } from '@ab/money';
import type { ReportState } from '@/calendar/details/details-text';

export const REPORT: Record<ReportState, { tone: Tone; glyph: Glyph }> = {
  submitted: { tone: 'ok', glyph: 'fill' },
  draft: { tone: 'act', glyph: 'half' },
  none: { tone: 'act', glyph: 'hollow' },
};
