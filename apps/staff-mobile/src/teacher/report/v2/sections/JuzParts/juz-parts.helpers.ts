import { fillSlots } from '@ab/client-core';
import { JUZ_NAMES, juzPartsOf, type ReportContent, type SegmentKind } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import type { JuzPartView } from './JuzParts.types';

export const juzLabel = (juz: number): string =>
  fillSlots(t.reports.v2.juzValue, { juz, name: JUZ_NAMES[juz - 1] ?? '' });

/** A track's juz parts in the order they were added, each with its label. */
export const juzPartViews = (content: ReportContent, kind: SegmentKind): JuzPartView[] =>
  juzPartsOf(content, kind).map(({ part, index }) => ({ index, part, label: juzLabel(part.juz) }));
