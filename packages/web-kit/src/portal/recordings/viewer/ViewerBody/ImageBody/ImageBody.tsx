import { fileTitle } from '@ab/web-kit/lesson-files/file-words';
import { ImageView } from '@ab/web-kit/portal/recordings/viewer/ImageView';
import type { Shown } from '@ab/web-kit/portal/recordings/viewer/ViewerBody/ViewerBody.types';

export function ImageBody({ file, url }: Shown) {
  return <ImageView url={url} alt={fileTitle(file)} />;
}
