import { Composer } from '@/features/messaging/inbox/composer/components/Composer';
import type { ThreadReplyProps } from './ThreadReply.types';

export function ThreadReply({ view }: ThreadReplyProps) {
  if (view.readOnly) {
    return (
      <p className="mt-4 shrink-0 border-t border-rule pt-4 text-sm text-ink-2 max-shell:mt-0 max-shell:px-3 max-shell:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-shell:pt-3">
        {view.readOnly}
      </p>
    );
  }
  return <Composer key={view.phone} thread={view.thread} context={view.context} />;
}
