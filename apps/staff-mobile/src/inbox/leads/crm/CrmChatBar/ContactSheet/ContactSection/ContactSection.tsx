import { View } from 'react-native';
import { AppText, space, type, useTheme } from '@ab/mobile-kit';
import type { ContactSectionProps } from './ContactSection.types';

/** One titled part of the contact sheet: its lines, or a word when it has none. */
export function ContactSection({ title, empty, lines, children }: ContactSectionProps) {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[1] }}>
      <AppText accessibilityRole="header" style={{ fontFamily: type.ui[600], color: color.ink }}>
        {title}
      </AppText>
      {children}
      {lines.map((line) => (
        <AppText key={line.key} style={{ fontSize: type.size.sm, color: color.ink2 }}>
          {line.text}
        </AppText>
      ))}
      {lines.length === 0 && !children ? (
        <AppText style={{ fontSize: type.size.sm, color: color.ink3 }}>{empty}</AppText>
      ) : null}
    </View>
  );
}
