import { buttonVariants, Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { classroomErrorText } from '@ab/web-kit/classroom/room/livekit/errors';
import { RecordedNotice } from '@ab/web-kit/classroom/recordings/RecordedNotice';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { Props } from './LessonAction.types';
import { Hint } from './Hint';
import { useLessonAction } from './use-lesson-action';

/** Only inside the join window; our classroom admits via the API after the recording consent. */
export function LessonAction(props: Props) {
  const { join, label, wait } = useLessonAction(props);
  if (wait === null) return null;
  if (wait !== undefined) return <Hint text={wait} />;
  if (props.lesson.way_in === 'external' && props.lesson.meeting_url) {
    return (
      <a
        href={props.lesson.meeting_url}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonVariants({ size: 'lg', className: 'animate-pop-in' })}
      >
        {label}
      </a>
    );
  }
  return (
    // Pops in once when the window opens and the hint gives way to the button.
    <div className="grid animate-pop-in gap-2">
      {join.isError && <FormAlert>{classroomErrorText(join.error)}</FormAlert>}
      <RecordedNotice />
      <Button type="button" size="lg" disabled={join.isPending} onClick={() => join.mutate()}>
        {join.isPending ? t.portal.joining : label}
      </Button>
    </div>
  );
}
