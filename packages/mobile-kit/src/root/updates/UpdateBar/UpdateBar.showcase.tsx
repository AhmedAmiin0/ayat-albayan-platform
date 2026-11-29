import { View } from 'react-native';
import { space } from '../../../theme';
import { UpdateBarCard } from './UpdateBarCard';

const DIRS = ['rtl', 'ltr'] as const;

/**
 * The bar's card as it shows once an update is ready, in the app direction and in LTR. The theme
 * picks light or dark; nothing animates, so Reduce Motion needs no variant; the action is a kit
 * Button of at least 44 pt.
 */
export function UpdateBarShowcase() {
  return (
    <View style={{ gap: space[3], padding: space[4] }}>
      {DIRS.map((dir) => (
        <View key={dir} testID={`showcase-${dir}`} style={{ direction: dir }}>
          <UpdateBarCard onRestart={() => undefined} />
        </View>
      ))}
    </View>
  );
}
