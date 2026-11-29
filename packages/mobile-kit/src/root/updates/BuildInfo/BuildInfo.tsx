import { t } from '../../../lib/i18n/i18n';
import { type } from '../../../theme';
import { AppText } from '../../../ui/primitives/AppText';
import type { BuildInfoProps } from './BuildInfo.types';
import { useBuildInfo } from './use-build-info';

/** The version and the running update, as one block the person can select and copy for support. */
export function BuildInfo(props: BuildInfoProps) {
  const { lines, ink } = useBuildInfo(props);
  return (
    <AppText
      selectable
      testID="build-info"
      accessibilityLabel={`${t.mobile.build.title}. ${lines.join('. ')}`}
      style={{
        color: ink,
        fontSize: type.size['2xs'],
        lineHeight: type.lineHeight(type.size['2xs']),
      }}
    >
      {lines.join('\n')}
    </AppText>
  );
}
