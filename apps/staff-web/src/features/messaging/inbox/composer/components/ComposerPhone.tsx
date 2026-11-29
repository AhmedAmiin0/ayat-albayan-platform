import type { ChatFileProblem, ThreadView } from '@ab/shared';
import { useState, type ReactNode } from 'react';
import { Icon, IconButton, t, cn, useClock, type Clock } from '@ab/web-kit';
import { useNoneAllowed } from '@/features/messaging/inbox/composer/lib/allowed-templates';
import { ReopenBar } from '@/features/messaging/inbox/composer/reopen';
import { AttachButton } from './AttachButton';
import { FileComposer } from './FileComposer';
import { sessionUntil } from '@/features/messaging/inbox/format';
import { useInboxMode } from '@/features/messaging/inbox/shared/mode';
import { QuoteButton } from '@/features/messaging/inbox/composer/quote/QuoteButton';
import { replyFromText } from '@/features/messaging/inbox/composer/lib/reply-from';
import { ReplyComposer } from '@/features/messaging/inbox/saved-replies/components/ReplyComposer';
import { SavedRepliesButton } from '@/features/messaging/inbox/saved-replies/components/SavedRepliesButton';
import { SendRatingButton } from '@/features/messaging/inbox/sales/SendRatingButton';
import { TemplateComposer } from './TemplateComposer';
import { TextComposer } from './TextComposer';
import type { PrefillContext } from '@/features/messaging/inbox/composer/lib/template-params';
import { useChatAccess } from '@/features/messaging/inbox/shared/use-chat-access';
import { useTriesAfterWindow } from '@/features/messaging/inbox/shared/may-send';
import { firstState } from '@/lib/state/first-state';

export type ComposerMode = 'text' | 'template';

export interface ComposerPhoneProps {
  thread: ThreadView;
  context: PrefillContext;
  /** The send gate's note (queued until sending is on), already in words; null when open. */
  gateNote: string | null;
  mode: ComposerMode;
  onMode: (mode: ComposerMode) => void;
  /** A teacher's own chat number: the template list is the teacher's. */
  teacher: boolean;
}

/** The notices as one short line; a tap shows them all (the closed window's notice comes first). */
function Notices({ notes }: { notes: string[] }) {
  const [open, setOpen] = useState(false);
  if (notes.length === 0) return null;
  return (
    <button
      type="button"
      aria-expanded={open}
      title={t.inbox.noticeMore}
      onClick={() => setOpen((v) => !v)}
      className={cn('block w-full overflow-hidden px-1 text-start text-2xs text-ink-2', !open && 'max-h-[1.5em]')}
    >
      {notes.map((note) => (
        <span key={note} className={cn('block leading-[1.5em]', !open && 'truncate')}>
          {note}
        </span>
      ))}
    </button>
  );
}

/**
 * The notices: the gate, the reply line, then the open window's note (collapsed, only the first
 * shows); a template leaves from its own registry line (docs/12 §13.18), not reply_line: no reply
 * line in template mode. The closed window says its part in ReopenBar.
 */
function noticeLines(input: Pick<ComposerPhoneProps, 'thread' | 'gateNote' | 'mode'> & { clock: Clock }): string[] {
  const { thread, gateNote, mode, clock } = input;
  const inbound = thread.session_open ? thread.last_inbound_at : null;
  const until = inbound ? sessionUntil(inbound, clock) : null;
  const replyFrom = mode === 'text' ? replyFromText(thread) : null;
  return [gateNote, replyFrom, until].filter((n): n is string => !!n);
}

/** Opening a closed chat sends nothing: the starter template goes with the first send. */
export function ComposerPhone({
  thread,
  context,
  gateNote,
  mode,
  onMode,
  teacher,
}: ComposerPhoneProps) {
  const open = thread.session_open;
  const inbox = useInboxMode();
  // On a Kapso chat line staff try every send after the window.
  const trying = useTriesAfterWindow(thread);
  const typing = open || trying;
  const noneAllowed = useNoneAllowed(teacher);
  const notes = noticeLines({ thread, gateNote, mode, clock: useClock() });
  const access = useChatAccess(inbox);
  const { files, replies } = access;
  const [picked, setPicked] = useState<{ phone: string; file: File } | null>(null);
  const [problem, setProblem] = useState<ChatFileProblem | null>(null);
  const file = picked?.phone === thread.phone_e164 ? picked.file : null;
  const template = !typing || (mode === 'template' && !noneAllowed);
  const toggle = typing && !noneAllowed && (
    <IconButton
      label={t.inbox.composer.modeTemplate}
      aria-pressed={mode === 'template'}
      className={cn('rounded-full', mode === 'template' && 'bg-lapis-wash text-lapis')}
      onClick={() => onMode(mode === 'template' ? 'text' : 'template')}
    >
      <Icon name="template" className="size-5" />
    </IconButton>
  );
  // Saved replies where no text can go show locked, since they are session messages only.
  const locked = !typing && replies && <SavedRepliesButton locked />;
  const quote = access.quote && <QuoteButton thread={thread} onFilled={() => onMode('text')} />;
  const attach = typing && files && (
    <AttachButton
      onPick={(next) => {
        setProblem(null);
        setPicked({ phone: thread.phone_e164, file: next });
      }}
      onProblem={setProblem}
    />
  );
  const phone = thread.phone_e164;
  const leading = <>{toggle}{attach}{quote}</>;
  const shown = firstState(
    [[!typing && !!noneAllowed, 'none'], [template, 'template'], [!!file, 'file'], [replies, 'replies']],
    'text',
  );
  const composer: Record<typeof shown, ReactNode> = {
    none: null,
    template: <TemplateComposer phone={phone} context={context} teacher={teacher} />,
    file: file && <FileComposer phone={phone} file={file} onDone={() => setPicked(null)} />,
    replies: <ReplyComposer thread={thread} context={context} leading={leading} />,
    text: <TextComposer phone={phone} leading={leading} />,
  };
  return (
    <div className="grid shrink-0 gap-1.5 border-t border-rule bg-page px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] max-shell:max-h-[70dvh] max-shell:overflow-y-auto">
      <Notices notes={notes} />
      {!open && <ReopenBar {...{ thread, context, noneAllowed, trying, teacher }} />}
      {!open && <SendRatingButton thread={thread} />}
      {template && (toggle || locked || quote) && <div className="flex gap-1.5">{toggle}{locked}{quote}</div>}
      {composer[shown]}
      {problem && !template && (
        <p role="alert" className="px-1 text-xs text-danger">
          {t.inbox.error[problem]}
        </p>
      )}
    </div>
  );
}
