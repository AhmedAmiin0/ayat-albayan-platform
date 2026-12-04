export interface AyahInputProps {
  label: string;
  text: string;
  disabled?: boolean;
  onChangeText: (text: string) => void;
  onEndEditing: () => void;
}
