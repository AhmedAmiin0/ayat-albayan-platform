import { TRACK_NOTE_MAX } from '@ab/shared';
import { t, Button } from '@ab/mobile-kit';
import { Note } from '@/more';
import { Card } from '@/teacher/report/v2/ui/Card';
import { ReportTextField } from '@/teacher/report/components/ReportTextField';
import { JuzParts } from '@/teacher/report/v2/sections/JuzParts';
import { Part } from './Part';
import type { SegmentCardProps } from './SegmentCard.types';
import { segmentCardView } from './segment-card.helpers';

export function SegmentCard(p: SegmentCardProps) {
  const c = segmentCardView(p);
  return (
    <Card title={c.title} aside={c.aside}>
      {c.parts.map(({ segment, index }, i) => (
        <Part key={index} {...p} segment={segment} index={index} later={i > 0} />
      ))}
      {c.blank ? <Part {...p} segment={null} index={-1} later={false} /> : null}
      <ReportTextField
        label={c.noteLabel}
        placeholder={t.reports.v2.trackNotePlaceholder}
        value={c.note}
        onChange={c.onNote}
        disabled={p.s.locked}
        maxLength={TRACK_NOTE_MAX}
      />
      {c.canAdd ? (
        <Button variant="secondary" label={t.reports.v2.addSegment} onPress={() => p.onOpen(-1)} />
      ) : null}
      {c.fullNote ? <Note>{c.fullNote}</Note> : null}
      <JuzParts s={p.s} kind={p.kind} />
    </Card>
  );
}
