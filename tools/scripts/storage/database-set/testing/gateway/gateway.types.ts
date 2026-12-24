import type { GatewayRules } from './gateway.schemas.ts';

export interface GatewayRun {
  /** The words that each helper program was started with. */
  readonly seen: string;
  readonly status: number | null;
  readonly log: string;
  /** How the program itself was called. */
  readonly called: string;
  /** The rules it got, as text and as read. */
  readonly text: string;
  readonly rules: GatewayRules;
}
