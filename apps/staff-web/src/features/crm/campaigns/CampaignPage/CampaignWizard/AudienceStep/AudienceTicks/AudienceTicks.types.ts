export interface AudienceTicksProps {
  families: boolean;
  neverWrote: boolean;
  onTick: (key: 'families' | 'never_wrote', on: boolean) => void;
}
