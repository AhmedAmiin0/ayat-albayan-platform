import { ScrollView, View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { Button, Notice, Sheet } from '../../../ui';
import { PersonRow } from '../PersonRow';
import type { ParticipantsPanelProps } from './ParticipantsPanel.types';
import { EndForAll } from './EndForAll';
import { KickConfirm } from './KickConfirm';
import { isGroup } from './participants-panel.helpers';

/** Host controls only; read-only for everyone else. */
export function ParticipantsPanel(props: ParticipantsPanelProps) {
  const { panel, onClose, presence, onBrowser, video, board } = props;
  const title = `${t.classroom.people} · ${panel.people.length}`;
  const group = isGroup(panel.people);
  return (
    <Sheet
      open={props.open}
      onClose={onClose}
      surface="page"
      label={title}
      title={title}
      testID="room-people"
      scroll={false}
    >
      {panel.notice ? <Notice message={panel.notice} /> : null}
      {panel.canMuteAll ? (
        <Button variant="secondary" label={t.classroom.mute.all} onPress={panel.muteAll} />
      ) : null}
      <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 12 }}>
        {panel.people.map((p) => (
          <PersonRow
            key={p.key}
            {...{ panel, presence, video, group }}
            person={p}
            bookPerm={props.bookPerm}
            board={board}
          />
        ))}
      </ScrollView>
      {props.ring ? <View testID="room-ring">{props.ring}</View> : null}
      <View style={{ gap: 8 }}>
        <KickConfirm panel={panel} />
        <EndForAll panel={panel} />
        {onBrowser ? (
          <Button variant="ghost" label={t.mobileRoom.openInBrowser} onPress={onBrowser} />
        ) : null}
      </View>
    </Sheet>
  );
}
