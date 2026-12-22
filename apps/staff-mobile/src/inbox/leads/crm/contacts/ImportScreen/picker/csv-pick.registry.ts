import { expoCsvPicker } from './csv-pick.expo.adapter';
import type { CsvPicker } from './csv-pick.port';

/** The one CSV picker of the import wizard. */
export const csvPicker: CsvPicker = expoCsvPicker;
