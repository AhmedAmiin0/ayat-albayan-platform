import { t } from '../../../../lib/i18n/i18n';
import { useTheme } from '../../../../theme';
import { CameraOffIcon, IconButton, MicOffIcon } from '../../../../ui';
import { RemoveIcon } from '../../../live/room-icons';
import { actionOf } from './host-actions.helpers';
import type { HostActionsProps } from './HostActions.types';

/** Named as on the web. */
export function HostActions({ person, panel }: HostActionsProps) {
  const { color } = useTheme();
  const M = t.classroom.mute;
  return (
    <>
      {panel.canMute(person, 'microphone') ? (
        <IconButton
          label={actionOf(M.micOf, person.name)}
          onPress={() => panel.mute(person, 'microphone')}
        >
          <MicOffIcon color={color.ink} />
        </IconButton>
      ) : null}
      {panel.canMute(person, 'camera') ? (
        <IconButton
          label={actionOf(M.camOf, person.name)}
          onPress={() => panel.mute(person, 'camera')}
        >
          <CameraOffIcon color={color.ink} />
        </IconButton>
      ) : null}
      {panel.canKick(person) ? (
        <IconButton
          label={actionOf(t.classroom.kick.actionOf, person.name)}
          onPress={() => panel.askKick(person)}
        >
          <RemoveIcon color={color.bad} />
        </IconButton>
      ) : null}
    </>
  );
}
