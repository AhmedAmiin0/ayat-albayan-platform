import { FormAlert, t } from '@ab/web-kit';
import { ComposerBox } from '@/features/messaging/inbox/composer/components/ComposerBox';
import { MentionPicker } from './MentionPicker';
import type { NoteComposerProps } from './NoteComposer.types';
import { useNoteComposer } from './use-note-composer';

/** A note for the team only, on today's growing box; saving keeps it, nothing is sent. */
export function NoteComposer(props: NoteComposerProps) {
  const v = useNoteComposer(props);
  return (
    <form id={v.formId} onSubmit={v.submit} className="grid gap-1.5 rounded-xl bg-act-soft p-1.5">
      <p className="px-1 text-2xs font-semibold text-act">{t.crm.inbox.notes.hidden}</p>
      <ComposerBox
        field={v.field}
        fieldRef={v.fieldRef}
        onText={v.onText}
        tools={<MentionPicker people={v.people} onPick={v.mention} />}
        send={v.send}
        formId={v.formId}
        invalid={v.invalid}
      />
      {v.error && <FormAlert>{v.error}</FormAlert>}
    </form>
  );
}
