import { type PaperDraft, type PickedFile, useServerNow } from '@ab/client-core';
import { paperKindName, staffPaperUploadSchema } from '@ab/shared';
import { localDateIn } from '@ab/time';
import { useState } from 'react';
import { locale, t } from '@ab/mobile-kit';
import { sendFailure } from '@/account/staff/paper-errors';
import { useViewerTz } from '@/core/lib/clock';
import type { SendPaperProps, SendPaperView } from './SendPaper.types';
import { usePaperFile } from './use-paper-file';

/** The draft of one paper; the file's type and size are the ones the server is told. */
function draftOf(file: PickedFile, kindId: string, until: string): PaperDraft {
  const { mime, size } = staffPaperUploadSchema.parse({ mime: file.mime, size: file.size });
  return {
    file: { body: file.body, contentType: mime },
    mime,
    size,
    kind_id: kindId,
    ...(until === '' ? {} : { valid_until: until }),
  };
}

/** What is on its way was read when it left: the form shows that until the answer. */
const keepDraft = (): void => undefined;

export function useSendPaper({ kinds, firstKind, sending }: SendPaperProps): SendPaperView {
  const now = useServerNow();
  const tz = useViewerTz();
  const [kindId, setKind] = useState(firstKind);
  const [until, setUntil] = useState('');
  const chosen = usePaperFile(sending.reset);
  const { file } = chosen;
  const { isPending, error } = sending;
  return {
    kinds: kinds.map((kind) => ({
      value: kind.id,
      label: paperKindName(kind, locale),
      disabled: isPending,
    })),
    kindId,
    setKind,
    picked: file && t.hr.phone.papers.picked.replace('{name}', file.name),
    picking: chosen.picking,
    pick: chosen.pick,
    until,
    today: localDateIn(now, tz),
    setUntil: isPending ? keepDraft : setUntil,
    problem: chosen.problem ?? (error && sendFailure(error)),
    ready: file !== null && !chosen.picking,
    sending: isPending,
    send: () => (file ? sending.send(draftOf(file, kindId, until)) : undefined),
  };
}
