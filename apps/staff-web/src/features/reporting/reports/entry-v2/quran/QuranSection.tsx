import { placeRanges, SEGMENT_KINDS, TAJWEED_TOPICS, type MemoryView, type SurahRange } from '@ab/shared';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import type { ReportEntryV2State } from '@/features/reporting/reports/entry-v2/use-report-entry-v2';
import { ToggleChips } from '@/features/reporting/reports/entry-v2/ToggleChips';
import { CARD, CARD_TITLE, OPTIONAL } from '@/features/reporting/reports/entry-v2/v2-classes';
import { WordMarksCard } from '@/features/reporting/reports/entry-v2/WordMarksCard';
import { pickTarget, surahRoom, type PickTarget } from './picker-state';
import { SegmentCard } from './SegmentCard';
import { SurahPicker } from './SurahPicker';

export interface QuranSectionProps {
  s: ReportEntryV2State;
  memory: MemoryView | null | undefined;
}

/** Quran: the three tracks with their surah and juz parts, the picker, and the tajweed topic. */
export function QuranSection({ s, memory }: QuranSectionProps) {
  const v2 = t.reports.v2;
  const [target, setTarget] = useState<PickTarget | null>(null);
  const { content } = s.values;
  const done = (ranges: SurahRange[]) => {
    if (!target) return;
    s.setContent((c) => placeRanges(c, { ...target, ranges }));
    setTarget(null);
  };
  const tajweed = TAJWEED_TOPICS.map((k) => ({ value: k, label: v2.tajweed[k] }));
  return (
    <>
      {SEGMENT_KINDS.map((kind) => (
        <SegmentCard
          key={kind}
          s={s}
          kind={kind}
          onPick={(index) => setTarget(pickTarget(content, { kind, index, memory }))}
        />
      ))}
      <section aria-label={v2.tajweedTitle} className={CARD}>
        <h3 className={CARD_TITLE}>
          {v2.tajweedTitle} <span className={OPTIONAL}>{v2.optional}</span>
        </h3>
        <ToggleChips
          label={v2.tajweedTitle}
          options={tajweed}
          selected={content.tajweed ? [content.tajweed] : []}
          onToggle={(k) => s.setContent((c) => ({ ...c, tajweed: c.tajweed === k ? null : k }))}
        />
      </section>
      <WordMarksCard s={s} />
      {target && (
        <SurahPicker
          title={v2.segment[target.kind]}
          target={target}
          recent={memory?.recent_surahs ?? []}
          room={surahRoom(content, target.index)}
          onDone={done}
          onClose={() => setTarget(null)}
        />
      )}
    </>
  );
}
