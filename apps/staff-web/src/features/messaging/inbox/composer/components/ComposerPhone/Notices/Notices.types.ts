export interface NoticesProps {
  notes: string[];
}

export interface NoticesState {
  open: boolean;
  toggle: () => void;
}
