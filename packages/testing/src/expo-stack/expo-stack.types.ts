export type PageOptions = Readonly<Record<string, unknown>>;

interface StackProps<Node> {
  screenOptions?: PageOptions;
  children?: Node;
}

interface ScreenProps {
  name: string;
  options?: PageOptions;
}

interface StackFake {
  <Node>(props: StackProps<Node>): Node | undefined;
  Protected: <Node>(props: StackProps<Node>) => Node | undefined;
  Screen: (props: ScreenProps) => null;
}

export interface RecordedStack {
  Stack: StackFake;
  /** What each page drawn so far ended up with, by its name. */
  pages: Readonly<Record<string, PageOptions>>;
}
