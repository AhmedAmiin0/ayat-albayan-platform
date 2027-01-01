import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { z } from 'zod';
import { space } from '../../../../theme';
import { GROWING_PAD } from '../../../../ui/form/Field/GrowingField/growing-box';
import { GROWING_TEXT, growingLines } from '../../../../ui/form/Field/GrowingField/growing-lines';
import { FullScreenEditor } from '../FullScreenEditor';
import { label } from './composer.testing';

const metrics = {
  frame: { x: 0, y: 0, width: 360, height: 800 },
  insets: { top: 40, bottom: 24, left: 0, right: 0 },
};

async function open() {
  const text = { value: 'سطر', onChangeText: jest.fn(), label };
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <FullScreenEditor
        visible
        title="رد"
        text={text}
        send={{ disabled: false, onSend: jest.fn() }}
        onClose={jest.fn()}
      />
    </SafeAreaProvider>,
  );
}

test('the editor rides the keyboard, so send stays above it', async () => {
  await open();
  const frame = screen.getByTestId('full-editor-keyboard');
  expect(within(frame).getByTestId('full-editor')).toBeTruthy();
});

/** The native field's line cap (its lineLimit), which the field takes from `maxHeight`. */
const maxLines = (): number => {
  const modifiers: unknown = screen.getByLabelText(label).props.modifiers;
  return (
    z
      .array(z.object({ $type: z.string(), params: z.unknown() }))
      .parse(modifiers)
      .map((m) => z.object({ max: z.number() }).safeParse(m.params).data?.max)
      .find((max) => max !== undefined) ?? 0
  );
};

test('the field grows only to the body left above the keyboard, so the caret line stays seen', async () => {
  await open();
  const full = maxLines();
  const layout = { x: 0, y: 0, width: 360, height: 300 };
  await fireEvent(screen.getByTestId('full-editor-body'), 'layout', { nativeEvent: { layout } });
  expect(maxLines()).toBeLessThan(full);
  expect(maxLines()).toBe(
    growingLines({
      maxHeight: 300 - 2 * space[2],
      lineHeight: GROWING_TEXT.lg.lineHeight,
      pad: 2 * GROWING_PAD.y,
    }),
  );
});
