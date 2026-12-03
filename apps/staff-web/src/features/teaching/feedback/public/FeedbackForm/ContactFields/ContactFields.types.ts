export interface ContactFieldsProps {
  note: string;
  onNote: (note: string) => void;
  phone: string;
  onPhone: (phone: string) => void;
  badPhone: boolean;
}
