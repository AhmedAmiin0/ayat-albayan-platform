import { previewNote, type ThreadView } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { mediaKind, NOTES, templateLine } from './message-text';

const byYou = (th: ThreadView, text: string): string =>
  th.last_direction === 'outbound' ? `${t.inbox.you} ${text}` : text;

/** Meta `unsupported` (131060 on a new number's first message) gets its own line. */
function fallbackLine(th: ThreadView): string {
  if (th.last_template_key) return templateLine(th.last_template_key);
  return th.last_unsupported ? t.inbox.previewUnsupported : t.inbox.media.other;
}

function previewText(th: ThreadView): string {
  const media = th.last_media_mime ? t.inbox.media[mediaKind(th.last_media_mime)] : null;
  if (media) return [media, th.last_body].filter(Boolean).join(': ');
  return th.last_body ?? fallbackLine(th);
}

export function threadPreview(th: ThreadView): string {
  const note = previewNote(th, NOTES);
  if (note) return byYou(th, note);
  return byYou(th, previewText(th));
}
