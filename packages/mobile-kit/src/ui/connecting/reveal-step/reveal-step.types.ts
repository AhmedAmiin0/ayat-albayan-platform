export type RevealStep = 'skip' | 'wait' | 'jump' | 'run';

export interface RevealState {
  open: boolean;
  content: number;
  revealed: boolean;
  mountedOpen: boolean;
}
