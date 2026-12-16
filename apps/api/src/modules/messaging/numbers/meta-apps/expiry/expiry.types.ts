import type { TokenKind } from './expiry.schemas';

/** The warning steps before a token's expiry, in days (docs/71 part 1). */
export type ExpiryDays = 1 | 3 | 14;

/** One token the platform stores, as the expiry job checks it. Holds a secret: never log it. */
export interface TokenTarget {
  /** `app:<id>` | `number:<id>` | `integration:WA_ACCESS_TOKEN`: the alert's dedup subject. */
  target: string;
  kind: TokenKind;
  /** What the admin reads in the alert: the app's or number's label. */
  name: string;
  version: string;
  token: string;
}
