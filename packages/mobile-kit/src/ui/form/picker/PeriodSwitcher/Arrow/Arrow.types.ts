export interface ArrowProps {
  label: string;
  to: 'prev' | 'next';
  onPress: () => void;
  disabled?: boolean;
}
