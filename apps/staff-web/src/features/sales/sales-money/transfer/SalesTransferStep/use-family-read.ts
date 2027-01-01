import { t } from '@ab/web-kit';
import { useQuery } from '@tanstack/react-query';
import { isCurrent, whyOld } from '@/features/finance/subscriptions';
import { salesFamilyQuery } from '@/features/sales/sales-money/api';
import type { SalesTransferStepProps } from './SalesTransferStep.types';

export function useFamilyList(chat: SalesTransferStepProps['chat']) {
  const phone = chat?.phone ?? '';
  const list = useQuery({ ...salesFamilyQuery(phone), enabled: phone !== '' });
  return { list, asked: phone !== '', current: isCurrent(list) };
}

/**
 * The last read of the chat's family. A new transfer waits for a current one: on an old list the
 * last booking is not counted yet, and the next one could not be told from it. `known`: it was
 * sent before, and the server books its id once whatever the list says.
 */
export function familyRead(
  { list, asked, current }: ReturnType<typeof useFamilyList>,
  known: boolean,
) {
  const waits = asked && !known && !current;
  return {
    /** The sums are those of now. */
    current,
    waits,
    problem: waits ? whyOld(list, t.common.loadFailed) : null,
    readAgain: () => void list.refetch(),
  };
}
