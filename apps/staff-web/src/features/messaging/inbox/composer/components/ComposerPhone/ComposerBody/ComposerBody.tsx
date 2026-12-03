import { FileComposer } from '@/features/messaging/inbox/composer/components/FileComposer';
import { TemplateComposer } from '@/features/messaging/inbox/composer/components/TemplateComposer';
import { TextComposer } from '@/features/messaging/inbox/composer/components/TextComposer';
import { ReplyComposer } from '@/features/messaging/inbox/saved-replies/components/ReplyComposer';
import type { ComposerBodyProps } from './ComposerBody.types';

/** The one box the chat takes now: none, a template, a picked file, saved replies or text. */
export function ComposerBody(props: ComposerBodyProps) {
  const { shown, thread, context, teacher, file, leading, onFileDone } = props;
  const phone = thread.phone_e164;
  return (
    <>
      {shown === 'template' && (
        <TemplateComposer phone={phone} context={context} teacher={teacher} />
      )}
      {shown === 'file' && file && <FileComposer phone={phone} file={file} onDone={onFileDone} />}
      {shown === 'replies' && <ReplyComposer thread={thread} context={context} leading={leading} />}
      {shown === 'text' && <TextComposer phone={phone} leading={leading} />}
    </>
  );
}
