import { stageToggleSamples } from '@ab/client-core/books/testing';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { View } from 'react-native';
import { space, useTheme } from '../../../../../theme';
import { SHOWCASE_PHONES } from '../../../testing/showcase-phones';
import { StageToggle } from './StageToggle';

const client = new QueryClient();
const STATES = Object.entries(stageToggleSamples());

/**
 * The four things the button does, on a 360 and a 390 pt phone in RTL and LTR, in the current
 * scheme (flip the device to dark). A button that does not fit goes to the next line whole.
 */
export function StageToggleShowcase() {
  const { color } = useTheme();
  return (
    <QueryClientProvider client={client}>
      <View style={{ gap: space[4], backgroundColor: color.cover }}>
        {SHOWCASE_PHONES.map(({ key, ...frame }) => (
          <View
            key={key}
            testID={key}
            style={{
              ...frame,
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: space[2],
              padding: space[3],
            }}
          >
            {STATES.map(([state, props]) => (
              <StageToggle key={state} {...props} />
            ))}
          </View>
        ))}
      </View>
    </QueryClientProvider>
  );
}
