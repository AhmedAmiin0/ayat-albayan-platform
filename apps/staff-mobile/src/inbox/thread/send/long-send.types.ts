import type { SendInput } from './outgoing';

export interface RestSend {
  phone: string;
  /** What is still to go once the part before it went. */
  rest: string;
  send: (input: SendInput) => Promise<unknown>;
  /** Runs once the last part went (a staged saved-reply file waits for it). */
  done: () => void;
}
