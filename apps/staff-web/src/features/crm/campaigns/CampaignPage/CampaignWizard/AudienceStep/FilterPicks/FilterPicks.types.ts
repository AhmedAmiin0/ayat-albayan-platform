export interface FilterPicksProps {
  tags: readonly { id: string; name: string }[];
  anyOf: readonly string[];
  noneOf: readonly string[];
  onToggle: (list: 'tags_any' | 'tags_none', id: string) => void;
}
