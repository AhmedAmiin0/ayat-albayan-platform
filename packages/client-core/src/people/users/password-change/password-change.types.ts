/** The three values of the password change form (R-ACC-04). */
export interface PasswordDraft {
  current_password: string;
  new_password: string;
  confirm: string;
}
