/** A file the family opens: its signed link, its type and the name shown or spoken. */
export interface OpenedFile {
  url: string;
  mime: string | null;
  title: string;
}
