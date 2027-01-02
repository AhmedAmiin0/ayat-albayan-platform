import { useStudentForm } from '@ab/client-core';
import { Button, t } from '@ab/web-kit';

export interface SendButtonProps {
  label: string;
  /** The report was sent before: the button saves a correction of it. */
  again: boolean;
  pending: boolean;
  disabled: boolean;
  onClick: () => void;
}

export function SendButton({ label, again, pending, disabled, onClick }: SendButtonProps) {
  const { name } = useStudentForm();
  const named = again ? t.reports.group.resend : t.reports.group.send;
  const words = name === null ? label : named.replace('{name}', name);
  return (
    <Button type="button" size="lg" disabled={disabled || pending} aria-busy={pending}
      onClick={onClick} className="max-w-full">
      {pending && (
        <span aria-hidden="true" data-testid="send-spinner"
          className="me-2 inline-block size-4 animate-spin rounded-full border-2 border-current border-e-transparent" />
      )}
      <span className="min-w-0 truncate">{pending ? t.reports.submitting : words}</span>
    </Button>
  );
}
