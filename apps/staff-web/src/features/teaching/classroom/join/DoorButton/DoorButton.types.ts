export interface DoorButtonProps {
  label: string;
  /** The join is on its way. */
  pending: boolean;
  /** Off until the room opens. */
  waits: boolean;
  /** The line under the button, said again when it changes. */
  hint: string | null;
  /** Without it the button submits its form. */
  onPress?: () => void;
}
