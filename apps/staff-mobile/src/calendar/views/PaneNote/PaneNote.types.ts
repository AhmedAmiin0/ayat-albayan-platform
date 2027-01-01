export interface PaneRead {
  data: unknown;
  isPlaceholderData: boolean;
  fetchStatus: 'fetching' | 'paused' | 'idle';
}

export interface PaneNoteProps {
  read: PaneRead;
}
