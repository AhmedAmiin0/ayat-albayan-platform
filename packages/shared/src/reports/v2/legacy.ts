import { surahName } from '../quran/quran';
import type { ReportContent, SegmentKind, TajweedTopic } from './content';

/** The v1 text columns a v2 report still fills so the Google sheet reads it. */
export interface LegacyTexts {
  recited: string | null;
  newMemorization: string | null;
  revision: string | null;
  theory: string | null;
}

const rangesOf = (content: ReportContent, kind: SegmentKind): string | null => {
  const parts = content.segments
    .filter((s) => s.kind === kind)
    .map((s) => `${surahName(s.surah)} ${s.from}–${s.to}`);
  return parts.length > 0 ? parts.join('، ') : null;
};

/** Each track's parts as surah ranges joined; a track with no part is null. */
export function legacyTexts(
  content: ReportContent,
  tajweedLabel: (topic: TajweedTopic) => string,
): LegacyTexts {
  return {
    recited: rangesOf(content, 'recited'),
    newMemorization: rangesOf(content, 'new'),
    revision: rangesOf(content, 'revision'),
    theory: tajweedText(content, tajweedLabel) ?? topicText(content),
  };
}

const tajweedText = (
  content: ReportContent,
  tajweedLabel: (topic: TajweedTopic) => string,
): string | null => (content.tajweed ? tajweedLabel(content.tajweed) : null);

const topicText = (content: ReportContent): string | null =>
  content.arabic?.topic ?? content.islamic?.topic ?? null;
