import type { MutationStatus, UseMutationOptions } from '@tanstack/react-query';

/** What goes with every save of money. */
export interface MoneySaveMark {
  /** What is paid or bought: saves of two targets share neither an id nor an answer. */
  target: string;
  /** The server books one id once and answers a repeated one with that booking. */
  clientRequestId: string;
  /** The open form that sent it. */
  form: symbol;
  /** What the server said of the target before the first try with this id: its paid sum. */
  standing: string | number;
  /** A form that knew of no try with this id has pressed: it may have meant a second one. */
  inDoubt?: boolean | undefined;
}

/** A press: what was filled in, with its mark. */
export interface MoneySend<TInput> {
  input: TInput;
  mark: MoneySaveMark;
}

/** A sent save as the app remembers it, whether or not its form is still open. */
export interface SentSave<TInput, TAnswer> extends MoneySend<TInput> {
  id: number;
  status: MutationStatus;
  answer: TAnswer | undefined;
  error: Error | null;
}

/** A send whose answer is here, as the open form is asked about it. */
export interface AnsweredSend<TInput> {
  input: TInput;
  /** This form sent it, and has not found it on its way. */
  own: boolean;
  /** What may have booked it: this send or earlier ones with its id, as the server says. */
  bookedBy: readonly TInput[];
}

/** The save that an open form follows: its last own one, or the one it found on its way. */
export interface FollowedSave<TInput, TAnswer>
  extends SentSave<TInput, TAnswer>, Pick<AnsweredSend<TInput>, 'bookedBy'> {
  /** Its booking is what the form asked for; settled with the answer. */
  asked: boolean;
  /** It may be the very payment that stood in the form; settled with the answer. */
  mayBeThis: boolean;
}

/** Runs for every save, also when its form is closed by then: caches, never the form itself. */
export type MoneySaveEffects<TInput, TAnswer, TShown> = Pick<
  UseMutationOptions<TAnswer, Error, MoneySend<TInput>, TShown>,
  'onMutate' | 'onSuccess' | 'onError' | 'onSettled'
>;

export interface MoneySaveOptions<TInput, TAnswer, TShown = unknown> {
  target: MoneySaveMark['target'];
  /** Or how to tell it from the form's last save, whose booking the lists may not count yet. */
  standing:
    | MoneySaveMark['standing']
    | ((last: FollowedSave<TInput, TAnswer> | undefined) => MoneySaveMark['standing']);
  makeId: () => string;
  /** `inDoubt`: the form knew of no try with this id, and may mean a payment of its own. */
  save: (input: TInput, clientRequestId: string, inDoubt: boolean) => Promise<TAnswer>;
  effects?: MoneySaveEffects<TInput, TAnswer, TShown>;
  /** Whether what a save booked is what stands in the form when its answer comes; left out: yes. */
  fits?: (answer: TAnswer, sent: AnsweredSend<TInput>) => boolean;
  /**
   * Whether what an earlier try booked may be the very payment in the form, as far as the app can
   * tell: an equal amount. It chooses the words and lifts no doubt. Left out: no.
   */
  mayBeThis?: (answer: TAnswer, sent: AnsweredSend<TInput>) => boolean;
  /** What was booked is taken back since: an entry that asked for it is sent anew, as its own. */
  takenBack?: (answer: TAnswer) => boolean;
  /** The server's word: an earlier send of the id booked it. Left out by an older server. */
  replayed?: (answer: TAnswer) => boolean | undefined;
  /**
   * The server refuses a second one like it. A lost one is then repeated only while `standing` is
   * what it was; anything else is repeated whatever has moved, since only the server can tell.
   */
  noTwins?: boolean;
  /** Tells the open form the answer: to its own save, or to one it found on its way. */
  onAnswer?: (answer: TAnswer, input: TInput, sent: FollowedSave<TInput, TAnswer>) => void;
}

export interface MoneySave<TInput, TAnswer> {
  /** Does nothing while the form is `blocked`. */
  send: (input: TInput) => void;
  /** A save of the target is on its way, from any form, or its answer is not told here yet. */
  saving: boolean;
  /** The form's own save is on its way: what is entered now would not be part of it. */
  sending: boolean;
  /** The form's save was answered as asked: it sends nothing more until it is opened anew. */
  finished: boolean;
  /** `saving` or `finished`: the button is off. */
  blocked: boolean;
  /** What an earlier try booked in place of what the form asked for. */
  earlier: TAnswer | undefined;
  /** That may be the very payment in the form, which the option of this name tells. */
  mayBeThis: boolean;
  /**
   * The next press repeats a save that the form knows of, or one made on the sum that it shows:
   * it needs no sums of now. Another lost one is repeated too, but what is entered may be a
   * payment after it.
   */
  known: boolean;
  /** The save this form follows: its last own one, or the one it found on its way. */
  last: FollowedSave<TInput, TAnswer> | undefined;
  /** Why that save failed. */
  error: Error | null;
  /** Clears what the last save came to off the form; its id stays known. */
  clear: () => void;
}
