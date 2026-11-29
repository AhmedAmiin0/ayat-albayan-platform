import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { Section } from '../../../surface/Section';
import type { LanguageFrameProps } from './LanguageFrame.types';

/** Signed out: a plain stack; signed in: the titled language section. */
export function LanguageFrame({ compact, children }: LanguageFrameProps) {
  return compact ? (
    <View style={{ gap: 8 }}>{children}</View>
  ) : (
    <Section title={t.language.label}>{children}</Section>
  );
}
