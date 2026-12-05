import { surahName } from '../quran/quran';
import type { ReportContent, SegmentKind, TajweedTopic } from './content';

/** The v1 text columns a v2 report still fills so the Google sheet reads it. */
export interface LegacyTexts {
  recited: string | null;
  newMemorization: string | null;
  revision: string | null;
  theory: string | null;
}

type JuzLabel = (juz: number) => string;

const rangesOf = (content: ReportContent, kind: SegmentKind, juzLabel: JuzLabel): string | null => {
  const ranges = content.segments
    .filter((s) => s.kind === kind)
    .map((s) => `${surahName(s.surah)} ${s.from}–${s.to}`);
  const juz = content.juzParts.filter((p) => p.kind === kind).map((p) => juzLabel(p.juz));
  const parts = [...ranges, ...juz];
  return parts.length > 0 ? parts.join('، ') : null;
};

/** Each track's surah ranges, then its juz, joined; a track with no part is null. */
export function legacyTexts(
  content: ReportContent,
  tajweedLabel: (topic: TajweedTopic) => string,
  juzLabel: JuzLabel,
): LegacyTexts {
  return {
    recited: rangesOf(content, 'recited', juzLabel),
    newMemorization: rangesOf(content, 'new', juzLabel),
    revision: rangesOf(content, 'revision', juzLabel),
    theory: tajweedText(content, tajweedLabel) ?? topicText(content),
  };
}

const tajweedText = (
  content: ReportContent,
  tajweedLabel: (topic: TajweedTopic) => string,
): string | null => (content.tajweed ? tajweedLabel(content.tajweed) : null);

const topicText = (content: ReportContent): string | null =>
  content.arabic?.topic ?? content.islamic?.topic ?? null;
