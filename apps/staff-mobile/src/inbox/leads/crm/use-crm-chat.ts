import { useCrmOpened, useCrmPreview } from './crm-scope';
import type { CrmChat } from './crm.types';
import { useCrmOn } from './use-crm-on';
import { useCrmViewer } from './use-crm-viewer';

/** The gated side of the chat on screen; a chat not opened from the gated list has none. */
export function useCrmChat(thread: string): CrmChat {
  const on = useCrmOn();
  const opened = useCrmOpened(thread);
  const as = useCrmPreview();
  const live = on ? opened : null;
  return { id: live?.id ?? null, as, serverNow: live?.serverNow ?? null, viewer: useCrmViewer() };
}
