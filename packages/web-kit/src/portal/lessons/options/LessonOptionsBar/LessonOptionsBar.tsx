import { Button } from '@ab/web-kit/components/ui/form/Button';
import { FormAlert } from '@ab/web-kit/components/ui/form/FormAlert';
import { AskTimeDrawer } from '@ab/web-kit/portal/lessons/options/AskTimeDrawer';
import { DeclinePanel } from '@ab/web-kit/portal/lessons/options/DeclinePanel';
import type { LessonOptionsBarProps } from './LessonOptionsBar.types';
import { A, VARIANT } from './lesson-options-bar.helpers';
import { useLessonOptionsBar } from './use-lesson-options-bar';

/** A one-tap answer shows at once; a refusal replaces it with the reason. */
export function LessonOptionsBar({ lesson, student, now }: LessonOptionsBarProps) {
  const { open, setOpen, said, action, ids, send, pick, options } = useLessonOptionsBar({
    lesson,
    student,
    now,
  });
  return (
    <div className="grid gap-2">
      {said && (
        <p role="status" className="animate-fade-up text-sm font-semibold text-ok">
          {said}
        </p>
      )}
      {action.error && open !== 'ask' && <FormAlert>{action.error}</FormAlert>}
      {open === 'decline' ? (
        <DeclinePanel
          lesson={lesson}
          busy={action.busy}
          onDecline={(reason) => send({ kind: 'cancel', ...ids, reason })}
          onBack={() => setOpen(null)}
        />
      ) : (
        <div className="flex flex-wrap gap-2">
          {options.map((o) => (
            <Button
              key={o}
              type="button"
              variant={VARIANT[o]}
              disabled={action.busy}
              onClick={pick[o]}
            >
              {A[o]}
            </Button>
          ))}
        </div>
      )}
      {open === 'ask' && (
        <AskTimeDrawer
          lesson={lesson}
          student={student}
          busy={action.busy}
          error={action.error}
          onClose={() => setOpen(null)}
          onSend={(ask) => send({ kind: 'request', ...ids, ...ask })}
        />
      )}
    </div>
  );
}
