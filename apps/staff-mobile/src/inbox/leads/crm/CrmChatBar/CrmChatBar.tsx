import { View } from 'react-native';
import { AppText, ErrorLine, space, type, useTheme } from '@ab/mobile-kit';
import { PreviewBanner } from '@/inbox/leads/crm/PreviewBanner';
import { ActionsSheet } from './ActionsSheet';
import { AssignSheet } from './AssignSheet';
import { BarRow } from './BarRow';
import type { CrmChatBarProps } from './CrmChatBar.types';
import { ContactSheet } from './ContactSheet';
import { SnoozeSheet } from './SnoozeSheet';
import { useCrmChatBar } from './use-crm-chat-bar';

/**
 * The chat's CRM side in one row: status, owner and its writes. The sheets sit beside the bar's
 * view, not in it, so an open or settling native sheet can never add to the bar's height.
 */
export function CrmChatBar(props: CrmChatBarProps) {
  const { color } = useTheme();
  const bar = useCrmChatBar(props);
  if (bar.view === null) return null;
  return (
    <>
      <View testID="crm-chat-bar" style={{ gap: space[1], flexGrow: 0, flexShrink: 0 }}>
        <PreviewBanner as={bar.as} />
        <BarRow
          status={bar.view.status}
          owner={bar.view.owner}
          primary={bar.primary}
          more={bar.items.length > 0}
          busy={bar.writes.busy}
          onSheet={bar.show}
        />
        {bar.view.viewing === null ? null : (
          <AppText
            accessibilityLiveRegion="polite"
            numberOfLines={1}
            style={{ fontSize: type.size.xs, color: color.lapis }}
          >
            {bar.view.viewing}
          </AppText>
        )}
        {bar.writes.error === null ? null : <ErrorLine message={bar.writes.error} />}
      </View>
      <ActionsSheet
        open={bar.sheet === 'actions'}
        owner={bar.view.owner}
        items={bar.items}
        onClose={bar.hide}
      />
      <AssignSheet
        open={bar.sheet === 'assign'}
        assignee={bar.view.state.assignee}
        onPick={bar.pickAssignee}
        onClose={bar.hide}
      />
      <SnoozeSheet open={bar.sheet === 'snooze'} onPick={bar.pickSnooze} onClose={bar.hide} />
      <ContactSheet
        open={bar.sheet === 'contact'}
        thread={props.thread}
        id={bar.id}
        lessons={props.lessons}
        onClose={bar.hide}
      />
    </>
  );
}
