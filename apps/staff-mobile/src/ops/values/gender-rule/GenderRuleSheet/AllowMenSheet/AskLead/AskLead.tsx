import { View } from 'react-native';
import { AppText, IconLine, shape, space, t, type, useTheme } from '@ab/mobile-kit';
import { TWO_PEOPLE } from './ask-lead.helpers';

/** Two people as the question's sign, beside its first sentence. */
export function AskLead() {
  const { color } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
      <View
        testID="two-people"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          width: shape.control.default,
          height: shape.control.default,
          borderRadius: shape.radius.pill,
          backgroundColor: color.okSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <IconLine color={color.ok} d={TWO_PEOPLE} />
      </View>
      <AppText
        style={{
          flex: 1,
          fontFamily: type.ui[500],
          fontSize: type.size.body,
          lineHeight: type.lineHeight(type.size.body),
          color: color.ink,
        }}
      >
        {t.genderRule.askLead}
      </AppText>
    </View>
  );
}
