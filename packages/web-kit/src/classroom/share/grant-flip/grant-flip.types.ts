import type {
  RequestKind,
  ShareInput,
  ShareState,
} from '@ab/web-kit/classroom/share/share-messages';

/** One permission kind between two renders. */
export interface Flip {
  what: RequestKind;
  now: boolean;
  was: boolean;
}

/** What a flip may do: the guest's own requests, the share reducer and the notice line. */
export interface FlipEffects {
  asked: ShareState['mine'];
  dispatch: (input: ShareInput) => void;
  setNotice: (notice: string | null) => void;
}
