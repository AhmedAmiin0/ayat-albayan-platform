import type { PhotoBox } from '@/inbox/messages/photo/media-problem';

export interface PhotoThumbProps {
  id: string;
  box: PhotoBox;
  uri: string | null;
  version: number;
  busy: boolean;
  label: string;
  onPress: () => void;
  onLongPress?: () => void;
  onLoad: () => void;
  onError: () => void;
}
