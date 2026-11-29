import { View } from 'react-native';
import { space } from '../../../theme';
import type { UpdatesPort } from '../updates.port';
import { BuildInfo } from './BuildInfo';

const ID = '9f3c2a17-aaaa-4bbb-8ccc-1234567890ab';
const port = (updateId: string | null): UpdatesPort => ({
  fetchIfAvailable: () => Promise.resolve('none'),
  reload: () => Promise.resolve(),
  running: () => ({
    version: '0.8.0',
    buildNumber: '7',
    updateId,
    createdAt: updateId ? new Date('2026-11-28T09:30:00Z') : null,
  }),
});

const CASES = [
  { key: 'ota-rtl', updateId: ID, dir: 'rtl' },
  { key: 'embedded-rtl', updateId: null, dir: 'rtl' },
  { key: 'ota-ltr', updateId: ID, dir: 'ltr' },
] as const;

/** An OTA update and the embedded bundle, in both directions; light or dark follows the device. */
export function BuildInfoShowcase() {
  return (
    <View style={{ gap: space[3], padding: space[4] }}>
      {CASES.map(({ key, updateId, dir }) => (
        <View key={key} testID={`showcase-${key}`} style={{ direction: dir }}>
          <BuildInfo port={port(updateId)} />
        </View>
      ))}
    </View>
  );
}
