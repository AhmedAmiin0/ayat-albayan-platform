import { AppText, Avatar, StatusChip, type, useTheme } from '@ab/mobile-kit';
import { ChatRow } from '@/inbox/threads-list/row';
import { UnreadCount } from '@/inbox/threads-list/UnreadCount';
import type { CrmRowProps } from './CrmRow.types';
import { useCrmRow } from './use-crm-row';

/** One gated chat: the last message, channel, owner, status and the viewer's own unread count. */
export function CrmRow(props: CrmRowProps) {
  const { color } = useTheme();
  const row = useCrmRow(props);
  return (
    <ChatRow
      leading={
        <Avatar
          name={props.row.display_name ?? ''}
          id={props.row.thread}
          size={row.compact ? 'md' : undefined}
          decorative
        />
      }
      title={row.title}
      titleLtr={row.phone}
      time={<AppText style={{ fontSize: type.size['2xs'], color: color.ink3 }}>{row.time}</AppText>}
      preview={
        row.preview === null ? null : (
          <AppText
            testID="crm-row-preview"
            numberOfLines={1}
            style={{ flex: 1, fontSize: type.size.sm, color: color.ink3 }}
          >
            {row.preview}
          </AppText>
        )
      }
      meta={
        row.meta === null ? null : (
          <AppText
            testID="crm-row-meta"
            numberOfLines={1}
            style={{ fontSize: type.size['2xs'], color: color.ink3 }}
          >
            {row.meta}
          </AppText>
        )
      }
      badge={
        <>
          <StatusChip {...row.status} size="sm" />
          {row.unread > 0 ? <UnreadCount n={row.unread} /> : null}
        </>
      }
      compact={row.compact}
      onPress={row.open}
    />
  );
}
