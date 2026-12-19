import { crmMediaUrl, looksCrmHistory } from '@/common/infra/crm-history/crm-history-link';
import type { MediaMessage } from '@/modules/messaging/whatsapp/messages/inbound-media/inbound-media.repo';

/** The columns that tell an imported CRM file (a messages row, or a v_threads last message). */
type CrmHistoryShape = Parameters<typeof looksCrmHistory>[0];

/**
 * As looksCrmHistory, on a row with no Meta media id. Still true once cached (media_path set): the
 * body stays the link (stored rows are never edited), so it is never shown as text.
 */
export const isCrmHistoryRow = (row: CrmHistoryShape & Pick<MediaMessage, 'media_id'>): boolean =>
  !row.media_id && looksCrmHistory(row);

/** A public DNS name: dotted labels ending in letters (never an IP literal, localhost or a bare name). */
const DNS_HOST = /^(?=.{4,100}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/;

/**
 * The link we may fetch: crmMediaUrl's, on exactly the configured host (no suffix or sub-domain
 * match; case-insensitive). An empty setting, or one that is not a DNS name, allows nothing.
 */
export function allowedCrmUrl(body: string | null, host: string): URL | null {
  const want = host.trim().toLowerCase();
  const url = crmMediaUrl(body);
  return DNS_HOST.test(want) && url?.hostname === want ? url : null;
}
