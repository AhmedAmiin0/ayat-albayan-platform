import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { space, useTheme } from '../../../theme';
import { Button } from '../../primitives/Button';
import { ButtonRow } from './ButtonRow';

const noop = () => undefined;

/**
 * A pair, three peers, a lone button and an LTR pair, in the current scheme (flip the device to
 * dark). Each Button keeps its own 44 pt target and role; at a large font scale a row whose labels
 * no longer fit stacks full width. The row has no motion.
 */
export function ButtonRowShowcase() {
  const { color } = useTheme();
  const c = t.common;
  return (
    <View style={{ gap: space[4], padding: space[4], backgroundColor: color.margin }}>
      <ButtonRow>
        <Button variant="primary" label={c.save} onPress={noop} />
        <Button variant="secondary" label={c.cancel} onPress={noop} />
      </ButtonRow>
      <ButtonRow>
        <Button variant="primary" label={c.save} onPress={noop} />
        <Button variant="secondary" label={c.edit} onPress={noop} />
        <Button variant="danger" label={c.delete} onPress={noop} />
      </ButtonRow>
      <ButtonRow>
        <Button variant="primary" label={c.save} onPress={noop} />
      </ButtonRow>
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <ButtonRow>
          <Button variant="primary" label={c.save} onPress={noop} />
          <Button variant="secondary" label={c.cancel} onPress={noop} />
        </ButtonRow>
      </View>
    </View>
  );
}
