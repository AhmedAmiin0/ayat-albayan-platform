import { useClock } from '@ab/web-kit';
import { useNoneAllowed } from '@/features/messaging/inbox/composer/lib/allowed-templates';
import { useInboxMode } from '@/features/messaging/inbox/shared/mode';
import { useChatAccess } from '@/features/messaging/inbox/shared/use-chat-access';
import { useTriesAfterWindow } from '@/features/messaging/inbox/shared/may-send';
import { hasToolRow, shownBox, showsTemplate, toolFlags } from './composer-view';
import { noticeLines } from './notice-lines';
import type { ComposerPhoneProps, ComposerPhoneState } from './ComposerPhone.types';
import { usePickedFile } from './use-picked-file';

export function useComposerPhone(props: ComposerPhoneProps): ComposerPhoneState {
  const { thread, context, gateNote, mode, onMode, teacher } = props;
  const access = useChatAccess(useInboxMode());
  // On a Kapso chat line staff try every send after the window.
  const trying = useTriesAfterWindow(thread);
  const noneAllowed = useNoneAllowed(teacher);
  const picked = usePickedFile(thread.phone_e164);
  const notes = noticeLines({ thread, gateNote, mode, clock: useClock() });
  const view = {
    typing: thread.session_open || trying,
    sendsNone: !!noneAllowed,
    templateMode: mode === 'template',
    access,
    hasFile: !!picked.file,
  };
  const template = showsTemplate(view);
  const tools = toolFlags(view);
  const toolsInput = { thread, mode, onMode, onPick: picked.pick, onProblem: picked.setProblem };
  return {
    notes,
    closed: !thread.session_open,
    reopen: { thread, context, noneAllowed, trying, teacher },
    toolRow: hasToolRow(template, tools),
    rowTools: { ...toolsInput, tools: { ...tools, attach: false } },
    leadTools: { ...toolsInput, tools: { ...tools, locked: false } },
    body: { shown: shownBox(view), thread, context, teacher, file: picked.file },
    clearFile: picked.clearFile,
    problem: template ? null : picked.problem,
  };
}
