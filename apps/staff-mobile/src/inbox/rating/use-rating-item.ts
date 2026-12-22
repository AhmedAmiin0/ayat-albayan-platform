import { useServerNow } from '@ab/client-core';
import { sessionWindowOpen, templateCatalogRoutes, type ThreadView } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { pathKey, t, usePermissions } from '@ab/mobile-kit';
import { adminTemplates } from '@/inbox/composer/templates';
import { ratingApproved } from './rating-words';

/** A guardian's chat whose 24 h window has closed, for who may ask for a rating (as the web). */
const ratable = (thread: ThreadView | null, now: Date): thread is ThreadView =>
  thread?.guardian_id != null && !sessionWindowOpen(thread.last_inbound_at, now);

const noteOf = (templates: { isSuccess: boolean; isError: boolean }, approved: boolean) =>
  [
    { on: templates.isSuccess && !approved, text: t.inbox.rating.notApproved },
    { on: templates.isError, text: t.mobileLeads.ratingTemplatesFailed },
  ].find((n) => n.on)?.text;

/**
 * «إرسال تقييم الحلقة» as an item of the admin's chat menu: offered on the same chats as before,
 * and disabled, with the reason under it, until Meta approves the rating template.
 */
export function useRatingItem(thread: ThreadView | null, open: () => void) {
  const now = useServerNow();
  const allowed = usePermissions()('feedback.write');
  const templates = useQuery({
    queryKey: pathKey(templateCatalogRoutes.list.path),
    queryFn: adminTemplates.list,
    enabled: allowed && ratable(thread, now),
  });
  if (!allowed || !ratable(thread, now)) return { items: [], thread: null };
  const approved = ratingApproved(templates.data);
  const note = noteOf(templates, approved);
  const item = { label: t.inbox.rating.send, onPress: open, disabled: !approved, note };
  return { items: [item], thread };
}
