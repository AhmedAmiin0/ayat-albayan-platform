import { BackButton, Screen, ScreenHeader, space } from '@ab/mobile-kit';
import { RefreshControl, ScrollView } from 'react-native';
import type { RefreshPageProps } from './RefreshPage.types';

/** A page reached from a list: its title with a way back, over a body that a pull reads again. */
export function RefreshPage(props: RefreshPageProps) {
  const { title, subtitle, onBack, refreshing, onRefresh, children } = props;
  return (
    <Screen>
      <ScreenHeader
        size="h2"
        title={title}
        {...(subtitle === undefined ? {} : { subtitle })}
        leading={<BackButton onPress={onBack} />}
      />
      <ScrollView
        testID="refresh-page"
        style={{ flex: 1, marginHorizontal: -space[4] }}
        contentContainerStyle={{
          gap: space[4],
          paddingHorizontal: space[4],
          paddingBottom: space[6],
        }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {children}
      </ScrollView>
    </Screen>
  );
}
