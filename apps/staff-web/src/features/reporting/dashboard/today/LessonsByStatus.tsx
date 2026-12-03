import { LESSON_STATUSES, type LessonStatus } from '@ab/catalog';
import { shareFlagSchema, StackedBar, t, useLessonStatusText } from '@ab/web-kit';

/**
 * This week's lessons by status (R-RPT-01) as one share bar: the legend prints each status's glyph,
 * word, count and share, so identity never rests on colour; only `act` and `bad` tones are flagged.
 */
export function LessonsByStatus({ counts }: { counts: Record<LessonStatus, number> }) {
  const status = useLessonStatusText();
  const segments = LESSON_STATUSES.filter((s) => counts[s] > 0).map((s) => {
    const chip = status.chip(s);
    const flag = shareFlagSchema.safeParse(chip.tone).data;
    return { key: s, label: chip.label, value: counts[s], glyph: chip.glyph, flag };
  });
  return (
    <StackedBar
      label={t.dashboard.lessonsByStatus}
      segments={segments}
      empty={t.dashboard.noLessons}
    />
  );
}
