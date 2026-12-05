import { View } from 'react-native';
import { useTheme } from '../../../theme';
import { HeaderConnectingBar } from '../../connecting/HeaderConnectingBar';
import { AppText } from '../../primitives/AppText';
import { Mark } from '../../primitives/Mark';
import { HeaderLeading } from './HeaderLeading';
import { HeaderTitle } from './HeaderTitle';
import { ROW, SUBTITLE } from './screen-header.style';
import type { ScreenHeaderProps } from './ScreenHeader.types';

export function ScreenHeader({
  title,
  subtitle,
  count,
  trailing = <Mark size={28} />,
  leading,
  size = 'h1',
  titleRef,
  connecting = size === 'h1',
}: ScreenHeaderProps) {
  const { color } = useTheme();
  return (
    <View>
      <View style={ROW}>
        <HeaderLeading node={leading} />
        <HeaderTitle title={title} count={count} titleRef={titleRef} />
        {trailing}
      </View>
      {subtitle ? <AppText style={[SUBTITLE, { color: color.ink2 }]}>{subtitle}</AppText> : null}
      {connecting ? <HeaderConnectingBar /> : null}
    </View>
  );
}
