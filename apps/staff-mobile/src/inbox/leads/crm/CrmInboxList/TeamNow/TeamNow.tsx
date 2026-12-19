import { View } from 'react-native';
import { AppText, FilterPills, space, t, type, useTheme } from '@ab/mobile-kit';
import type { TeamNowProps } from './TeamNow.types';
import { useTeamNow } from './use-team-now';

/** The admin's team-now strip: open chats and presence per person, and the oldest wait. */
export function TeamNow(props: TeamNowProps) {
  const { color } = useTheme();
  const team = useTeamNow(props);
  return (
    <View testID="team-now" style={{ gap: space[1] }}>
      <AppText
        accessibilityRole="header"
        style={{ paddingHorizontal: space[4], fontFamily: type.ui[700], color: color.ink2 }}
      >
        {team.heading}
      </AppText>
      <FilterPills
        items={team.pills}
        value={team.value}
        onChange={team.pick}
        accessibilityLabel={t.crm.inbox.screen.personFilter}
      />
    </View>
  );
}
