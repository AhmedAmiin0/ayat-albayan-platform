import {
  placeRanges,
  SEGMENT_KINDS,
  TAJWEED_TOPICS,
  segmentsOf,
  type SegmentKind,
} from '@ab/shared';
import { useState } from 'react';
import { View } from 'react-native';
import { t } from '@ab/mobile-kit';
import { toggleTajweed } from '@/teacher/report/v2/hooks/content-edit';
import type { V2EntryState } from '@/teacher/report/v2/hooks/use-v2-entry';
import { surahRoom } from '@/teacher/report/v2/picker/pick-cap';
import { startDraft } from '@/teacher/report/v2/picker/picker-state';
import { SurahPickerSheet } from '@/teacher/report/v2/picker/SurahPickerSheet';
import { Card } from '@/teacher/report/v2/ui/Card';
import { Pills } from '@/teacher/report/v2/ui/Pills';
import { SegmentCard } from './SegmentCard';

interface Target {
  kind: SegmentKind;
  index: number;
}

/** A new part starts after the track's last part today, else after the last saved one. */
export function QuranSection({ s }: { s: V2EntryState }) {
  const v2 = t.reports.v2;
  const [target, setTarget] = useState<Target | null>(null);
  const { content } = s.values;
  const memory = s.entry.memory;
  const startOf = ({ kind, index }: Target) =>
    startDraft({
      current: content.segments[index] ?? null,
      last: segmentsOf(content, kind).at(-1)?.segment ?? memory?.last[kind] ?? null,
    });
  const tajweed = TAJWEED_TOPICS.map((k) => ({ value: k, label: v2.tajweed[k] }));
  return (
    <View style={{ gap: 14 }}>
      {SEGMENT_KINDS.map((kind) => (
        <SegmentCard key={kind} s={s} kind={kind} onOpen={(index) => setTarget({ kind, index })} />
      ))}
      <Card title={v2.tajweedTitle} optional>
        <Pills
          label={v2.tajweedTitle}
          items={tajweed}
          isOn={(k) => k === content.tajweed}
          onPress={(k) => s.edit((c) => toggleTajweed(c, k))}
          disabled={s.locked}
        />
      </Card>
      {target ? (
        <SurahPickerSheet
          title={v2.segment[target.kind]}
          start={startOf(target)}
          recent={memory?.recent_surahs ?? []}
          room={surahRoom(content, target.index)}
          onCancel={() => setTarget(null)}
          onDone={(ranges) => {
            s.edit((c) => placeRanges(c, { ...target, ranges }));
            setTarget(null);
          }}
        />
      ) : null}
    </View>
  );
}
