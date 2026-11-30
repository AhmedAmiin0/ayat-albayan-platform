import { formatPhone } from '@ab/core';
import { Button, Ltr, t } from '@ab/web-kit';
import type { RemovePhoneConfirmProps } from './RemovePhoneConfirm.types';

/** Asks before the second number is removed. */
export function RemovePhoneConfirm({
  phone,
  pending,
  onCancel,
  onConfirm,
}: RemovePhoneConfirmProps) {
  const G = t.guardians;
  // The number is an LTR island inside the Arabic sentence.
  const [confirmBefore, confirmAfter] = G.removePhoneConfirm.split('{phone}');
  return (
    <div
      role="group"
      aria-label={G.removePhone}
      className="grid gap-2 rounded-md border border-gold-soft bg-page px-3 py-2.5 text-sm"
    >
      <p className="text-ink">
        {confirmBefore}
        <Ltr>{formatPhone(phone)}</Ltr>
        {confirmAfter}
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          {t.common.cancel}
        </Button>
        <Button type="button" size="sm" variant="danger" disabled={pending} onClick={onConfirm}>
          {pending ? t.common.saving : G.removePhone}
        </Button>
      </div>
    </div>
  );
}
