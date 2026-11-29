import type { ExistingLinkPackage } from '@ab/client-core';

export interface PackageLinkChat {
  /** The chat whose box gets the message. */
  phone: string;
  /** A text may go in this chat now (useMaySend). */
  canSend: boolean;
}

export interface PackageLinkActionProps {
  /** The existing unpaid package the link pays; no new package is made. */
  pkg: ExistingLinkPackage;
  /** Where the link can be sent from; absent outside a chat (copy only). */
  chat?: PackageLinkChat | undefined;
  /** The link sheet was closed after a link was made: the package may have been converted. */
  onLinked?: (() => void) | undefined;
}
