import {
  crmInboxKeys,
  invalidateKeys,
  saveNumberCalls,
  type SaveNumberView,
} from '@ab/client-core';
import { canSaveNumber, type SaveNumberAnswer } from '@ab/shared';
import { useMutation, useMutationState, useQueryClient } from '@tanstack/react-query';
import { call, t } from '@ab/web-kit';
import { apiErrorText } from '@/features/finance/subscriptions';
import { threadKeys } from '@/features/messaging/inbox/api/keys';
import { useInboxMode } from '@/features/messaging/inbox/shared/mode';
import { leadKeys } from '@/features/sales/keys';
import type { SaveNumberProps } from './SaveNumber.types';

const W = t.inbox.saveNumber;
const numbers = saveNumberCalls(call);
/** The chat, the lists and the leads; the gated inbox names the lead's owner. */
const CHANGED = [threadKeys.all, leadKeys.all, crmInboxKeys.all()];

const doneWords = ({ created }: SaveNumberAnswer): string => (created ? W.done : W.already);

export function useSaveNumber({ thread, onNotice }: SaveNumberProps): SaveNumberView {
  const client = useQueryClient();
  const mode = useInboxMode();
  const phone = thread.phone_e164;
  const mutationKey = ['save-number', phone];
  const { mutate } = useMutation({
    mutationKey,
    mutationFn: numbers.save,
    // Offline it is refused at once: a parked save says nothing and is lost with the tab.
    networkMode: 'always',
    onMutate: () => onNotice(null),
    onSuccess: (answer) => onNotice({ message: doneWords(answer) }),
    onError: (e) => onNotice({ tone: 'error', message: apiErrorText(e, W.errors) }),
    // A refusal and no answer too: the chat may have got its owner meanwhile, or the save arrived.
    onSettled: () => void invalidateKeys(client, CHANGED),
  });
  // By key, not by this mount: crossing 900px mounts the button again while the save still runs.
  const status = useMutationState({
    filters: { mutationKey },
    select: (m) => m.state.status,
  }).at(-1);
  const saving = status === 'pending';
  return {
    // Once saved it stays away, also while the chat still reads as nobody's.
    shown: mode !== 'teacher' && canSaveNumber(thread) && status !== 'success',
    saving,
    label: saving ? t.common.saving : W.action,
    save: () => {
      // Asked now: `saving` is one draw late for the second click of a double click.
      if (client.isMutating({ mutationKey }) === 0) mutate(phone);
    },
  };
}
