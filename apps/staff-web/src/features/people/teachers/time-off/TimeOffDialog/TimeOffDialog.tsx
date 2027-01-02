import { counted } from '@ab/core';
import { Button, Dialog, FormAlert, t } from '@ab/web-kit';
import { TouchedLessons } from '@/features/people/teachers/time-off/TouchedLessons';
import { TimeOffFields } from './TimeOffFields';
import { TimeOffSaved } from './TimeOffSaved';
import type { TimeOffDialogProps } from './TimeOffDialog.types';
import { useTimeOffDialog } from './use-time-off-dialog';

/** Adds or changes one-off days off (R-TCH-02). Instants are sent as UTC (rule 6). */
export function TimeOffDialog(props: TimeOffDialogProps) {
  const v = useTimeOffDialog(props);
  if (v.savedId) return <TimeOffSaved timeOffId={v.savedId} onClose={props.onClose} />;
  return (
    <Dialog
      title={v.words.title}
      onClose={props.onClose}
      hint={v.hint}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={props.onClose}>
            {t.common.cancel}
          </Button>
          <Button type="submit" form={v.formId} disabled={v.saving || v.counting}>
            {v.saving ? t.common.saving : v.words.submit}
          </Button>
        </>
      }
    >
      <form id={v.formId} className="grid gap-4 sm:grid-cols-2" onSubmit={v.submit} noValidate>
        <TimeOffFields draft={v.draft} errors={v.dayErrors} onChange={v.change} />
        {v.touched && (
          <div className="sm:col-span-2">
            <TouchedLessons read={v.touched} act="saving" tz={props.tz} />
            {v.reopened > 0 && (
              <p role="status" className="mt-2 text-sm font-semibold">
                {counted(t.hr.standIn.web.touched.reopened, v.reopened)}
              </p>
            )}
          </div>
        )}
        {v.failed && <FormAlert className="sm:col-span-2">{t.common.error}</FormAlert>}
      </form>
    </Dialog>
  );
}
