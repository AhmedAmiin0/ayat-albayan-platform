import type { ChannelAttachmentView } from '@ab/shared';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { PdfBubble } from '../PdfBubble';

const URL = 'https://files.example.org/plan.pdf';
const file = (name: string): ChannelAttachmentView => ({
  ...{ mime: 'application/pdf', size: 245_760, name, duration_ms: null, url: URL },
});
const openUrl = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
const kb240 = `${t.inbox.pdf.type} · ${t.inbox.pdf.kb.replace('{n}', '240')}`;

beforeEach(() => openUrl.mockClear());

test('the file shows its name and size; a tap opens it in the phone', async () => {
  await render(<PdfBubble file={file('Plan')} url={URL} />);
  expect(screen.getByText('Plan')).toBeTruthy();
  expect(screen.getByText(kb240)).toBeTruthy();
  await fireEvent.press(screen.getByTestId('channel-pdf'));
  expect(openUrl).toHaveBeenCalledWith(URL);
});

test('a file without a name is called untitled, also to a screen reader', async () => {
  await render(<PdfBubble file={file('')} url={URL} />);
  const label = `${t.inbox.pdf.open.replace('{name}', t.inbox.pdf.untitled)} · ${kb240}`;
  expect(screen.getByTestId('channel-pdf').props.accessibilityLabel).toBe(label);
});

test('a long press opens the message menu', async () => {
  const onLongPress = jest.fn();
  await render(<PdfBubble file={file('Plan')} url={URL} onLongPress={onLongPress} />);
  await fireEvent(screen.getByTestId('channel-pdf'), 'longPress');
  expect(onLongPress).toHaveBeenCalledTimes(1);
  expect(openUrl).not.toHaveBeenCalled();
});
