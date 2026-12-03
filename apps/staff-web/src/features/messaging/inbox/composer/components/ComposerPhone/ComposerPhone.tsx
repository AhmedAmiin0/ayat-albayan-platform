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
  const { thread, context, mode, onMode, teacher } = props;
  const s = useComposerPhone(props);
  const tools = { thread, mode, onMode, onPick: s.pick, onProblem: s.setProblem };
  const reopen = { thread, context, noneAllowed: s.noneAllowed, trying: s.trying, teacher };
  return (
    <div className="grid shrink-0 gap-1.5 border-t border-rule bg-page px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] max-shell:max-h-[70dvh] max-shell:overflow-y-auto">
      <Notices notes={s.notes} />
      {s.closed && <ReopenBar {...reopen} />}
      {s.closed && <SendRatingButton thread={thread} />}
      {s.toolRow && (
        <div className="flex gap-1.5">
          <ComposerTools {...tools} tools={{ ...s.tools, attach: false }} />
        </div>
      )}
      <ComposerBody
        {...{ shown: s.shown, thread, context, teacher, file: s.file }}
        leading={<ComposerTools {...tools} tools={{ ...s.tools, locked: false }} />}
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
