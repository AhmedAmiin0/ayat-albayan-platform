import { channelKeys, type ChannelRef } from '@ab/client-core';
import { useQuery } from '@tanstack/react-query';
import { channelCalls } from '@ab/web-kit/components/channel/api';

/** Read while its dialog is open. */
export function useMessageReads(ref: ChannelRef, messageId: string) {
  return useQuery({
    queryKey: channelKeys.reads(ref, messageId),
    queryFn: () => channelCalls[ref.audience].reads({ studentId: ref.studentId, messageId }),
  });
}
