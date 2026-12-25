import {
  uploadLineState,
  uploadLineText,
  useBookUpload,
  type BookUploadState,
  type PickedFile,
} from '@ab/client-core/books';
import { useState } from 'react';
import { t } from '../../../../../../lib/i18n/i18n';
import { useOnePick } from '../../../../../../ui';
import type { BookUploadRowProps } from './BookUploadRow.types';

const sending = (state: BookUploadState): boolean => state === 'hashing' || state === 'busy';
const refused = (state: BookUploadState): boolean =>
  state === 'not_pdf' || state === 'too_large' || state === 'failed';

/**
 * The sheet's PDF upload: the system picker, then the same checks, hash and slot upload as the
 * web; the room's call and media keep running (every step is awaited, the hash yields).
 */
export function useBookUploadRow({ ports, list }: BookUploadRowProps) {
  const upload = useBookUpload(ports);
  const onePick = useOnePick();
  const [unreadable, setUnreadable] = useState(false);
  const state = unreadable ? 'failed' : uploadLineState(upload.state, list);
  const picked = (file: PickedFile | null) => {
    if (file) upload.pick(file);
  };
  const pick = () => {
    setUnreadable(false);
    upload.reset();
    return ports.pick().then(picked, () => setUnreadable(true));
  };
  return {
    busy: sending(upload.state),
    line: uploadLineText(state, {
      words: t.bookRoom.upload,
      maxMb: ports.maxMb,
      progress: upload.progress,
    }),
    refused: refused(state),
    pick: () => onePick(pick),
  };
}
