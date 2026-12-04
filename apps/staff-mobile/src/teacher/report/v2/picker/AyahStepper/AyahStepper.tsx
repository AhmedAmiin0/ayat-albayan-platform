import { View } from 'react-native';
import { t, shape, type, useTheme, AppText } from '@ab/mobile-kit';
import { AyahInput } from './AyahInput';
import type { AyahStepperProps } from './AyahStepper.types';
import { Step } from './Step';
import { useAyahStepper } from './use-ayah-stepper';

/** − n +: one end of the ayah range; the number can also be typed (a long surah). */
export function AyahStepper(props: AyahStepperProps) {
  const { color } = useTheme();
  const { label, disabled, text, typeText, commit, dec, inc } = useAyahStepper(props);
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <AppText style={{ fontFamily: type.ui[600], fontSize: type.size.xs, color: color.ink2 }}>
        {label}
      </AppText>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          minHeight: shape.control.comfort,
          paddingHorizontal: 4,
          borderWidth: 1,
          borderColor: color.ruleInput,
          borderRadius: shape.radius.md,
        }}
      >
        <Step
          sign="−"
          label={t.reports.v2.picker.dec}
          field={label}
          onPress={dec}
          disabled={disabled}
        />
        <AyahInput
          label={label}
          text={text}
          disabled={disabled}
          onChangeText={typeText}
          onEndEditing={commit}
        />
        <Step
          sign="+"
          label={t.reports.v2.picker.inc}
          field={label}
          onPress={inc}
          disabled={disabled}
        />
      </View>
    </View>
  );
}
