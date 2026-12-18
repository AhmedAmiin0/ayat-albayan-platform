import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { space, useTheme } from '../../../../theme';
import { Note } from '../../../../ui/feedback/Note';
import { AppText } from '../../../../ui/primitives/AppText';
import { InsetGroup } from '../../../../ui/surface/Inset';
import { Section } from '../../../../ui/surface/Section';
import { MarkedPage } from '../MarkedPage';
import { bookPagesView } from './book-pages.helpers';
import type { BookPagesProps } from './BookPages.types';

/**
 * A lesson's marked book pages after it (docs/78 Part 1 «Later view»): each page with its rings
 * and bands, the legend, then one line per page of what the teacher marked.
 */
export function BookPages({ pages }: BookPagesProps) {
  const { color } = useTheme();
  const view = bookPagesView(pages);
  return (
    <View style={{ gap: space[4] }}>
      {view.map(({ key, page }) => (
        <MarkedPage key={key} page={page} />
      ))}
      <Note>{t.bookPages.legend}</Note>
      <Section title={t.bookPages.marked}>
        <InsetGroup>
          {view.map(({ key, line }) => (
            <AppText key={key} selectable style={{ padding: space[3], color: color.ink }}>
              {line}
            </AppText>
          ))}
        </InsetGroup>
      </Section>
    </View>
  );
}
