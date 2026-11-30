import { channelTimeText } from '@ab/client-core';
import { useMessageReads } from '@ab/web-kit/components/channel/reads/use-message-reads';
import { useClock } from '@ab/web-kit/lib/clock';
import type { Props } from './ReadsDialog.types';

export function useReadsDialog({ refs, message, tz, now }: Omit<Props, 'onClose'>) {
  const reads = useMessageReads(refs, message.id);
  const clock = useClock();
  const lists = reads.data && {
    read: reads.data.read.map((p) => ({
      ...p,
      when: channelTimeText({ iso: p.at, tz, now, ...clock }),
    })),
    unread: reads.data.unread.map((p) => ({ ...p, when: '' })),
  };
  return { pending: reads.isPending, failed: reads.isError, lists };
}
