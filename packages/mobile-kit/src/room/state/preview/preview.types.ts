/** One's own camera before joining; `refused` comes from an iPhone, which tells it only here. */
export type PreviewState = 'off' | 'opening' | 'on' | 'failed' | 'refused';

export interface PreviewView {
  state: PreviewState;
  streamUrl: string | null;
}
