import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '../../../../lib/i18n/i18n';
import { ChatComposerShowcase } from '../ChatComposer.showcase';

const c = t.inbox.composer;

test('empty, hinted with two modes, recording and LTR; each a working composer', async () => {
  await render(<ChatComposerShowcase />);
  expect(screen.getAllByTestId('chat-composer')).toHaveLength(4);
  expect(screen.getAllByLabelText(t.crm.inbox.composer.placeholder)).toHaveLength(3);
  expect(screen.getByText(t.crm.inbox.window.chip.replace('{hours}', '21'))).toBeTruthy();
  expect(screen.getByText(c.voice.started)).toBeTruthy();
  expect(screen.getByTestId('composer-ltr')).toHaveStyle({ direction: 'ltr' });
  await fireEvent.press(screen.getByRole('tab', { name: c.modeTemplate }));
  expect(screen.getByRole('tab', { name: c.modeTemplate, selected: true })).toBeTruthy();
  const [emoji] = screen.getAllByRole('button', { name: c.emoji });
  if (emoji === undefined) throw new Error('no emoji button');
  await fireEvent.press(emoji);
  expect(screen.getAllByLabelText(t.crm.inbox.composer.placeholder)[0]).toHaveDisplayValue('🌹');
});
