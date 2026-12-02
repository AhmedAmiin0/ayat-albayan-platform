import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ScreenProps } from './Screen.types';
import { useScreen } from './use-screen';

export { FullScreenProvider } from './full-screen';

/** Put a FlatList last with flex 1; `scroll` for plain-row screens so the last row shows. */
export function Screen({ children, scroll, ...layout }: ScreenProps) {
  const { background, edges, scrollContent, body } = useScreen(layout);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: background }} edges={edges}>
      {scroll === true ? (
        <ScrollView
          testID="screen-scroll"
          style={{ flex: 1 }}
          contentContainerStyle={scrollContent}
        >
          {children}
        </ScrollView>
      ) : (
        <View testID="screen-body" style={body}>
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}
