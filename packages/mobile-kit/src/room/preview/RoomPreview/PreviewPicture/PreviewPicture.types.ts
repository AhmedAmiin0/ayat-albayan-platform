import type { RoomPreviewProps } from '../RoomPreview.types';

export interface PreviewPictureProps extends Pick<RoomPreviewProps, 'PreviewVideo'> {
  camera: RoomPreviewProps['preview']['camera'];
}
