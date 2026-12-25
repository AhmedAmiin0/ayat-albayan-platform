export interface ReviewBarProps {
  canStart: boolean;
  testing: boolean;
  onBack: () => void;
  onTest: () => void;
  onStart: () => void;
}
