import { Button, Dialog, Field, FormAlert, Input, SegmentedControl, t } from '@ab/web-kit';
import { RegistrationMatches } from '@/features/sales/sales/registration/RegistrationMatches';
import type { RegistrationCheckDialogProps } from './RegistrationCheckDialog.types';
import { useRegistrationCheckDialog } from './use-registration-check-dialog';

const R = t.registrationCheck;

const BY_OPTIONS = [
  { value: 'phone' as const, label: R.byPhone },
  { value: 'name' as const, label: R.byName },
];

/** Only name, code, status and teacher come back, never a phone or money (docs/16 row 23). */
export function RegistrationCheckDialog({ phone, onClose }: RegistrationCheckDialogProps) {
  const { formId, by, value, asked, answer, submit, pick, error, failure, onPhone, onName } =
    useRegistrationCheckDialog(phone);
  return (
    <Dialog
      title={R.title}
      onClose={onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            {R.close}
          </Button>
          <Button type="submit" form={formId} disabled={answer.isFetching}>
            {answer.isFetching ? R.checking : R.submit}
          </Button>
        </>
      }
    >
      <form id={formId} className="grid gap-4" onSubmit={submit} noValidate>
        <SegmentedControl label={R.title} value={by} onChange={pick} options={BY_OPTIONS} />
        {by === 'phone' ? (
          <Field label={R.phone} error={error}>
            {(p) => (
              <Input
                {...p}
                dir="ltr"
                type="tel"
                inputMode="tel"
                value={value.phone}
                onChange={(e) => onPhone(e.target.value)}
              />
            )}
          </Field>
        ) : (
          <Field label={R.query} hint={R.queryHint} error={error}>
            {(p) => <Input {...p} value={value.name} onChange={(e) => onName(e.target.value)} />}
          </Field>
        )}
      </form>
      <div className="mt-4" aria-live="polite">
        {asked && failure && <FormAlert>{failure}</FormAlert>}
        {asked && answer.data && <RegistrationMatches view={answer.data} by={asked.by} />}
      </div>
    </Dialog>
  );
}
