import { fileLine, fileTitle } from '@ab/web-kit/lesson-files/file-words';
import { Item } from '@ab/web-kit/portal/recordings/PortalFileList/Item';
import { VoiceNotePlayer } from '@ab/web-kit/portal/recordings/RecordingPlayer';
import { FILE_ACTION } from './file-row.helpers';
import type { FileRowProps } from './FileRow.types';

export function FileRow({ studentId, file, onOpen }: FileRowProps) {
  const Action = FILE_ACTION[file.media];
  const title = fileTitle(file);
  const props = { studentId, file, onOpen, about: title, size: 'sm' } as const;
  return (
    <li className="grid gap-3 py-3 first:pt-0">
      <Item title={title} line={fileLine(file)} action={Action && <Action {...props} />} />
      {file.media === 'audio' && <VoiceNotePlayer studentId={studentId} id={file.id} />}
    </li>
  );
}
