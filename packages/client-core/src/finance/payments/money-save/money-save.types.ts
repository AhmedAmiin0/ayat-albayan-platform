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
  /** That sum had moved by the first press of a form that knew of no try: maybe a second one. */
  moved?: boolean | undefined;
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

/** The save that an open form follows: its last own one, or the one it found on its way. */
export interface FollowedSave<TInput, TAnswer> extends SentSave<TInput, TAnswer> {
  /** Its booking is what the form asked for, as far as can be told; settled with the answer. */
  asked: boolean;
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
  save: (input: TInput, clientRequestId: string) => Promise<TAnswer>;
  effects?: MoneySaveEffects<TInput, TAnswer, TShown>;
  /**
   * Whether what a save booked is what stands in the form when its answer comes; left out: yes.
   * `own`: this form sent it, and has not found it on its way.
   */
  fits?: (answer: TAnswer, input: TInput, own: boolean) => boolean;
  /** The server refuses a second one like it, so a sum that has moved raises no doubt. */
  noTwins?: boolean;
  /** Tells the open form the answer: to its own save, or to one it found on its way. */
  onAnswer?: (answer: TAnswer, input: TInput, sent: FollowedSave<TInput, TAnswer>) => void;
}

export interface MoneySave<TInput, TAnswer> {
  /** Does nothing while a save of the target is on its way. */
  send: (input: TInput) => void;
  /** A save of the target is on its way, from this form or from an earlier one. */
  saving: boolean;
  /** The next press repeats a save without an answer: only a new one needs the sums of now. */
  known: boolean;
  /** The save this form follows: its last own one, or the one it found on its way. */
  last: FollowedSave<TInput, TAnswer> | undefined;
  /** What was sent with the id of that save, by any form; it books only the first that arrived. */
  tries: readonly TInput[];
  /** Why that save failed. */
  error: Error | null;
  /** Clears what the last save came to off the form; its id stays known. */
  clear: () => void;
}
