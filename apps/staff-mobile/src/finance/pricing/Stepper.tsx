import { View } from 'react-native';
import { t, type, useTheme, AppText, Ltr, SquareButton } from '@ab/mobile-kit';
import { stepValue } from './step-value';

export interface StepperProps {
  /** The step's name (t.pricing.studentsLabel…); also the buttons' hint for screen readers. */
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  /** Size of one step (default 1): 15 for minutes. */
  step?: number;
  /** Go round past an edge (a clock: 23 → 0) instead of stopping there. */
  wrap?: boolean;
  format?: (value: number) => string;
  names?: { less: string; more: string };
}

interface StepButtonProps {
  glyph: '−' | '+';
  name: string;
  hint: string;
  disabled: boolean;
  onPress: () => void;
}

function StepButton({ glyph, name, hint, disabled, onPress }: StepButtonProps) {
  const { color } = useTheme();
  return (
    <SquareButton label={name} hint={hint} disabled={disabled} pressed="wash" onPress={onPress}>
      <AppText
        style={{
          fontFamily: type.ui[600],
          fontSize: type.size.lg,
          color: color.lapis,
          textAlign: 'center',
        }}
      >
        {glyph}
      </AppText>
    </SquareButton>
  );
}

const namesOf = (names: StepperProps['names']) => ({
  less: names?.less ?? t.pricing.decrease,
  more: names?.more ?? t.pricing.increase,
});

function stepperView({ value, min, max, ...o }: StepperProps) {
  const range = { min, max, step: o.step ?? 1, wrap: o.wrap === true };
  return {
    range,
    shown: o.format ? o.format(value) : String(value),
    names: namesOf(o.names),
    atMin: !range.wrap && value <= min,
    atMax: !range.wrap && value >= max,
  };
}

/** 44pt targets (docs/07 §4); clamps to [min, max] or wraps. Western digits, LTR island. */
export function Stepper(props: StepperProps) {
  const { color } = useTheme();
  const { label, value, onChange } = props;
  const { range, shown, names, atMin, atMax } = stepperView(props);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <StepButton
        glyph="−"
        name={names.less}
        hint={label}
        disabled={atMin}
        onPress={() => onChange(stepValue(value, -1, range))}
      />
      <Ltr
        accessibilityLabel={`${label}: ${shown}`}
        style={{
          minWidth: 32,
          textAlign: 'center',
          fontFamily: type.ui[600],
          fontSize: type.size.lg,
          lineHeight: type.lineHeight(type.size.lg),
          color: color.ink,
        }}
      >
        {shown}
      </Ltr>
      <StepButton
        glyph="+"
        name={names.more}
        hint={label}
        disabled={atMax}
        onPress={() => onChange(stepValue(value, 1, range))}
      />
    </View>
  );
}
