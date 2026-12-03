import type { ChatAccess } from '@/features/messaging/inbox/shared/use-chat-access';
import { firstState } from '@/lib/state/first-state';
import type { ComposerShown, ComposerToolFlags } from './ComposerPhone.types';

export interface ComposerViewInput {
  /** The window is open, or this line tries every send after it. */
  typing: boolean;
  /** Teacher and sales modes with no template they may send. */
  sendsNone: boolean;
  templateMode: boolean;
  access: ChatAccess;
  hasFile: boolean;
}

/** A closed window only takes a template; an open one does in template mode. */
export function showsTemplate({ typing, templateMode, sendsNone }: ComposerViewInput): boolean {
  return !typing || (templateMode && !sendsNone);
}

/** Saved replies where no text can go show locked, since they are session messages only. */
export function toolFlags({ typing, sendsNone, access }: ComposerViewInput): ComposerToolFlags {
  return {
    toggle: typing && !sendsNone,
    attach: typing && access.files,
    locked: !typing && access.replies,
    quote: access.quote,
  };
}

export function hasToolRow(template: boolean, tools: ComposerToolFlags): boolean {
  return template && (tools.toggle || tools.locked || tools.quote);
}

export function shownBox(input: ComposerViewInput): ComposerShown {
  const cases = [
    [!input.typing && input.sendsNone, 'none'],
    [showsTemplate(input), 'template'],
    [input.hasFile, 'file'],
    [input.access.replies, 'replies'],
  ] as const;
  return firstState(cases, 'text');
}
