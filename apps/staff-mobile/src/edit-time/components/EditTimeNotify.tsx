import { Switch, View } from 'react-native';
import { t, shape, type, useTheme, AppText } from '@ab/mobile-kit';

interface EditTimeNotifyProps {
  notify: boolean;
  onNotify: (notify: boolean) => void;
}

export function EditTimeNotify({ notify, onNotify }: EditTimeNotifyProps) {
  const { color } = useTheme();
  const label = {
    fontFamily: type.ui[500],
    fontSize: type.size.sm,
    lineHeight: type.lineHeight(type.size.sm),
    flex: 1,
    color: color.ink,
  };
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minHeight: shape.control.touch,
      }}
    >
      <Switch
        value={notify}
        onValueChange={onNotify}
        accessibilityLabel={t.editTime.notify}
        trackColor={{ true: color.lapis, false: color.ruleInput }}
      />
      <AppText style={label}>{t.editTime.notify}</AppText>
    </View>
  );
}
