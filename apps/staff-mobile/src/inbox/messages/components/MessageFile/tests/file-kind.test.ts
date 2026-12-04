import { message } from '@/inbox/shared/thread-fixtures';
import { fileKind } from '@/inbox/messages/components/MessageFile/file-kind';

const file = (media_mime: string | null) =>
  message({ id: 'c4444444-4444-4444-8444-444444444444', media_mime });

test.each([
  ['audio/ogg; codecs=opus', 'voice'],
  ['video/mp4', 'video'],
  ['application/pdf', 'pdf'],
  ['application/zip', 'file'],
  [null, 'file'],
])('%s shows as %s', (mime, kind) => {
  expect(fileKind(file(mime))).toBe(kind);
});
