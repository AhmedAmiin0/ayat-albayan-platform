import { View } from 'react-native';
import { AppText, FilterPills, space, t, type, useTheme } from '@ab/mobile-kit';
import type { TeamNowProps } from './TeamNow.types';
import { useTeamNow } from './use-team-now';

/** The admin's team-now section: the oldest wait, then open chats and presence per person. */
export function TeamNow(props: TeamNowProps) {
  const { color } = useTheme();
  const team = useTeamNow(props);
  return (
    <View testID="team-now" style={{ gap: space[1] }}>
      <AppText accessibilityRole="header" style={{ fontFamily: type.ui[700], color: color.ink }}>
        {t.crm.inbox.team.title}
      </AppText>
      {team.wait === null ? null : (
        <AppText style={{ fontSize: type.size.sm, color: color.ink2 }}>{team.wait}</AppText>
      )}
      <FilterPills
        items={team.pills}
        value={team.value}
        onChange={team.pick}
        accessibilityLabel={t.crm.inbox.screen.personFilter}
        wrap
      />
    </View>
  );
}
