import { t, InsetGroup, ErrorLine, Section } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { AssistantPicker } from '@/classroom/assistants/AssistantPicker';
import { AssistantRow } from './AssistantRow';
import type { AssistantsSectionProps } from './AssistantsSection.types';
import { useAssistantsSection } from './use-assistants-section';

export function AssistantsSection({ studentId }: AssistantsSectionProps) {
  const s = useAssistantsSection(studentId);
  if (s.hidden) return null;
  return (
    <Section title={t.classroom.assistants.title}>
      {s.loading ? <Note>{t.common.loading}</Note> : null}
      {s.empty ? <Note>{t.classroom.assistants.none}</Note> : null}
      <InsetGroup>
        {s.list.map((a) => (
          <AssistantRow key={a.profile_id} assistant={a} onRemove={s.onRemove} busy={s.removing} />
        ))}
      </InsetGroup>
      {s.free ? <AssistantPicker free={s.free} onPick={s.onAdd} /> : null}
      {s.failed ? <ErrorLine message={t.common.error} /> : null}
    </Section>
  );
}
