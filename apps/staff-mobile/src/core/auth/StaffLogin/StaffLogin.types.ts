/**
 * password: identifier + password; code: a teacher's WhatsApp code (docs/46 A8); forgot: the reset.
 */
export type LoginMode = 'password' | 'code' | 'forgot';

export interface StaffLoginProps {
  /** The web page of the link this sign-in stands in for, offered beside it. */
  linkPage?: string;
}

export interface StaffLoginView {
  mode: LoginMode;
  /** The academy lets teachers sign in with a WhatsApp code. */
  codes: boolean;
  toPassword: () => void;
  toCode: () => void;
  toForgot: () => void;
}
