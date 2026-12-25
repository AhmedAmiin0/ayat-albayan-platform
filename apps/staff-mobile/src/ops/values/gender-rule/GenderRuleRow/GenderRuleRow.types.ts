export interface GenderRuleRowProps {
  /** The answer GET /settings holds, until the rule itself is read. */
  saved: boolean;
  onOpen: () => void;
}
