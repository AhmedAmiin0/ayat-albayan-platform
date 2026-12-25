import { staffPaperKindRoutes as kinds, type PaperSeen, type StaffPaper } from '@ab/shared';
import type { Call, SignedUploadFn } from '../../../core/http';
import { staffKeys as keys } from '../staff.keys';
import { STAFF_EVENT_KEYS } from '../staff-live';
import type {
  PaperCalls,
  PaperMutations,
  StaffPaperCalls,
  StaffPaperKindMutations,
  StaffPaperMutations,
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

const seenAs = (state: StaffPaper['state']): PaperSeen =>
  state === 'waiting' ? 'waiting' : 'accepted';

/** The office's own two: taking over what the person sent, and removing a paper. */
export const staffPaperMutations = (calls: StaffPaperCalls): StaffPaperMutations => ({
  accept: { mutationFn: ({ paperId, body }) => calls.accept(paperId, body), staleKeys: paper },
  remove: { mutationFn: ({ id, state }) => calls.remove(id, seenAs(state)), staleKeys: paper },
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
