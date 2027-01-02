import type { PreviewState } from './preview.schemas';

export interface PreviewView {
  state: PreviewState;
  streamUrl: string | null;
}
