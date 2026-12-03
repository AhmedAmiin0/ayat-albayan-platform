import type { ReactNode } from 'react';
import { FileComposer } from '@/features/messaging/inbox/composer/components/FileComposer';
import { TemplateComposer } from '@/features/messaging/inbox/composer/components/TemplateComposer';
import { TextComposer } from '@/features/messaging/inbox/composer/components/TextComposer';
import { ReplyComposer } from '@/features/messaging/inbox/saved-replies/components/ReplyComposer';
import type { ComposerShown } from '@/features/messaging/inbox/composer/components/ComposerPhone/ComposerPhone.types';
import type { ComposerBodyProps } from './ComposerBody.types';

/** The one box the chat takes now: none, a template, a picked file, saved replies or text. */
export function ComposerBody(props: ComposerBodyProps) {
  const { shown, thread, context, teacher, file, leading, onFileDone } = props;
  const phone = thread.phone_e164;
  const composer: Record<ComposerShown, ReactNode> = {
    none: null,
    template: <TemplateComposer phone={phone} context={context} teacher={teacher} />,
    file: file && <FileComposer phone={phone} file={file} onDone={onFileDone} />,
    replies: <ReplyComposer thread={thread} context={context} leading={leading} />,
    text: <TextComposer phone={phone} leading={leading} />,
  };
  return composer[shown];
}
