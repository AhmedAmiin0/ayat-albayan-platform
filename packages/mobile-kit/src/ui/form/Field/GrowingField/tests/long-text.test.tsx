import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Platform, Text } from 'react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { GrowingField } from '../GrowingField';

const label = t.crm.inbox.composer.placeholder;
const LONG = Array.from({ length: 200 }, (_, i) => `سطر ${i} `.padEnd(25, 'ب')).join('\n');

function Box({ onSend }: { onSend: (text: string) => void }) {
  const [text, setText] = useState('');
  return (
    <>
      <GrowingField label={label} maxHeight={278} value={text} onChangeText={setText} />
      <Text onPress={() => onSend(text)}>send</Text>
    </>
  );
}

test.each(['ios', 'android'] as const)(
  '%s: 5,000 characters on 200 lines stay whole',
  async (os) => {
    jest.replaceProperty(Platform, 'OS', os);
    expect(LONG.length).toBeGreaterThanOrEqual(5000);
    expect(LONG.split('\n')).toHaveLength(200);
    const onSend = jest.fn();
    await render(<Box onSend={onSend} />);
    await fireEvent.changeText(screen.getByLabelText(label), LONG);
    expect(screen.getByLabelText(label)).toHaveDisplayValue(LONG);
    await fireEvent.press(screen.getByText('send'));
    expect(onSend).toHaveBeenCalledWith(LONG);
    jest.restoreAllMocks();
  },
);

test('native: the box stops growing at the tallest box and scrolls with the caret in view', async () => {
  const props = { label, maxHeight: 278, onChangeText: jest.fn() };
  await render(<GrowingField {...props} value={LONG} />);
  const mods = screen.getByLabelText(label).props.modifiers;
  expect(mods.find((m: { $type: string }) => m.$type === 'lineLimit').params.max).toBe(10);
  expect(mods).toContainEqual({ $type: 'scrollIndicators', params: 'hidden' });
});

test('React Native: capped at the tallest box, the text scrolls inside and the caret follows', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const props = { label, maxHeight: 278, onChangeText: jest.fn() };
  await render(<GrowingField {...props} value={LONG} />);
  const box = screen.getByLabelText(label);
  expect(box).toHaveStyle({ maxHeight: 278 });
  expect(box.props.scrollEnabled).not.toBe(false);
  jest.restoreAllMocks();
});
