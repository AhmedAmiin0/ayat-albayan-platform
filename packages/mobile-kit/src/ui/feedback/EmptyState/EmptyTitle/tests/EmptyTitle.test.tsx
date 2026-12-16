import { render, screen } from '@testing-library/react-native';
import { EmptyTitle } from '../EmptyTitle';

describe('EmptyTitle', () => {
  it('reads as a header with its text', async () => {
    await render(<EmptyTitle>لا يوجد شيء</EmptyTitle>);
    expect(screen.getByRole('header')).toHaveTextContent('لا يوجد شيء');
  });
});
