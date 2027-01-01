export interface BookPagerProps {
  /** The page's place in the book, read aloud when it changes. */
  where: string;
  /** The teacher turns the page for everyone; anyone else only follows. */
  turns: boolean;
  atFirst: boolean;
  atLast: boolean;
  prev: () => void;
  next: () => void;
}
