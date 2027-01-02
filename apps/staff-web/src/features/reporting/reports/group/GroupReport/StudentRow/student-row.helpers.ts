import { t } from '@ab/web-kit';

/** A sign and a word, never the colour alone (docs/07). */
export const stepChip = (sent: boolean) =>
  sent
    ? ({ tone: 'ok', glyph: 'fill', label: t.reports.group.sent } as const)
    : ({ tone: 'act', glyph: 'hollow', label: t.reports.group.missing } as const);
