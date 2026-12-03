import { MAX_SEGMENTS, segmentsOf, withTrackNote } from '@ab/shared';
import { fillSlots, rangeMeta } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import type { SegmentCardProps } from './SegmentCard.types';

const fullNoteOf = (full: boolean, locked: boolean) =>
  full && !locked ? fillSlots(t.reports.v2.segmentsFull, { max: MAX_SEGMENTS }) : null;

export function segmentCardView({ s, kind }: SegmentCardProps) {
  const v2 = t.reports.v2;
  const { content } = s.values;
  const parts = segmentsOf(content, kind);
  const first = parts[0];
  const full = content.segments.length >= MAX_SEGMENTS;
  return {
    title: v2.segment[kind],
    aside: first ? rangeMeta(first.segment, v2) : null,
    parts,
    blank: !first && !full,
    canAdd: parts.length > 0 && !full && !s.locked,
    fullNote: fullNoteOf(full, s.locked),
    noteLabel: fillSlots(v2.trackNote, { track: v2.segment[kind] }),
    note: content.notes[kind] ?? '',
    onNote: (text: string) => s.edit((c) => withTrackNote(c, { kind, text })),
  };
}
