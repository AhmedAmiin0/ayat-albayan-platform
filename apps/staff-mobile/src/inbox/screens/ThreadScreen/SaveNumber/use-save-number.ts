import { crmInboxKeys, knownApiCode, saveNumberCalls, type SaveNumberView } from '@ab/client-core';
import { canSaveNumber } from '@ab/shared';
import {
  type QueryClient,
  useMutation,
  useMutationState,
  useQueryClient,
} from '@tanstack/react-query';
import { call, t } from '@ab/mobile-kit';
import { leadKeys } from '@/core/lib/keys';
import { useChatActions } from '@/inbox/thread/hooks/chat-actions';
import { refreshInbox } from '@/inbox/thread/hooks/inbox-sync';
import type { ThreadCache } from '@/inbox/thread/hooks/thread-cache';
import { useThreadMode } from '@/inbox/thread/hooks/thread-mode';
import type { SaveNumberProps } from './SaveNumber.types';

const numbers = saveNumberCalls(call);
const WORDS = t.inbox.saveNumber;
const REFUSALS: Readonly<Record<string, string | undefined>> = WORDS.errors;

const refusalText = (error: unknown): string =>
  REFUSALS[knownApiCode(error, REFUSALS) ?? ''] ?? t.common.error;

/** A chat nobody is behind yet; no chat at all has nothing to save. */
function hasNobody(data: ThreadCache | undefined): boolean {
  const thread = data?.pages[0]?.thread;
  return thread ? canSaveNumber(thread) : false;
}

/** The gated inbox names the lead's owner; refreshInbox marks the hidden chat lists itself. */
function readAgain(client: QueryClient, phone: string): void {
  void client.invalidateQueries({ queryKey: crmInboxKeys.all() });
  void client.invalidateQueries({ queryKey: leadKeys.all });
  void refreshInbox(client, phone);
}

/**
 * Makes the chat's number a lead (R-LEAD-01). A refusal and no answer re-read the chat too: a
 * colleague may have saved it, or the answer alone was lost.
 */
export function useSaveNumber({ phone, data }: SaveNumberProps): SaveNumberView {
  const client = useQueryClient();
  const mode = useThreadMode();
  const { say } = useChatActions();
  const mutationKey = ['save-number', phone];
  const save = useMutation({
    mutationKey,
    mutationFn: () => numbers.save(phone),
    onMutate: () => say(null),
    onSuccess: ({ created }) => say({ text: created ? WORDS.done : WORDS.already }),
    onError: (error) => say({ text: refusalText(error) }),
    onSettled: () => readAgain(client, phone),
  });
  // By key, not by this mount: the chat may be left and opened again while it saves.
  const status = useMutationState({
    filters: { mutationKey },
    select: (m) => m.state.status,
  }).at(-1);
  const saving = status === 'pending';
  return {
    // Once saved it stays away, also while the chat still reads as nobody's.
    shown: mode.kind === 'admin' && hasNobody(data) && status !== 'success',
    saving,
    label: saving ? t.common.saving : WORDS.action,
    save: () => {
      // The button goes off with the next render, so a second press in this one is dropped here.
      if (client.isMutating({ mutationKey }) === 0) save.mutate();
    },
  };
}
