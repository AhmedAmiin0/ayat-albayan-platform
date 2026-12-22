import { uploadLineState, useBookUpload, type BookUploadState } from '@ab/client-core/books';
import { t } from '../../../../../../lib/i18n/i18n';
import type { BookUploadRowProps } from './BookUploadRow.types';

const U = t.bookRoom.upload;

interface LineInput {
  maxMb: number;
  progress: number;
}

const lineOf = (state: BookUploadState, input: LineInput): string =>
  ({
    idle: '',
    hashing: U.hashing.replace('{pct}', String(Math.round(input.progress * 100))),
    busy: U.busy,
    processing: U.processing,
    too_large: U.too_large.replace('{mb}', String(input.maxMb)),
    not_pdf: U.not_pdf,
    failed: U.failed,
  })[state];

const sending = (state: BookUploadState): boolean => state === 'hashing' || state === 'busy';
const refused = (state: BookUploadState): boolean =>
  state === 'not_pdf' || state === 'too_large' || state === 'failed';

/**
 * The sheet's PDF upload: the system picker, then the same checks, hash and slot upload as the
 * web; the room's call and media keep running (every step is awaited, the hash yields).
 */
export function useBookUploadRow({ ports, list }: BookUploadRowProps) {
  const upload = useBookUpload(ports);
  const state = uploadLineState(upload.state, list);
  const pick = async () => {
    const file = await ports.pick();
    if (file) upload.pick(file);
  };
  return {
    busy: sending(upload.state),
    line: lineOf(state, { maxMb: ports.maxMb, progress: upload.progress }),
    refused: refused(state),
    pick: () => void pick(),
  };
}
