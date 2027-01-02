export interface GuestNameProps {
  value: string;
  onChange: (name: string) => void;
  /** «Join» was pressed without a name. */
  missing: boolean;
}
