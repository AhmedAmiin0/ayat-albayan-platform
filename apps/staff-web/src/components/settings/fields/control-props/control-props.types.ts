/** What a setting's control receives: its id and the hint/error wiring. */
export interface SettingControl {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
}
