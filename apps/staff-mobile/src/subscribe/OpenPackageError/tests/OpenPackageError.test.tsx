import { fireEvent, render, screen } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { OpenPackageError } from '@/subscribe/OpenPackageError';

const ID = '5b000000-0000-4000-8000-000000000001';

test('409 duplicate_open_package: «already open» and a button that opens it', async () => {
  const onOpen = jest.fn();
  const error = new ApiError(409, {
    code: 'duplicate_open_package',
    message: 'duplicate_open_package',
    id: ID,
  });
  await render(<OpenPackageError error={error} text="x" onOpen={onOpen} />);
  expect(screen.getByText(t.openPackage.duplicate)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.openPackage.open }));
  expect(onOpen).toHaveBeenCalledWith(ID);
});

test('any other failure: the screen’s own text, no button', async () => {
  await render(
    <OpenPackageError
      error={new ApiError(400, { code: 'x' })}
      text="تعذّر الحفظ"
      onOpen={jest.fn()}
    />,
  );
  expect(screen.getByText('تعذّر الحفظ')).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
});
