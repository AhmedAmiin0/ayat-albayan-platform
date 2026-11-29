export interface ChannelDeleteStepProps {
  /** The admin deletes any message: the question says it is moderation. */
  admin: boolean;
  busy: boolean;
  /** The API's refusal in words (a window that just passed), or null. */
  problem: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}
