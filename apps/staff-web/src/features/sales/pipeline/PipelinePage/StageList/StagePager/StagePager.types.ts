export interface StagePagerProps {
  hasPrev: boolean;
  next: string | null;
  onPrev: () => void;
  onNext: (cursor: string) => void;
}
