export interface CampaignMenuProps {
  view: { canPause: boolean; canResume: boolean; canCancel: boolean };
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
}
