import { useState } from 'react';
import { problemAfter } from '../../model/mic';
import type { MicProblem, MicTurn } from '../../model/mic';
import type { RoomClient, RoomStatus } from '../../model/room-types';
import type { useVisit } from './use-visit';

interface CamReopenInput {
  client: RoomClient;
  visit: ReturnType<typeof useVisit>;
  /** The camera is on but shows nothing any more. */
  lost: (problem: MicProblem) => void;
}

const INSIDE: readonly RoomStatus[] = ['connected', 'reconnecting'];

/** The other side, and the same one again after an absence: one at a time, and under no press. */
export function useCamReopen({ client, visit, lost }: CamReopenInput) {
  const [switching, setSwitching] = useState(false);
  const reopen = async (open: () => Promise<MicTurn>) => {
    if (visit.busy()) return;
    setSwitching(true);
    const [turn] = await visit.during(open);
    if (!turn) return;
    setSwitching(false);
    const problem = problemAfter(turn);
    // Turned off meanwhile, it is not missed.
    if (problem && client.snapshot().camOn) lost(problem);
  };
  return {
    switching,
    switchCamera: () => void reopen(client.switchCamera),
    /** Back in the app, where the phone or another app may have taken the camera meanwhile. */
    revive: () => {
      const { camOn, status } = client.snapshot();
      if (camOn && INSIDE.includes(status)) void reopen(client.reviveCamera);
    },
    clear: () => setSwitching(false),
  };
}
