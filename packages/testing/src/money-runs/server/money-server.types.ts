import type { Answer, FormLine, Sent } from '../money-runs.types';

/** Who presses now: what they want, and the open form. */
export type Presser = Pick<Sent, 'wish' | 'form'>;

/** What is paid, as the server has it and as the app read it last. */
export interface Sums {
  paid: () => number;
  isFresh: () => boolean;
  read: () => Promise<number>;
  readAgain: () => void;
  readable: (now: boolean) => void;
  colleaguePays: (amount: number) => void;
}

/** How the next request on its way ends: with the send, or undefined when there is none. */
type Ends = () => Sent | undefined;

export interface Wires {
  send: FormLine['send'];
  waiting: () => number;
  answer: Ends;
  loseAnswer: Ends;
  dropRequest: Ends;
  delayRequest: Ends;
  lateOnesArrive: () => void;
  /** No request is on its way for an hour. */
  dropAll: () => void;
}

export interface MoneyServer extends Wires {
  line: FormLine;
  sums: Sums;
  now: Presser;
  bookings: () => ReadonlyMap<string, Sent>;
  /** What was answered last, and to which send. */
  lastAnswer: () => { sent: Sent; answer: Answer } | undefined;
}
