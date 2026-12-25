export interface ReportActionsProps {
  canPause: boolean;
  canResume: boolean;
  canCancel: boolean;
  busy: boolean;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
}
