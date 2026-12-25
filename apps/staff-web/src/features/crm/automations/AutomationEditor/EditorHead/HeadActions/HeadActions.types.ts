export interface HeadActionsProps {
  on: boolean;
  switchLabel: string;
  switchOff: boolean;
  testOff: boolean;
  saveOff: boolean;
  publishOff: boolean;
  onSwitch: (on: boolean) => void;
  onTest: () => void;
  onSave: () => void;
  onPublish: () => void;
}
