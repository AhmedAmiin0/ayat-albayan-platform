import { render, screen } from '@testing-library/react-native';
import { t } from '../../../lib/i18n/i18n';
import { LivePill } from './LivePill';
import { LivePillShowcase } from './LivePill.showcase';

test('says «live lesson» in words; another word where a screen needs one', async () => {
  await render(<LivePill />);
  expect(screen.getByText(t.lessonLive.pill)).toBeOnTheScreen();
  await render(<LivePill label="مباشر" />);
  expect(screen.getByText('مباشر')).toBeOnTheScreen();
});

test('the showcase draws it beside a name, with an LTR row', async () => {
  await render(<LivePillShowcase />);
  expect(screen.getAllByText(t.lessonLive.pill)).toHaveLength(2);
  expect(screen.getByTestId('showcase-ltr')).toHaveStyle({ direction: 'ltr' });
});
