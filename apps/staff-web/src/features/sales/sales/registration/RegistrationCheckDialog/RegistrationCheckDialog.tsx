import { Button, Dialog, Field, Input, SegmentedControl } from '@ab/web-kit';
import { CheckResult } from './CheckResult';
import type { RegistrationCheckDialogProps } from './RegistrationCheckDialog.types';
import { useRegistrationCheckDialog } from './use-registration-check-dialog';

/** Only name, code, status and teacher come back, never a phone or money (docs/16 row 23). */
export function RegistrationCheckDialog({ phone, onClose }: RegistrationCheckDialogProps) {
  const v = useRegistrationCheckDialog(phone);
  return (
    <Dialog
      title={v.text.title}
      onClose={onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            {v.text.close}
          </Button>
          <Button type="submit" form={v.formId} disabled={v.answer.isFetching}>
            {v.answer.isFetching ? v.text.checking : v.text.submit}
          </Button>
        </>
      }
    >
      <form id={v.formId} className="grid gap-4" onSubmit={v.submit} noValidate>
        <SegmentedControl
          label={v.text.title}
          value={v.by}
          onChange={v.pick}
          options={v.byOptions}
        />
        {v.by === 'phone' ? (
          <Field label={v.text.phone} error={v.error}>
            {(p) => (
              <Input
                {...p}
                dir="ltr"
                type="tel"
                inputMode="tel"
                value={v.value.phone}
                onChange={(e) => v.onPhone(e.target.value)}
              />
            )}
          </Field>
        ) : (
          <Field label={v.text.query} hint={v.text.queryHint} error={v.error}>
            {(p) => (
              <Input {...p} value={v.value.name} onChange={(e) => v.onName(e.target.value)} />
            )}
          </Field>
        )}
      </form>
      <CheckResult asked={v.asked} failure={v.failure} data={v.answer.data} />
    </Dialog>
  );
}
