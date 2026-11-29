import { formatPhone } from '@ab/core';
import { Ltr, Button, FormAlert, ApiError, t } from '@ab/web-kit';
import type { GuardianDetail } from '@ab/shared';
import { RemovePhoneConfirm } from './RemovePhoneConfirm';
import { useGuardianPhones } from './use-guardian-phones';

const G = t.guardians;

interface GuardianPhonesProps {
  guardian: GuardianDetail;
  onDone: (notice: string) => void;
}

const failure = (e: unknown) =>
  e instanceof ApiError && e.status === 404 ? G.phoneNotFound : t.common.error;

/** Removing the second number is admin only; nothing shows without one. */
export function GuardianPhones({ guardian, onDone }: GuardianPhonesProps) {
  const { confirming, setConfirming, second, remove } = useGuardianPhones(guardian, onDone);
  if (!second) return null;
  const row = 'flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 text-sm';
  return (
    <section aria-label={G.secondPhone} className="mb-5 grid gap-2 border-b border-rule pb-4">
      <dl className="grid gap-1">
        <div className={row}>
          <dt className="text-xs text-ink-3">{G.mainPhone}</dt>
          <dd className="text-ink-2">
            <Ltr>{formatPhone(guardian.phone_e164)}</Ltr>
          </dd>
        </div>
        <div className={row}>
          <dt className="text-xs text-ink-3">{G.secondPhone}</dt>
          <dd className="flex flex-1 flex-wrap items-center gap-x-3 text-ink-2">
            <Ltr>{formatPhone(second)}</Ltr>
            {!confirming && (
              <Button
                type="button"
                size="sm"
                variant="danger-quiet"
                className="ms-auto"
                onClick={() => setConfirming(true)}
              >
                {G.removePhone}
              </Button>
            )}
          </dd>
        </div>
      </dl>
      {confirming && (
        <RemovePhoneConfirm
          phone={second}
          pending={remove.isPending}
          onCancel={() => setConfirming(false)}
          onConfirm={() => remove.mutate({ id: guardian.id, phone: second })}
        />
      )}
      {remove.isError && <FormAlert>{failure(remove.error)}</FormAlert>}
    </section>
  );
}
