import { t } from '@ab/web-kit';
import { ReopenBar } from '@/features/messaging/inbox/composer/reopen';
import { SendRatingButton } from '@/features/messaging/inbox/sales/SendRatingButton';
import { ComposerBody } from './ComposerBody';
import { ComposerTools } from './ComposerTools';
import { Notices } from './Notices';
import type { ComposerPhoneProps } from './ComposerPhone.types';
import { useComposerPhone } from './use-composer-phone';

/** Opening a closed chat sends nothing: the starter template goes with the first send. */
export function ComposerPhone(props: ComposerPhoneProps) {
  const s = useComposerPhone(props);
  return (
    <div className="grid shrink-0 gap-1.5 border-t border-rule bg-page px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] max-shell:max-h-[70dvh] max-shell:overflow-y-auto">
      <Notices notes={s.notes} />
      {s.closed && <ReopenBar {...s.reopen} />}
      {s.closed && <SendRatingButton thread={props.thread} />}
      {s.toolRow && (
        <div className="flex gap-1.5">
          <ComposerTools {...s.rowTools} />
        </div>
      )}
      <ComposerBody
        {...s.body}
        leading={<ComposerTools {...s.leadTools} />}
        onFileDone={s.clearFile}
      />
      {s.problem && (
        <p role="alert" className="px-1 text-xs text-danger">
          {t.inbox.error[s.problem]}
        </p>
      )}
    </div>
  );
}
