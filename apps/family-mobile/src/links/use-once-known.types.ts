export interface Known {
  signedIn: boolean;
  /** False once the reader left the link's screen. */
  here: () => boolean;
}
