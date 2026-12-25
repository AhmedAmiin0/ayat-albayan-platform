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
  /** Where a target can take several things (packages of a student): another one is no repeat. */
  item?: string | undefined;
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
    | ((last: SentSave<TInput, TAnswer> | undefined) => MoneySaveMark['standing']);
  item?: MoneySaveMark['item'];
  makeId: () => string;
  save: (input: TInput, clientRequestId: string) => Promise<TAnswer>;
  effects?: MoneySaveEffects<TInput, TAnswer, TShown>;
  /** Tells the open form the answer: to its own save, or to one it found on its way. */
  onAnswer?: (answer: TAnswer, input: TInput) => void;
}

export interface MoneySave<TInput, TAnswer> {
  /** Does nothing while a save of the target is on its way. */
  send: (input: TInput) => void;
  /** A save of the target is on its way, from this form or from an earlier one. */
  saving: boolean;
  /** The save this form follows: its last own one, or the one it found on its way. */
  last: SentSave<TInput, TAnswer> | undefined;
  /** Why that save failed. */
  error: Error | null;
  /** Clears what the last save came to off the form; its id stays known. */
  clear: () => void;
}
