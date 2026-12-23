/** A fresh guest link and whether the clipboard took it. */
export interface StudentLink {
  url: string;
  copied: boolean;
}

export interface CopiedLinkProps {
  link: StudentLink;
  /** The line on when the link opens, under the field. */
  windowNote?: boolean;
}
