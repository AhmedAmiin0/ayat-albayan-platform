import type { TextStyle } from 'react-native';

/** A row's header turned into a link: what a tap opens, and what the reader says for it. */
export interface TitleLink {
  onPress: () => void;
  label: string;
}

export interface ListRowTitleProps {
  title: string;
  meta?: string;
  metaStrong?: boolean;
  /** The title becomes the row's header (lg, bold) and a link of its own, 44pt with its slop. */
  link?: TitleLink;
}

export interface ListRowTitleLook {
  linked: boolean;
  metaStrong: boolean;
}

export interface ListRowTitleView {
  title: TextStyle;
  meta: TextStyle;
  /** Vertical hit slop that grows the linked header's line to the 44 pt target. */
  slop: number;
}
