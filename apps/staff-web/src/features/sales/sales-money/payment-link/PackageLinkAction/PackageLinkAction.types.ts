export interface PackageLinkChat {
  /** The chat whose box gets the message. */
  phone: string;
  /** A text may go in this chat now (useMaySend). */
  canSend: boolean;
}

export interface PackageLinkActionProps {
  /** The existing unpaid package the link pays; no new package is made. */
  subscriptionId: string;
  /** The package's currency: a link in another one was converted to SAR by the server. */
  currency?: string | undefined;
  /** Where the link can be sent from; absent outside a chat (copy only). */
  chat?: PackageLinkChat | undefined;
}
