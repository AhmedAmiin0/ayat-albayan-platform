import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../theme';
import { updatesPort } from '../updates.registry';
import { useUpdateReady } from '../use-update-ready';
import type { UpdateBarProps } from './UpdateBar.types';

export function useUpdateBar({ port = updatesPort() }: UpdateBarProps) {
  const { ready, restart } = useUpdateReady(port);
  const { top } = useSafeAreaInsets();
  const { color } = useTheme();
  return { ready, inset: top, background: color.margin, onRestart: () => void restart() };
}
