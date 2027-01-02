import type { PipelineFamily, PipelineTrialState } from '@ab/shared';
import type { MoveFacts } from './board-move.types';

const BASE: MoveFacts = {
  family: 'none',
  subscribed: false,
  trial: 'none',
  trialAt: null,
  followUpAt: { interested_no_slot: null, no_reply: null },
};

interface MoveFactsBuilder {
  ofFamily: (family: PipelineFamily) => MoveFactsBuilder;
  subscribed: () => MoveFactsBuilder;
  withTrial: (trial: PipelineTrialState, at?: string) => MoveFactsBuilder;
  followUpAt: (at: string) => MoveFactsBuilder;
  build: () => MoveFacts;
}

/** The facts a move is judged on: `aMoveFacts().ofFamily('family').subscribed().build()`. */
export function aMoveFacts(facts: MoveFacts = BASE): MoveFactsBuilder {
  const next = (patch: Partial<MoveFacts>) => aMoveFacts({ ...facts, ...patch });
  return {
    ofFamily: (family) => next({ family }),
    subscribed: () => next({ family: 'family', subscribed: true }),
    withTrial: (trial, at) => next({ trial, trialAt: at ?? null }),
    followUpAt: (at) => next({ followUpAt: { interested_no_slot: at, no_reply: at } }),
    build: () => facts,
  };
}
