import { BODY } from './viewer-body.helpers';
import type { Shown } from './ViewerBody.types';

export function ViewerBody({ file, url }: Shown) {
  const Body = BODY[file.media];
  return Body ? <Body file={file} url={url} /> : null;
}
