import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, Button } from '../../../../ui';
import { space, type, useTheme } from '../../../../theme';
import type { AskRowProps } from './AskRow.types';

const P = t.classroom.phoneShare;

/** One screen request by name, with «سماح» and «ليس الآن». */
export function AskRow({ person, grants }: AskRowProps) {
  const { color } = useTheme();
  const asks = P.asks.replace('{name}', person.name);
  return (
    <View testID={`share-ask-${person.identity}`} style={{ gap: space[2] }}>
      <AppText
        style={{
          fontFamily: type.ui[500],
          fontSize: type.size.sm,
          lineHeight: type.lineHeight(type.size.sm),
          color: color.ink,
        }}
      >
        {asks}
      </AppText>
      <View style={{ flexDirection: 'row', gap: space[2] }}>
        <View style={{ flex: 1 }}>
          <Button
            label={P.allow}
            accessibilityLabel={`${P.allow}: ${asks}`}
            onPress={() => grants.allow(person.identity)}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Button
            variant="secondary"
            label={P.notNow}
            accessibilityLabel={`${P.notNow}: ${asks}`}
            onPress={() => grants.notNow(person.identity)}
          />
        </View>
      </View>
    </View>
  );
}
