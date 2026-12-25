import { useState } from 'react';
import { useCrmWrite } from '@/features/messaging/contacts';
import { useOpening } from '@/features/sales/pipeline/api';
import type { OrderTarget } from './StagesPage.types';
import { orderErrorText, orderWrite } from './stages-page.helpers';

/**
 * The archive confirm. An archive answered after its confirm closed (and another opened) closes
 * only its own, and a refusal whose confirm is gone is said on the page (`sayLate`).
 */
export function useArchiveFlow(sayLate: (text: string) => void) {
  const archive = useCrmWrite(orderWrite);
  const open = useOpening<OrderTarget>();
  const [failed, setFailed] = useState<{ n: number; text: string } | null>(null);
  const done = (n: number) => () => {
    if (open.isOpen(n)) open.show(null);
  };
  const refused = (n: number) => (e: unknown) => {
    const text = orderErrorText(e) ?? '';
    if (open.isOpen(n)) setFailed({ n, text });
    else sayLate(text);
  };
  return {
    archiving: open.value,
    archiveError: failed?.n === open.n ? failed.text : null,
    archiveBusy: archive.isPending && archive.variables.target.id === open.value?.id,
    onArchive: (target: OrderTarget) => {
      setFailed(null);
      open.show(target);
    },
    closeArchiving: () => open.show(null),
    confirmArchive: (target: OrderTarget) => {
      setFailed(null);
      const n = open.n;
      void archive.mutateAsync({ target, body: { archived: true } }).then(done(n), refused(n));
    },
  };
}
