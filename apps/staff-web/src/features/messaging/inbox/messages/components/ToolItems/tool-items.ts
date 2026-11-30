import type { MessageView } from '@ab/shared';
import { t } from '@ab/web-kit';
import { mediaKind } from '@/features/messaging/inbox/format';
import type { ToolItem, ToolItemsProps } from './ToolItems.types';

/** Falls back to the file's kind when it has no name. */
const downloadLabel = (m: MessageView): string =>
  t.inbox.download.label.replace('{name}', m.media_name ?? t.inbox.media[mediaKind(m.media_mime)]);

function toolItems(props: Omit<ToolItemsProps, 'pick' | 'className'>): ToolItem[] {
  const { message: m, offers, tools, onForward } = props;
  return [
    {
      key: 'copy',
      shown: offers.copy,
      icon: 'copy',
      text: t.inbox.copy.action,
      label: t.inbox.copy.label,
      run: () => tools.copy(m),
    },
    {
      key: 'forward',
      shown: offers.forward,
      icon: 'forward',
      text: t.inbox.forward.action,
      run: () => onForward(m),
    },
    {
      key: 'download',
      shown: offers.download,
      icon: 'download',
      text: t.inbox.download.action,
      label: downloadLabel(m),
      run: () => tools.download(m),
    },
  ];
}

/** The tools this bubble offers, in menu order. */
export const shownTools = (props: Omit<ToolItemsProps, 'pick' | 'className'>): ToolItem[] =>
  toolItems(props).filter((tool) => tool.shown);
