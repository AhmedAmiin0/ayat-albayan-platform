export interface Props {
  initial: string;
  pending: boolean;
  onSave: (body: string) => void;
  onCancel: () => void;
}
