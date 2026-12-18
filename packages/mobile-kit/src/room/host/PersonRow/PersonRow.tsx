import { isFamilySide } from '@ab/client-core/video';
import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { space, type, useTheme } from '../../../theme';
import { AppText, Avatar } from '../../../ui';
import { roleWord } from '../role-word';
import { HostActions } from './HostActions';
import type { PersonRowProps } from './PersonRow.types';
import { StateIcons } from './StateIcons';
import { VideoPermSwitch } from '../../video';

export function PersonRow({ person, panel, presence, video, group = false }: PersonRowProps) {
  const { color } = useTheme();
  const name = person.local ? `${person.name} (${t.classroom.you})` : person.name;
  const role = roleWord(person, presence);
  return (
    <View style={{ gap: space[1] }}>
      <View
        testID={`room-person-${person.identity}`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}
      >
        <Avatar name={person.name} size="sm" decorative />
        <View style={{ flex: 1 }}>
          <AppText numberOfLines={1} style={{ fontSize: type.size.sm, color: color.ink }}>
            {name}
          </AppText>
          {role ? (
            <AppText style={{ fontSize: type.size.xs, color: color.ink3 }}>{role}</AppText>
          ) : null}
        </View>
        <StateIcons person={person} />
        <HostActions person={person} panel={panel} />
      </View>
      {video && isFamilySide(person.role) ? <VideoPermSwitch room={video} group={group} /> : null}
    </View>
  );
}
