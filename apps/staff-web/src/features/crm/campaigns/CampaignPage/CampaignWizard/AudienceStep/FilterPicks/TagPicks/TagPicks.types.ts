export interface TagPicksProps {
  legend: string;
  tags: readonly { id: string; name: string }[];
  picked: readonly string[];
  onToggle: (id: string) => void;
}
