import { invalidateKeys, type PaperDraft, type PickedFile, useServerNow } from '@ab/client-core';
import { paperKindName, staffPaperUploadSchema } from '@ab/shared';
import { localDateIn } from '@ab/time';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { locale, t } from '@ab/mobile-kit';
import { sendFailure } from '@/account/staff/paper-errors';
import { myPaperWrites } from '@/account/staff/staff-api';
import { useViewerTz } from '@/core/lib/clock';
import type { SendPaperProps, SendPaperView } from './SendPaper.types';
import { usePaperFile } from './use-paper-file';

const { add } = myPaperWrites;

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

export function useSendPaper({ kinds, firstKind, onSent }: SendPaperProps): SendPaperView {
  const client = useQueryClient();
  const now = useServerNow();
  const tz = useViewerTz();
  const [kindId, setKind] = useState(firstKind);
  const [until, setUntil] = useState('');
  const sending = useMutation({
    mutationFn: add.mutationFn,
    onSuccess: onSent,
    // Also after a failure: without an answer the paper may be there already.
    onSettled: () => invalidateKeys(client, add.staleKeys()),
  });
  const chosen = usePaperFile(sending.reset);
  const { file } = chosen;
  return {
    kinds: kinds.map((kind) => ({ value: kind.id, label: paperKindName(kind, locale) })),
    kindId,
    setKind,
    picked: file && t.hr.phone.papers.picked.replace('{name}', file.name),
    picking: chosen.picking,
    pick: chosen.pick,
    until,
    today: localDateIn(now, tz),
    setUntil,
    problem: chosen.problem ?? (sending.isError ? sendFailure(sending.error) : null),
    ready: file !== null && !chosen.picking,
    sending: sending.isPending,
    send: () => (file ? sending.mutate(draftOf(file, kindId, until)) : undefined),
  };
}
