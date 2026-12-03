import type { PanelMedia } from '@/inbox/composer/emoji/panel-api';

export interface GifTabProps {
  media: PanelMedia;
  onSent: () => void;
}
