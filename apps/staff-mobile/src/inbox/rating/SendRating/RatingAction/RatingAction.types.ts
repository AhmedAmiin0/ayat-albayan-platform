export interface RatingActionProps {
  asking: boolean;
  name: string;
  pending: boolean;
  canAsk: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  onAsk: () => void;
}
