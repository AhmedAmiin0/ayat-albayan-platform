import { t } from '@ab/web-kit';
import { OpenPaper } from '@/features/people/staff/records/PapersCard/OpenPaper';
import { LAST_DAY } from '@/features/people/staff/records/PapersCard/paper-fields';
import { ReplacesField } from '@/features/people/staff/records/PapersCard/ReplacesField';
import { StaffFormDialog } from '@/features/people/staff/StaffFormDialog';
import type { AcceptDialogProps } from './AcceptDialog.types';
import { useAcceptDialog } from './use-accept-dialog';

/** What somebody sent: read it, set its last day, and take it over. */
export function AcceptDialog(props: AcceptDialogProps) {
  const { form, title, older } = useAcceptDialog(props);
  return (
    <StaffFormDialog
      form={form}
      title={title}
      description={t.hr.file.papers.accept.intro}
      submitLabel={t.hr.file.papers.accept.submit}
      onClose={props.onClose}
    >
      <div className="grid justify-items-start gap-2">
        <OpenPaper personId={props.personId} paper={props.paper} look="text" />
      </div>
      <form.AppField name="valid_until">{(f) => <f.TextField {...LAST_DAY} />}</form.AppField>
      <form.AppField name="replaces">
        {(f) => <ReplacesField older={older} value={f.state.value} onChange={f.handleChange} />}
      </form.AppField>
    </StaffFormDialog>
  );
}
