export interface ContactChoiceProps {
  value: string;
  onChange: (contactId: string) => void;
  /** The field's error in words, if the last submit found one. */
  error: string | undefined;
}
