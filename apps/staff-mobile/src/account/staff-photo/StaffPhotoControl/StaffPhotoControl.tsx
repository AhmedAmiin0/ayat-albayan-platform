import { View } from 'react-native';
import { t, Avatar, Button, AppText, type, useTheme, AccountCard } from '@ab/mobile-kit';
import { InlineConfirm } from '@/core/ui/feedback/InlineConfirm';
import type { StaffPhotoControlProps } from './StaffPhotoControl.types';
import { useStaffPhotoControl } from './use-staff-photo-control';

const s = t.staffPhoto;

/** Only shown to who may write it, never for a student or guardian; focus returns after confirm. */
export function StaffPhotoControl({ name, id, ...options }: StaffPhotoControlProps) {
  const { color } = useTheme();
  const c = useStaffPhotoControl({ id, ...options });
  return (
    <AccountCard title={s.title} error={c.error} notice={c.notice}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Avatar name={name} id={id} src={c.photo} size="lg" decorative />
        <View style={{ flex: 1, gap: 8 }}>
          <Button
            ref={c.backRef}
            variant="secondary"
            label={c.uploading ? s.uploading : s.change}
            busy={c.uploading}
            disabled={c.busy}
            onPress={c.change}
          />
          {c.canRemove ? (
            <Button
              variant="ghost"
              label={c.removing ? s.removing : s.remove}
              busy={c.removing}
              disabled={c.busy}
              onPress={c.askRemove}
            />
          ) : null}
        </View>
      </View>
      <AppText
        style={{
          fontFamily: type.ui[400],
          fontSize: type.size.xs,
          lineHeight: type.lineHeight(type.size.xs),
          color: color.ink3,
        }}
      >
        {s.hint}
      </AppText>
      {c.confirming ? (
        <InlineConfirm
          message={s.confirmRemove.replace('{name}', name)}
          confirmLabel={s.remove}
          confirmRef={c.confirmRef}
          onCancel={c.cancelRemove}
          onConfirm={c.confirmRemove}
        />
      ) : null}
    </AccountCard>
  );
}
