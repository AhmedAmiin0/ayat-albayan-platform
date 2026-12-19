import { View } from 'react-native';
import {
  AppText,
  Button,
  CloseIcon,
  IconButton,
  shape,
  space,
  t,
  type,
  useTheme,
} from '@ab/mobile-kit';
import { useSelectBar } from './use-select-bar';

/** Over the chat while messages are picked: how many, copy and forward. */
export function SelectBar() {
  const { color } = useTheme();
  const bar = useSelectBar();
  return (
    <View
      testID="select-bar"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space[1],
        minHeight: shape.row.bar,
      }}
    >
      <IconButton label={t.crm.inbox.select.clear} onPress={bar.cancel}>
        <CloseIcon color={color.ink} />
      </IconButton>
      <AppText
        accessibilityLiveRegion="polite"
        style={{ flex: 1, fontFamily: type.ui[700], fontSize: type.size.lg, color: color.ink }}
      >
        {bar.count}
      </AppText>
      <Button variant="ghost" label={t.inbox.copy.action} onPress={bar.copy} />
      <Button variant="secondary" label={t.inbox.forward.action} onPress={bar.forward} />
    </View>
  );
}
