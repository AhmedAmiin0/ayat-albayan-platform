import { fileSizeText } from '@ab/shared';
import { useSmallText } from '../../../chat-ui/bubble/use-small-text';
import { t } from '../../../lib/i18n/i18n';
import type { PdfBubbleProps } from './PdfBubble.types';

export function usePdfBubble({ file }: Pick<PdfBubbleProps, 'file'>) {
  const small = useSmallText('ink3');
  const name = file.name || t.inbox.pdf.untitled;
  const meta = `${t.inbox.pdf.type} · ${fileSizeText(file.size, t.inbox.pdf)}`;
  return { small, name, meta };
}
