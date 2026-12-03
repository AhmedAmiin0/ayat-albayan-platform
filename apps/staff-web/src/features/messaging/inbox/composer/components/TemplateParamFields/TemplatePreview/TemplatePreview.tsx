import { cn, t } from '@ab/web-kit';
import { TemplateButtons } from '@/features/messaging/inbox/messages/template/TemplateButtons';
import { TemplateFrame } from '@/features/messaging/inbox/messages/template/TemplateFrame';
import type { TemplatePreviewProps } from './TemplatePreview.types';

/** The message as the guardian reads it. */
export function TemplatePreview({ block, preview }: TemplatePreviewProps) {
  return (
    <figure className="grid gap-1.5">
      <figcaption className="text-xs font-semibold text-ink-3">
        {t.inbox.composer.preview}
      </figcaption>
      <div
        className={cn(
          'max-w-[min(100%,560px)] min-w-[min(100%,260px)] justify-self-start overflow-hidden',
          'rounded-lg bg-sunk px-3.5 pt-2.5 text-sm',
          // The button rows reach the bubble's bottom edge, as in the chat.
          block.buttons.length === 0 && 'pb-2.5',
        )}
      >
        <TemplateFrame block={block} hasMedia={false}>
          <p dir="auto" className="whitespace-pre-wrap [overflow-wrap:anywhere]">
            {preview}
          </p>
        </TemplateFrame>
        <TemplateButtons buttons={block.buttons} />
      </div>
    </figure>
  );
}
