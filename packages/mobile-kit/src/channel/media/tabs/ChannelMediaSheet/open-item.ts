import type { ChannelMediaItem } from '@ab/shared';
import { openOutside } from '../../../attach/open-outside';
import type { OpenHow } from './ChannelMediaSheet.types';

const shownHere = (item: ChannelMediaItem, how: OpenHow): boolean =>
  how.inApp && item.tab === 'photos';

/** A photo stays in the app when the app asks for it; a file, link or voice note opens outside. */
export function openItem(item: ChannelMediaItem & { url: string }, how: OpenHow): void {
  if (shownHere(item, how)) {
    how.show({ uri: item.url, label: item.title });
    return;
  }
  openOutside(item.url);
}
