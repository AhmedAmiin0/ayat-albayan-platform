import { EmptyState } from '@ab/web-kit/components/ui/display/empty-state';
import { SectionHeader } from '@ab/web-kit/components/ui/surface/SectionHeader';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { LessonPanel } from '@ab/web-kit/portal/recordings/LessonPanel';
import { RecordingRowButton } from '@ab/web-kit/portal/recordings/RecordingRowButton';
import type { Props } from './List.types';
import { useList } from './use-list';

export function List({ data, student, onOpenReport }: Props) {
  const l = useList({ data, student });
  if (l.empty) return <EmptyState title={t.lessonFiles.empty}>{l.emptyText}</EmptyState>;
  return (
    <div className="@container grid gap-5">
      <p className="text-sm text-ink-3">{l.hint}</p>
      <div ref={l.card} className="scroll-mt-20">
        {l.picked && (
          <LessonPanel
            key={l.picked}
            student={student}
            lessonId={l.picked}
            onOpenReport={onOpenReport}
          />
        )}
      </div>
      {l.months.map(({ month, name, rows }) => (
        <section key={month} aria-label={name} className="grid gap-2">
          <SectionHeader title={name} level={3} />
          <div className="grid gap-2 @xl:grid-cols-2">
            {rows.map((row) => (
              <RecordingRowButton
                key={row.id}
                row={row}
                student={student}
                parts={l.partsOf(row.lesson_id)}
                picked={row.lesson_id === l.picked}
                playing={l.isPlaying(row.lesson_id)}
                marks={l.marks}
                onPick={() => l.pick(row.lesson_id)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
