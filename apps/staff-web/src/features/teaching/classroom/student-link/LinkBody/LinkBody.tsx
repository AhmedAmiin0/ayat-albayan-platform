import { Cartouche, t } from '@ab/web-kit';
import { StudentLessonPanel } from '@/features/teaching/classroom/student-link/StudentLessonPanel';
import type { LinkBodyProps } from './LinkBody.types';

/** The student's greeting, then their lesson, or a note that none is coming. */
export function LinkBody({ data, now, pending, error, onJoin }: LinkBodyProps) {
  if (!data) return null;
  return (
    <>
      <Cartouche>{t.studentLink.page.greeting.replace('{name}', data.first_name)}</Cartouche>
      {data.lesson ? (
        <StudentLessonPanel
          lesson={data.lesson}
          firstName={data.first_name}
          now={now}
          pending={pending}
          error={error}
          onJoin={onJoin}
        />
      ) : (
        <p className="text-body text-ink-2">{t.studentLink.page.none}</p>
      )}
    </>
  );
}
