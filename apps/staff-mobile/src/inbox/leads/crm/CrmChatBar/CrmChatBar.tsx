import { View } from 'react-native';
import { AppText, ErrorLine, space, StatusChip, type, useTheme } from '@ab/mobile-kit';
import { PreviewBanner } from '@/inbox/leads/crm/PreviewBanner';
import { AssignSheet } from './AssignSheet';
import { CrmChatActions } from './CrmChatActions';
import type { CrmChatBarProps } from './CrmChatBar.types';
import { ContactSheet } from './ContactSheet';
import { SnoozeSheet } from './SnoozeSheet';
import { useCrmChatBar } from './use-crm-chat-bar';

/** InboxPhoneChat board: status, owner, who else has it open, and the chat's own actions. */
export function CrmChatBar(props: CrmChatBarProps) {
  const { color } = useTheme();
  const bar = useCrmChatBar(props);
  if (bar.view === null) return null;
  return (
    <View testID="crm-chat-bar" style={{ gap: space[1], paddingHorizontal: space[4] }}>
      <PreviewBanner as={bar.as} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] }}>
        <StatusChip {...bar.view.status} size="sm" />
        {[bar.view.assigned, bar.view.owner].map((line) =>
          line === null ? null : (
            <AppText key={line} style={{ fontSize: type.size.sm, color: color.ink2 }}>
              {line}
            </AppText>
          ),
        )}
      </View>
      {bar.view.viewing === null ? null : (
        <AppText
          accessibilityLiveRegion="polite"
          style={{ fontSize: type.size.sm, color: color.lapis }}
        >
          {bar.view.viewing}
        </AppText>
      )}
      <CrmChatActions
        may={bar.view.actions}
        onClaim={bar.writes.claim}
        onClose={bar.writes.close}
        onReopen={bar.writes.reopen}
        onSheet={bar.show}
      />
      {bar.writes.error === null ? null : <ErrorLine message={bar.writes.error} />}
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
    </View>
  );
}
