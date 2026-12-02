import { Button, FormAlert, t } from '@ab/web-kit';
import { AssistantPicker } from './AssistantPicker';
import type { AssistantsManagerProps } from './AssistantsManager.types';
import { useAssistantsManager } from './use-assistants-manager';

/** Admin, student profile: the assistants allowed into this student's lessons. */
export function AssistantsManager({ studentId }: AssistantsManagerProps) {
  const m = useAssistantsManager(studentId);
  return (
    <section
      aria-label={t.classroom.assistants.title}
      className="mt-6 grid gap-3 border-t border-rule pt-4"
    >
      <h2 className="font-display text-h4 font-bold">{t.classroom.assistants.title}</h2>
      {m.empty && <p className="text-sm text-ink-2">{t.classroom.assistants.none}</p>}
      <ul className="grid gap-2">
        {m.list.map((a) => (
          <li key={a.profile_id} className="flex items-center justify-between gap-3 text-sm">
            <span>{a.full_name}</span>
            <Button
              type="button"
              variant="danger-quiet"
              size="sm"
              disabled={m.removing}
              onClick={() => m.removeOne(a.profile_id)}
            >
              {t.classroom.assistants.remove}
            </Button>
          </li>
        ))}
      </ul>
      <AssistantPicker m={m} />
      {m.failed && <FormAlert>{t.common.error}</FormAlert>}
    </section>
  );
}
