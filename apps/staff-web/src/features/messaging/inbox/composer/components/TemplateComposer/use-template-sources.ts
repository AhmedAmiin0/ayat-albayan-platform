import { sendsAllTemplates } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { meQuery, t } from '@ab/web-kit';
import { templatesQuery } from '@/features/messaging/templates';
import {
  allowedTemplates,
  noneAllowedText,
  useNoneAllowed,
  useReadsMessaging,
} from '@/features/messaging/inbox/composer/lib/allowed-templates';
import { useInboxMode } from '@/features/messaging/inbox/shared/mode';
import { emptyNote } from './template-composer-rules';
import { isRestricted } from './template-composer-view';
import type { ReopenPick, TemplateSources } from './TemplateComposer.types';

/** The templates this role may send: the reopen list, else the allowed part of the registry. */
export function useTemplateSources(
  teacher: boolean,
  reopen: ReopenPick | undefined,
): TemplateSources {
  const templates = useQuery({ ...templatesQuery, enabled: useReadsMessaging() });
  const me = useQuery(meQuery).data;
  const staff = useInboxMode() !== 'admin';
  const noneAllowed = useNoneAllowed(teacher);
  const restricted = isRestricted({ staff, known: !!me, sendsAll: sendsAllTemplates(me) });
  const approved = reopen?.list ?? allowedTemplates(templates.data, teacher);
  const empty = templates.isSuccess && approved.length === 0;
  // Teacher/sales, nothing allowed or no messages.read: what she can do, no disabled select (W7).
  const help = t.inbox.composer.noAllowedHelp;
  return {
    noneText: noneAllowed && noneAllowedText(noneAllowed, help),
    approved,
    emptyNote: emptyNote(empty, restricted),
    loadFailed: templates.isError,
  };
}
