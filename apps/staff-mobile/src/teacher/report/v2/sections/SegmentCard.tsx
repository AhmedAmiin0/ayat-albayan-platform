import {
  MAX_SEGMENTS,
  segmentsOf,
  TRACK_NOTE_MAX,
  withTrackNote,
  type ReportSegment,
  type SegmentKind,
} from '@ab/shared';
import { fillSlots, rangeLabel, rangeMeta } from '@ab/client-core';
import { View } from 'react-native';
import { t, locale, Button } from '@ab/mobile-kit';
import { Note } from '@/more';
import { gradePart } from '@/teacher/report/v2/hooks/content-edit';
import type { V2EntryState } from '@/teacher/report/v2/hooks/use-v2-entry';
import { Card } from '@/teacher/report/v2/ui/Card';
import { GradePills } from '@/teacher/report/v2/ui/GradePills';
import { ReportTextField } from '@/teacher/report/components/ReportTextField';
import { RangeButton } from '@/teacher/report/v2/ui/RangeButton';
import { JuzParts } from './JuzParts';

interface SegmentCardProps {
  s: V2EntryState;
  kind: SegmentKind;
  /** Opens the picker on a part (its index in content.segments) or a new one (-1). */
  onOpen: (index: number) => void;
}

interface PartProps extends SegmentCardProps {
  segment: ReportSegment | null;
  index: number;
  /** A later part of the track: its own meta line under the first. */
  later: boolean;
}

function Part({ s, kind, onOpen, segment, index, later }: PartProps) {
  const v2 = t.reports.v2;
  const title = v2.segment[kind];
  return (
    <View style={{ gap: 8 }}>
      {later && segment ? <Note>{rangeMeta(segment, v2)}</Note> : null}
      <RangeButton
        label={segment ? rangeLabel(segment, { words: v2, lang: locale }) : v2.pickRange}
        onPress={() => onOpen(index)}
        disabled={s.locked}
      />
      <GradePills
        title={title}
        value={segment?.grade ?? null}
        onChange={(grade) => s.edit((c) => gradePart(c, { index, grade }))}
        disabled={s.locked || !segment}
      />
      {segment && !s.locked ? (
        <Button
          variant="danger"
          label={v2.removeSegment}
          accessibilityLabel={`${v2.removeSegment} — ${title}`}
          onPress={() =>
            s.edit((c) => ({ ...c, segments: c.segments.filter((_, i) => i !== index) }))
          }
        />
      ) : null}
    </View>
  );
}

export function SegmentCard(p: SegmentCardProps) {
  const v2 = t.reports.v2;
  const { content } = p.s.values;
  const parts = segmentsOf(content, p.kind);
  const first = parts[0];
  const full = content.segments.length >= MAX_SEGMENTS;
  const canAdd = parts.length > 0 && !full && !p.s.locked;
  return (
    <Card title={v2.segment[p.kind]} aside={first ? rangeMeta(first.segment, v2) : null}>
      {first ? (
        parts.map(({ segment, index }, i) => (
          <Part key={index} {...p} segment={segment} index={index} later={i > 0} />
        ))
      ) : full ? null : (
        <Part {...p} segment={null} index={-1} later={false} />
      )}
      <ReportTextField
        label={fillSlots(v2.trackNote, { track: v2.segment[p.kind] })}
        placeholder={v2.trackNotePlaceholder}
        value={content.notes[p.kind] ?? ''}
        onChange={(text) => p.s.edit((c) => withTrackNote(c, { kind: p.kind, text }))}
        disabled={p.s.locked}
        maxLength={TRACK_NOTE_MAX}
      />
      {canAdd ? (
        <Button variant="secondary" label={v2.addSegment} onPress={() => p.onOpen(-1)} />
      ) : null}
      {full && !p.s.locked ? (
        <Note>{fillSlots(v2.segmentsFull, { max: MAX_SEGMENTS })}</Note>
      ) : null}
      <JuzParts s={p.s} kind={p.kind} />
    </Card>
  );
}
