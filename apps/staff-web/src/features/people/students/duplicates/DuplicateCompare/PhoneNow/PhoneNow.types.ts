export interface PhoneNowProps {
  typed: string;
  e164: string;
  /** The typed number differs from its E.164 form: show what it was read as. */
  normalized: boolean;
}
