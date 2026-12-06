import { View } from 'react-native';
import { space } from '../../../../theme';
import { AppText } from '../../../primitives/AppText';
import { Ltr } from '../../../primitives/Ltr';
import type { TitleLineProps } from './TitleLine.types';

/** The name on one line («…» when long) with the LTR meta beside it. */
export function TitleLine({ title, meta, look }: TitleLineProps) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
      <AppText numberOfLines={1} style={look.title}>
        {title}
      </AppText>
      {meta ? <Ltr style={look.meta}>{meta}</Ltr> : null}
    </View>
  );
}
