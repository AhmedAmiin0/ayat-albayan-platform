import type { PickedFile } from '@ab/client-core';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { t, useOnePick } from '@ab/mobile-kit';
import { fileProblem } from '@/account/staff/paper-errors';
import { PAPER_PICK } from '@/account/staff/paper-pick';
import { pickFile } from '@/core/lib/receipts/pick-file';
import type { PickSource } from '@/core/lib/receipts/pick-file';

/** A file that could not be read is told by the mutation's own state. */
const saidBelow = (): void => undefined;

/** The chosen file, with what is wrong with it; backing out of a picker keeps the one before. */
export function usePaperFile(onPick: () => void) {
  const [file, setFile] = useState<PickedFile | null>(null);
  const onePick = useOnePick();
  const picking = useMutation({
    mutationFn: (source: PickSource) => pickFile(source, PAPER_PICK),
    onMutate: onPick,
    onSuccess: (picked) => setFile((before) => picked ?? before),
  });
  const open = async (source: PickSource): Promise<void> => {
    await picking.mutateAsync(source).catch(saidBelow);
  };
  const refused = file === null ? null : fileProblem(file);
  return {
    file: refused === null ? file : null,
    problem: picking.isError ? t.hr.phone.papers.readFailed : refused,
    picking: picking.isPending,
    pick: (source: PickSource) => onePick(() => open(source)),
  };
}
