import { render, screen } from '@testing-library/react-native';
import { Button } from '../Button';

/** Android keeps a computed content description after busy ends, so the label is always given. */
test('the label is the spoken name, busy or idle, and busy is only a state', async () => {
  const view = await render(<Button label="رفع كتاب" busy onPress={jest.fn()} />);
  const busy = screen.getByRole('button');
  expect(busy.props.accessibilityLabel).toBe('رفع كتاب');
  expect(busy.props.accessibilityState).toEqual({ disabled: true, busy: true });
  await view.rerender(<Button label="رفع كتاب" onPress={jest.fn()} />);
  const idle = screen.getByRole('button');
  expect(idle.props.accessibilityLabel).toBe('رفع كتاب');
  expect(idle.props.accessibilityState).toEqual({ disabled: false, busy: false });
});

test('a given spoken name still wins over the label', async () => {
  await render(<Button label="إلغاء" accessibilityLabel="إلغاء — طالب" onPress={jest.fn()} />);
  expect(screen.getByRole('button').props.accessibilityLabel).toBe('إلغاء — طالب');
});

test('a button that shows and hides more says whether it is open', async () => {
  const view = await render(<Button label="المزيد" expanded={false} onPress={jest.fn()} />);
  expect(screen.getByRole('button').props.accessibilityState).toMatchObject({ expanded: false });
  await view.rerender(<Button label="المزيد" expanded onPress={jest.fn()} />);
  expect(screen.getByRole('button').props.accessibilityState).toMatchObject({ expanded: true });
});
