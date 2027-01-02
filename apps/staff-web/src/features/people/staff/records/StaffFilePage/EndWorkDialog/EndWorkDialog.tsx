import { formErrorText, RadioChips, t } from '@ab/web-kit';
import { OpenItems } from '@/features/people/staff/records/StaffFilePage/OpenItems';
import { StaffFormDialog } from '@/features/people/staff/StaffFormDialog';
import { END_KINDS, END_MESSAGES, LAST_DAY } from './end-work.helpers';
import type { EndWorkDialogProps } from './EndWorkDialog.types';
import { useEndWorkDialog } from './use-end-work-dialog';

/** The last day and the reason; what is still open is a list to walk through, never a lock. */
export function EndWorkDialog(props: EndWorkDialogProps) {
  const { form, title, kindName, theirEnd, busy } = useEndWorkDialog(props);
  return (
    <StaffFormDialog
      form={form}
      title={title}
      description={t.hr.file.ending.intro}
      submitLabel={t.hr.file.ending.submit}
      messages={END_MESSAGES}
      onClose={props.onClose}
    >
      <form.AppField name="ended_on">{(f) => <f.TextField {...LAST_DAY} />}</form.AppField>
      <form.AppField name="end_kind">
        {(f) => (
          <div className="grid gap-1.5">
            <RadioChips
              name={kindName}
              legend={t.hr.file.ending.kind}
              options={END_KINDS}
              value={f.state.value}
              onChange={f.handleChange}
              invalid={f.state.meta.errors.length > 0}
              describedBy={`${kindName}-error`}
              required
            />
            <p id={`${kindName}-error`} role="alert" className="text-xs text-danger empty:hidden">
              {formErrorText(f.state.meta.errors)}
            </p>
          </div>
        )}
      </form.AppField>
      <div inert={busy}>
        <OpenItems person={props.person} onLeave={props.onClose} />
      </div>
      <p role="status" className="text-sm font-semibold text-act empty:hidden">
        {theirEnd}
      </p>
    </StaffFormDialog>
  );
}
