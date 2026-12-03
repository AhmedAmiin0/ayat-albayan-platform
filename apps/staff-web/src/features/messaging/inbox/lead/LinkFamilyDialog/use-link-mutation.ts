import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  linkedText,
  linkFamily,
  refreshAfterLink,
} from '@/features/messaging/inbox/lead/link-family';

export function useLinkMutation(onDone: (text: string) => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: linkFamily,
    // Toast first: in the admin inbox the lead panel and this dialog go once the thread refetches.
    onSuccess: async (r) => {
      onDone(linkedText(r));
      await refreshAfterLink(queryClient);
    },
  });
}
