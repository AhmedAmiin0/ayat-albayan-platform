import type { SavedReply, SavedReplyScope } from '@ab/shared';
import { useState } from 'react';
import { type ReplySave, useSaveReply } from '@/inbox/saved-replies/hooks/api';
import type { EditorFile } from './ReplyFileField';
import type { ReplyEditorProps } from './ReplyEditor.types';
import { useReplyBody } from './use-reply-body';

/** POST a new reply; PATCH sends the file only if changed (null removes, a new path replaces). */
function saveInput(input: {
  reply: SavedReply | null;
  scope: SavedReplyScope;
  title: string;
  body: string;
  file: EditorFile;
}): ReplySave {
  const { reply, scope, title, body, file } = input;
  const attachment = file?.path ? { path: file.path, name: file.name } : null;
  if (!reply) return { id: null, create: { scope, title, body, attachment } };
  const changed = file === null ? reply.attachment !== null : !!file.path;
  return { id: reply.id, patch: changed ? { title, body, attachment } : { title, body } };
}

/** A title and a text, and no upload still running. */
const canSave = (d: { title: string; body: string; uploading: boolean }): boolean =>
  d.title.trim() !== '' && d.body.trim() !== '' && !d.uploading;

/** The reply's file as the field shows it: its name only, no path until a new upload. */
export const savedFile = (reply: SavedReply | null): EditorFile =>
  reply?.attachment ? { name: reply.attachment.name } : null;

export function useReplyEditor({ reply, scope, onDone }: ReplyEditorProps) {
  const save = useSaveReply();
  const [title, setTitle] = useState(reply?.title ?? '');
  const text = useReplyBody(reply?.body ?? '');
  const [file, setFile] = useState<EditorFile>(() => savedFile(reply));
  const [uploading, setUploading] = useState(false);
  const ready = canSave({ title, body: text.body, uploading });
  const submit = () => {
    if (!ready) return;
    const input = { reply, scope, title: title.trim(), body: text.body.trim(), file };
    save.mutate(saveInput(input), { onSuccess: onDone });
  };
  return { save, title, setTitle, text, file, setFile, setUploading, ready, submit };
}
