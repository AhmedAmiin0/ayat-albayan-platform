export interface ChannelEditFormProps {
  initial: string;
  busy: boolean;
  /** The API's refusal in words, or null. */
  problem: string | null;
  onSave: (body: string) => void;
  onCancel: () => void;
}
