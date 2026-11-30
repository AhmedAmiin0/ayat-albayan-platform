import { View } from 'react-native';
import { type, useTheme, AppText } from '@ab/mobile-kit';
import { useClockCycle } from '@/core/lib/clock';
import { deviceTimeZone } from '@/inbox/messages/hooks/message-text';
import { followUpLines } from '@/inbox/qualification/lib/follow-up-text';
import type { LeadProfile } from '@/inbox/qualification/lib/queries';

interface FollowUpLinesProps {
  lead: LeadProfile;
  total: number | undefined;
}

export function FollowUpLines({ lead, total }: FollowUpLinesProps) {
  const cycle = useClockCycle();
  const { color } = useTheme();
  return (
    <View
      style={{ borderStartWidth: 3, borderStartColor: color.goldSoft, paddingStart: 12, gap: 2 }}
    >
      {followUpLines(lead, total, { tz: deviceTimeZone(), cycle }).map((line) => (
        <AppText
          key={line}
          style={{
            fontFamily: type.ui[500],
            fontSize: type.size.sm,
            lineHeight: type.lineHeight(type.size.sm),
            color: color.ink2,
          }}
        >
          {line}
        </AppText>
      ))}
    </View>
  );
}
