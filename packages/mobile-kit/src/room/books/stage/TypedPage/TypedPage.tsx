import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, Button } from '../../../../ui';
import { space } from '../../../../theme';
import type { TypedPageProps } from './TypedPage.types';
import { TypedVerse } from './TypedVerse';
import { useTypedPage } from './use-typed-page';

/** A typed book's page: chapter headings as section titles, each verse with its number. */
export function TypedPage(props: TypedPageProps) {
  const p = useTypedPage(props);
  return (
    <View testID="typed-page" accessibilityLabel={t.bookRoom.typed.stage} style={{ gap: space[4] }}>
      {p.loading ? <AppText style={p.note}>{t.bookRoom.typed.loading}</AppText> : null}
      {p.failed ? <AppText style={p.note}>{t.bookRoom.typed.failed}</AppText> : null}
      {p.failed ? <Button variant="secondary" label={t.bookRoom.retry} onPress={p.retry} /> : null}
      {p.items.map((item) =>
        item.k === 'heading' ? (
          <AppText key={`c${item.chapter}`} accessibilityRole="header" style={p.heading}>
            {item.title}
          </AppText>
        ) : (
          <TypedVerse
            key={`v${item.n}`}
            room={props.room}
            pen={props.pen}
            verse={item}
            look={{ text: p.text, number: p.small }}
          />
        ),
      )}
      {p.source ? (
        <View testID="typed-source" style={{ gap: space[1] }}>
          <AppText style={p.small}>{p.source.credit}</AppText>
          <AppText style={p.small}>{p.source.source}</AppText>
        </View>
      ) : null}
    </View>
  );
}
