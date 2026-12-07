import { formErrorText, MoveReason } from '@ab/web-kit';
import { ConflictNotice } from '@/features/teaching/schedule/reschedule/ConflictNotice';
import { ProposalAnswer } from '@/features/teaching/schedule/reschedule/proposals/ProposalAnswer';
import { ProposalAsked } from '@/features/teaching/schedule/reschedule/proposals/ProposalAsked';
import type { ProposalBoxProps } from './ProposalBox.types';
import { useProposalBox } from './use-proposal-box';

export function ProposalBox(props: ProposalBoxProps) {
  const { form, proposal, approve, words, messages, ...box } = useProposalBox(props);
  if (!proposal) return null;
  return (
    <section aria-label={box.title} className="grid gap-3 rounded-md bg-act-soft px-4 py-3.5">
      <ProposalAsked lesson={props.lesson} proposal={proposal} words={words} />
      {box.conflicts ? (
        <ConflictNotice
          conflicts={box.conflicts}
          teacherTz={props.lesson.teacher.tz}
          busy={box.busy}
          onChangeSlot={() => approve.reset()}
          onOverride={(reason) => approve.mutate(reason)}
        />
      ) : (
        <form.AppForm>
          <ProposalAnswer
            words={words}
            busy={box.busy}
            error={approve.error}
            frame={
              <form.FormFrame id={box.formId} messages={messages}>
                {null}
              </form.FormFrame>
            }
            note={
              <form.Field name="note">
                {(f) => (
                  <MoveReason
                    value={f.state.value ?? ''}
                    onChange={f.handleChange}
                    {...box.noteWords}
                    error={formErrorText(f.state.meta.errors, messages)}
                  />
                )}
              </form.Field>
            }
            reject={<form.FormSubmit {...box.rejectButton} />}
            onApprove={() => approve.mutate(undefined)}
            onPickOther={() => props.onPickOther(proposal.proposed_starts_at)}
          />
        </form.AppForm>
      )}
    </section>
  );
}
