import type { TextStyle } from 'react-native';

export interface PdfCaptionProps {
  name: string;
  /** Page count and size, or «PDF» until page 1 tells them. */
  meta: string;
  metaStyle: TextStyle;
}
