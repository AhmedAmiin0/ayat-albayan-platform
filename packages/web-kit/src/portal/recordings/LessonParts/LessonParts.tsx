import { RadioChips } from '@ab/web-kit/components/ui/form/RadioChips';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { RecordingPlayer } from '@ab/web-kit/portal/recordings/RecordingPlayer';
import type { Props } from './LessonParts.types';
import { useLessonParts } from './use-lesson-parts';

/** A lesson recorded in parts picks one. */
export function LessonParts({ student, recordings }: Props) {
  const { choices, picked, setPicked, shown } = useLessonParts({ recordings });
  if (!shown) return null;
  return (
    <div className="grid gap-3">
      <RecordingPlayer key={picked} studentId={student.id} recording={shown} code={student.code} />
      {choices.length > 1 && (
        <RadioChips
          name={`parts-${choices[0]?.value ?? ''}`}
          legend={t.lessonFiles.partsLabel}
          options={choices}
          value={picked}
          onChange={setPicked}
        />
      )}
    </div>
  );
}
