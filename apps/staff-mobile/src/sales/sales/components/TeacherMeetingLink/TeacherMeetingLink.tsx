import { View } from 'react-native';
import { t, AppText, Button } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { ButtonRow, copyIcon, openIcon } from '@/core/ui/actions';
import { SmallHeading } from '@/sales/sales/components/SmallHeading';
import { useTeacherMeetingLink } from './use-teacher-meeting-link';

/** Only an http(s) URL is shown; a platform-classroom teacher's families get the platform link. */
export function TeacherMeetingLink({ link, platform }: { link: string | null; platform: boolean }) {
  const m = useTeacherMeetingLink(link);
  return (
    <View accessibilityLabel={t.studentLists.meetingLink} style={{ gap: 6, alignSelf: 'stretch' }}>
      <SmallHeading>{t.studentLists.meetingLink}</SmallHeading>
      {m.url ? (
        <>
          {/* No LTR isolates: a long-press copy would paste them, and a URL already reads LTR. */}
          <AppText selectable numberOfLines={2} style={m.urlStyle}>
            {m.url}
          </AppText>
          <ButtonRow>
            <Button
              variant="secondary"
              icon={copyIcon}
              label={t.studentLists.copyLink}
              onPress={m.copy}
            />
            <Button variant="secondary" label={t.studentLists.shareLink} onPress={m.share} />
            <Button
              variant="secondary"
              icon={openIcon}
              label={t.studentLists.openLink}
              onPress={m.open}
            />
          </ButtonRow>
          {m.copied ? (
            <AppText accessibilityLiveRegion="polite" style={m.noteStyle}>
              {t.studentLists.copied}
            </AppText>
          ) : null}
          {m.failed ? (
            <AppText accessibilityRole="alert" style={m.noteStyle}>
              {t.studentLists.shareFailed}
            </AppText>
          ) : null}
        </>
      ) : (
        <Note>{t.studentLists.meetingLinkNone}</Note>
      )}
      {platform ? <Note>{t.studentLists.meetingLinkAuto}</Note> : null}
    </View>
  );
}
