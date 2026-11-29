export interface TranslationFiltersProps {
  q: string;
  section: string;
  sections: readonly { key: string; label: string }[];
  onText: (q: string) => void;
  onSection: (section: string) => void;
}
