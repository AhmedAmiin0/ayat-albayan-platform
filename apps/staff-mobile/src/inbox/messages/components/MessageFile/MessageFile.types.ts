import type { MessageView } from '@ab/shared';

/** What a non-photo file message shows, in the order its checks run. */
export type FileKind = 'gif' | 'voice' | 'video' | 'pdf' | 'file';

export interface FileViewArgs {
  message: MessageView;
  phone: string;
  kind: string;
  onLongPress?: () => void;
}
