import { BackButton, Screen, ScreenHeader, space } from '@ab/mobile-kit';
import { RefreshControl, ScrollView } from 'react-native';
import type { RefreshPageProps } from './RefreshPage.types';
import { useRefreshPage } from './use-refresh-page';

/** A page reached from a list: its title with a way back, over a body that a pull reads again. */
export function RefreshPage(props: RefreshPageProps) {
  const { busy } = useRefreshPage(props);
  return (
    <Screen>
      <ScreenHeader
        size="h2"
        title={props.title}
        {...(props.subtitle === undefined ? {} : { subtitle: props.subtitle })}
        leading={<BackButton busy={busy} onPress={props.onBack} />}
      />
      <ScrollView
        ref={props.ref}
        testID="refresh-page"
        style={{ flex: 1, marginHorizontal: -space[4] }}
        contentContainerStyle={{
          gap: space[4],
          paddingHorizontal: space[4],
          paddingBottom: space[6],
        }}
        refreshControl={
          <RefreshControl refreshing={props.refreshing} onRefresh={props.onRefresh} />
        }
      >
        {props.children}
      </ScrollView>
    </Screen>
  );
}
