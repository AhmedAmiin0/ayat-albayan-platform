import { t } from '../../../../lib/i18n/i18n';
import { type, useTheme } from '../../../../theme';
import { AppText, CameraOffIcon, MicOffIcon } from '../../../../ui';
import type { StateIconsProps } from './StateIcons.types';

export function StateIcons({ person }: StateIconsProps) {
  const { color } = useTheme();
  return (
    <>
      {person.speaking ? (
        <AppText style={{ fontSize: type.size.xs, color: color.ok }}>
          {t.classroom.speaking}
        </AppText>
      ) : null}
      {person.micOn ? null : <MicOffIcon color={color.ink3} size={18} />}
      {person.camOn ? null : <CameraOffIcon color={color.ink3} size={18} />}
    </>
  );
}
