import { chatFileProblem } from '@ab/shared';
import { useMutation } from '@tanstack/react-query';
import { useRef, type ChangeEvent } from 'react';
import { t, useUploadMaxBytes } from '@ab/web-kit';
import { chatSendMime } from '@/features/messaging/inbox/api/api.files';
import { replyErrorText, uploadReplyFile } from '@/features/messaging/inbox/saved-replies/lib/api';
import { fileName } from '@/features/messaging/inbox/saved-replies/lib/reply-draft';
import type { AttachmentFieldProps, AttachmentFieldState } from './AttachmentField.types';

const S = t.savedReplies;
const isFileProblem = (p: string): p is 'file_type' | 'file_too_large' =>
  p === 'file_type' || p === 'file_too_large';
const uploadErrorText = (error: Error): string =>
  isFileProblem(error.message) ? t.inbox.error[error.message] : replyErrorText(error);

async function uploadPicked(picked: File, maxBytes: number) {
  const mime = chatSendMime(picked);
  const problem = chatFileProblem({ mime: mime ?? picked.type, size: picked.size, maxBytes });
  if (problem || !mime) throw new Error(problem ?? 'file_type');
  const path = await uploadReplyFile({ file: picked, mime });
  return { path, attachment: { name: fileName(picked), mime, size: picked.size } };
}

export function useAttachmentField(props: AttachmentFieldProps): AttachmentFieldState {
  const { file, onChange, onBusy } = props;
  const input = useRef<HTMLInputElement>(null);
  const maxBytes = useUploadMaxBytes();
  const upload = useMutation({
    mutationFn: (picked: File) => uploadPicked(picked, maxBytes),
    onMutate: () => onBusy(true),
    onSettled: () => onBusy(false),
    onSuccess: (done) => onChange({ kind: 'new', ...done }),
  });
  const shown = file.kind === 'none' ? null : file.attachment;
  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (picked) upload.mutate(picked);
  };
  return {
    input,
    shown,
    error: upload.error ? uploadErrorText(upload.error) : null,
    uploading: upload.isPending,
    pickLabel: shown ? S.attachReplace : S.attach,
    onPick,
  };
}
