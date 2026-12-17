import { View } from 'react-native';
import { AppText, Section, space, type, useTheme } from '@ab/mobile-kit';
import { priceLines } from './version-prices.helpers';
import type { VersionPricesProps } from './VersionPrices.types';

/** A version's prices, read only: a published version is never edited. */
export function VersionPrices({ version }: VersionPricesProps) {
  const { color } = useTheme();
  const { title, groups } = priceLines(version);
  const name = { fontFamily: type.ui[600], fontSize: type.size.sm, color: color.ink };
  const cell = { fontFamily: type.ui[400], fontSize: type.size.sm, color: color.ink2 };
  return (
    <View style={{ padding: space[4] }}>
      <Section title={title}>
        {groups.map((g) => (
          <View key={g.key} style={{ gap: space[1] }}>
            <AppText style={name}>{`${g.name} · ${g.sessions}`}</AppText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space[4] }}>
              {g.cells.map((c) => (
                <AppText key={c.key} style={cell}>
                  {c.text}
                </AppText>
              ))}
            </View>
          </View>
        ))}
      </Section>
    </View>
  );
}
