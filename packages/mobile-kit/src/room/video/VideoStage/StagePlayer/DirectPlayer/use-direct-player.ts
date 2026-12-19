import { useExpoPlayer } from '../../../use-expo-player';
import type { DirectPlayerProps } from './DirectPlayer.types';

export function useDirectPlayer(props: DirectPlayerProps) {
  return { player: useExpoPlayer(props) };
}
