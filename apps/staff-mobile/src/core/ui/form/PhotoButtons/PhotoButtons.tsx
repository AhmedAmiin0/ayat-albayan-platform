import { View } from 'react-native';
import { Button, ErrorLine, space } from '@ab/mobile-kit';
import { ButtonRow } from '@/core/ui/actions';
import type { PhotoButtonsProps } from './PhotoButtons.types';
import { usePhotoButtons } from './use-photo-buttons';

/** The camera, the gallery and the PDFs side by side (R-MOB-02). */
export function PhotoButtons(props: PhotoButtonsProps) {
  const v = usePhotoButtons(props);
  return (
    <View style={{ gap: space[2] }}>
      <ButtonRow>
        <Button variant="secondary" label={props.camera} onPress={v.pickCamera} />
        <Button variant="secondary" label={props.library} onPress={v.pickLibrary} />
        <Button variant="secondary" label={props.pdf} onPress={v.pickPdf} />
      </ButtonRow>
      {v.error ? <ErrorLine message={v.error} /> : null}
    </View>
  );
}
