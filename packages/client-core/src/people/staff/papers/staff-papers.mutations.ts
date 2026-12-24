import { staffPaperKindRoutes as kinds } from '@ab/shared';
import type { Call, SignedUploadFn } from '../../../core/http';
import type { StaleWrite } from '../../../core/query';
import { staffKeys as keys } from '../staff.keys';
import { STAFF_EVENT_KEYS } from '../staff-live';
import type {
  PaperCalls,
  PaperMutations,
  StaffPaperCalls,
  StaffPaperKindMutations,
} from './staff-papers.types';

const paper = STAFF_EVENT_KEYS['staff_paper.changed'];

/** The same for somebody's papers and the own ones; `upload` = the app's signedUploader. */
export const paperMutations = (calls: PaperCalls, upload: SignedUploadFn): PaperMutations => ({
  add: {
    mutationFn: async ({ file, mime, size, ...draft }) => {
      const path = await upload({ sign: () => calls.uploadUrl({ mime, size }), file });
      return calls.add({ ...draft, path });
    },
    staleKeys: paper,
  },
  open: { mutationFn: calls.open, staleKeys: () => [] },
});

export const removePaperMutation = ({ remove }: StaffPaperCalls): StaleWrite<string, void> => ({
  mutationFn: remove,
  staleKeys: paper,
});

/** A kind's name, audience or reminders change every person's chip. */
export function staffPaperKindMutations(call: Call): StaffPaperKindMutations {
  const staleKeys = () => [keys.paperKinds(), ...paper()];
  return {
    add: { mutationFn: (body) => call({ route: kinds.create, body }), staleKeys },
    edit: {
      mutationFn: ({ id, patch }) => call({ route: kinds.patch, params: { id }, body: patch }),
      staleKeys,
    },
  };
}
