import {
  BackButton,
  Button,
  EmptyState,
  ErrorState,
  KeyboardScroll,
  Notice,
  Screen,
  ScreenHeader,
  SkeletonCard,
  space,
  t,
} from '@ab/mobile-kit';
import { NewVersionForm } from './NewVersionForm';
import { usePriceListsScreen } from './use-price-lists-screen';
import { VersionList } from './VersionList';

/** Admin prices: every published version; a version is never edited, a change is a new one. */
export function PriceListsScreen() {
  const s = usePriceListsScreen();
  return (
    <Screen>
      <ScreenHeader
        title={t.mobilePriceLists.title}
        subtitle={t.mobilePriceLists.subtitle}
        leading={<BackButton onPress={s.back} />}
      />
      <KeyboardScroll
        style={{ flex: 1 }}
        contentContainerStyle={{ gap: space[5], paddingBottom: space[6] }}
      >
        {s.loading ? <SkeletonCard /> : null}
        {s.failed ? <ErrorState onRetry={s.retry} /> : null}
        {s.notice === null ? null : <Notice message={s.notice} />}
        {s.form ? (
          <NewVersionForm current={s.form} onPublished={s.published} onCancel={s.cancelNew} />
        ) : null}
        {s.canStart ? (
          <Button variant="secondary" label={t.mobilePriceLists.newVersion} onPress={s.startNew} />
        ) : null}
        {s.empty ? <EmptyState title={t.mobilePriceLists.empty} /> : null}
        <VersionList versions={s.list} openId={s.openId} onToggle={s.toggle} />
      </KeyboardScroll>
    </Screen>
  );
}
