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
  const { thread, gateNote, mode, teacher } = props;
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
  return {
    ...picked,
    notes,
    closed: !thread.session_open,
    noneAllowed,
    trying,
    template,
    toolRow: hasToolRow(template, tools),
    tools,
    shown: shownBox(view),
    problem: template ? null : picked.problem,
  };
}
