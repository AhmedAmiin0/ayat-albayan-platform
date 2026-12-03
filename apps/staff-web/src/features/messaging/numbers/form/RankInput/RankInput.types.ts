export interface RankInputProps {
  text: string;
  /** Shown once the field was left or a save was tried with a value out of range. */
  invalid: boolean;
  onText: (text: string) => void;
  onTouch: () => void;
}
