import type { SubscriptionView } from '@ab/money';
import { View } from 'react-native';
import { t, type, useTheme, AppText, FilterPills, FormLabel } from '@ab/mobile-kit';
import { packageFrom, paidOf } from '@/core/lib/money/format';

interface PackagePickerProps {
  /** payablePackages: more than one only when an older package is still owed money. */
  packages: SubscriptionView[];
  value: SubscriptionView;
  /** While a save is on its way: its answer is about the package it was sent for. */
  disabled: boolean;
  onChange: (subscriptionId: string) => void;
}

export function PackagePicker({ packages, value, disabled, onChange }: PackagePickerProps) {
  const { color } = useTheme();
  const line = (weight: 500 | 600, ink: string) => ({
    fontFamily: type.ui[weight],
    fontSize: type.size.sm,
    lineHeight: type.lineHeight(type.size.sm),
    color: ink,
    fontVariant: ['tabular-nums' as const],
  });
  return (
    <View style={{ gap: 6 }}>
      <FormLabel>{t.payments.subscription}</FormLabel>
      {packages.length > 1 ? (
        <FilterPills
          role="radiogroup"
          accessibilityLabel={t.payments.mobile.chooseSubscription}
          items={packages.map((p) => ({ value: p.id, label: packageFrom(p), disabled }))}
          value={value.id}
          onChange={onChange}
        />
      ) : (
        <AppText style={line(600, color.ink)}>{packageFrom(value)}</AppText>
      )}
      <AppText style={line(500, color.ink2)}>{paidOf(value)}</AppText>
    </View>
  );
}
