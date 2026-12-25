export interface PaceFieldsProps {
  perMinute: number;
  dayCap: number;
  onPace: (key: 'per_minute' | 'day_cap', raw: string) => void;
}
