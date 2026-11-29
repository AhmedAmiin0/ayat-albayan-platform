import { useState } from 'react';
import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { space, type ThemeName } from '../../../theme';
import { ListRow } from '../../layout/ListRow';
import { InsetGroup } from '../Inset';
import { Section } from './Section';

function Block({ testID }: { testID: string }) {
  const [chosen, setChosen] = useState<ThemeName | null>(null);
  const mark = (name: ThemeName) => (chosen === name ? t.common.saved : undefined);
  return (
    <Section title={t.theme.label}>
      <InsetGroup testID={testID}>
        <ListRow title={t.theme.auto} subtitle={t.common.unset} />
        <ListRow
          title={t.theme.dark}
          subtitle={mark('dark')}
          accessibilityHint={t.common.more}
          onPress={() => setChosen('dark')}
        />
        <ListRow title={t.theme.light} meta="AB-0183" subtitle={mark('light')} />
      </InsetGroup>
    </Section>
  );
}

/**
 * The settings block every account screen uses: a section heading over one inset card of rows,
 * a plain row, a pressable row with its hint, and an LTR code, in the app direction and in LTR.
 * The theme picks light or dark; a press only dims the row, so reduced motion needs no variant.
 */
export function SectionShowcase() {
  return (
    <View style={{ gap: space[5], padding: space[4] }}>
      <Block testID="showcase-rtl" />
      <View testID="showcase-ltr-frame" style={{ direction: 'ltr' }}>
        <Block testID="showcase-ltr" />
      </View>
    </View>
  );
}
