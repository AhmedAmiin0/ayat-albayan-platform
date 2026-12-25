import { freshQueryClient, renderWithQuery } from '../../../testing/query';
import type { ChannelMediaPort, ChannelPickedFile } from '../../media-port';
import { ChannelThread } from '../ChannelThread';

/** A picked file, a small photo unless said otherwise. */
export const file = (over: Partial<ChannelPickedFile> = {}): ChannelPickedFile => ({
  ...{ mime: 'image/jpeg', name: 'photo.jpg', size: 3, bytes: new ArrayBuffer(3) },
  ...over,
});

/** The family's chat on a phone with these pickers and recorder. */
export const openThread = (media: ChannelMediaPort) =>
  renderWithQuery(
    <ChannelThread refs={{ audience: 'portal', studentId: 's1' }} media={media} />,
    freshQueryClient(),
  );
