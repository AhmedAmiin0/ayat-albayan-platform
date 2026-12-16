import { Button, t } from '@ab/web-kit';
import { ParityList } from '@/features/messaging/numbers/card/ParityList';
import { NumberFormDialog } from '@/features/messaging/numbers/form/NumberFormDialog';
import { ImportButton } from '@/features/messaging/numbers/import/ImportButton';
import { SourceSwitch } from '@/features/messaging/numbers/import/SourceSwitch';
import { NumbersList } from '@/features/messaging/numbers/NumbersList';
import type { NumbersBodyProps } from './NumbersBody.types';
import { useNumbersBody } from './use-numbers-body';

/** docs/23 §3 phase 3: sends stay on integrations until the source switch flips. */
export function NumbersBody({ manage }: NumbersBodyProps) {
  const { list, parity, adding, startAdding, stopAdding } = useNumbersBody();
  return (
    <div className="grid gap-4">
      <p className="max-w-prose text-xs text-ink-3">{t.numbers.intro}</p>
      {!manage && (
        <p role="note" className="text-xs font-semibold text-ink-2">
          {t.numbers.readOnly}
        </p>
      )}
      {manage && <ImportButton />}
      <NumbersList numbers={list.data} failed={list.isError} manage={manage} />
      {manage && (
        <Button size="sm" variant="secondary" className="justify-self-start" onClick={startAdding}>
          {t.numbers.actions.add}
        </Button>
      )}
      {adding && <NumberFormDialog onClose={stopAdding} />}
      {parity.isError && <p className="text-sm text-ink-2">{t.numbers.parity.loadError}</p>}
      {parity.data && <ParityList parity={parity.data} />}
      {parity.data && <SourceSwitch parity={parity.data} manage={manage} />}
    </div>
  );
}
