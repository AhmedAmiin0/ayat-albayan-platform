import { focusManager, type QueryClient, type QueryKey } from '@tanstack/react-query';
import { act } from '@testing-library/react-native';

/** The person leaves the app and comes back once `queryKey` is old: it is read again. */
export const awayAndBack = (client: QueryClient, queryKey: QueryKey) =>
  act(async () => {
    focusManager.setFocused(false);
    await client.invalidateQueries({ queryKey, refetchType: 'none' });
    focusManager.setFocused(true);
  });
