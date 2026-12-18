export interface ScreenShareSheetProps {
  open: boolean;
  /** The family app: its own pages show black in the share. */
  family: boolean;
  onStart: () => void;
  onClose: () => void;
}
