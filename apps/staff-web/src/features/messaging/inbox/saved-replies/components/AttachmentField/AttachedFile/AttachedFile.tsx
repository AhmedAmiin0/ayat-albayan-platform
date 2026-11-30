import { Icon } from '@ab/web-kit';
import { sizeText } from '@/features/people/students';
import type { AttachedFileProps } from './AttachedFile.types';

/** The reply's file, with a PDF told apart from an image. */
export function AttachedFile({ attachment }: AttachedFileProps) {
  if (!attachment) return null;
  return (
    <span className="flex min-w-0 items-center gap-1.5 rounded-md border border-rule bg-sunk px-2 py-1.5 text-xs text-ink-2">
      <Icon
        name={attachment.mime === 'application/pdf' ? 'template' : 'paperclip'}
        className="size-5"
      />
      <span className="min-w-0 flex-1 truncate font-semibold" dir="auto">
        {attachment.name}
      </span>
      <span className="shrink-0 text-ink-3">{sizeText(attachment.size)}</span>
    </span>
  );
}
