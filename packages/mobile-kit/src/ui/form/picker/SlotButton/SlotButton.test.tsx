import { fireEvent, render, screen } from '@testing-library/react-native';
import { SlotButton } from './SlotButton';

// A Cairo viewer and a Riyadh student: one hour apart in winter (docs/34).
const WINTER = '2026-11-05T15:00:00.000Z';
const CAIRO = { tz: 'Africa/Cairo', cycle: '24' } as const;

test('a radio by default: the viewer time, the student clock under it, picked by its start', async () => {
  const onPick = jest.fn();
  await render(
    <SlotButton
      startsAt={WINTER}
      tz="Asia/Riyadh"
      viewer={CAIRO}
      selected={false}
      onPick={onPick}
    />,
  );
  const slot = screen.getByRole('radio');
  expect(slot.props.accessibilityState).toMatchObject({ checked: false });
  expect(screen.getByText('17:00')).toBeTruthy();
  expect(screen.getByText('18:00 بتوقيت الرياض')).toBeTruthy();
  await fireEvent.press(slot);
  expect(onPick).toHaveBeenCalledWith(WINTER);
});

test('the same zone shows one time; a selected checkbox is checked', async () => {
  await render(
    <SlotButton
      startsAt={WINTER}
      tz="Africa/Cairo"
      viewer={CAIRO}
      selected
      role="checkbox"
      onPick={jest.fn()}
    />,
  );
  const slot = screen.getByRole('checkbox', { name: '17:00' });
  expect(slot.props.accessibilityState).toMatchObject({ checked: true });
  expect(screen.queryByText(/بتوقيت/)).toBeNull();
});

test('a plain button carries no checked state', async () => {
  await render(
    <SlotButton
      startsAt={WINTER}
      tz="Africa/Cairo"
      viewer={CAIRO}
      selected={false}
      role="button"
      onPick={jest.fn()}
    />,
  );
  expect(screen.getByRole('button', { name: '17:00' }).props.accessibilityState).toEqual({});
});
