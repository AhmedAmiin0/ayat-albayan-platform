import { View } from 'react-native';
import { t, AppText, Button } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { ButtonRow, copyIcon, openIcon } from '@/core/ui/actions';
import { SmallHeading } from '@/sales/sales/components/SmallHeading';
import { useTeacherMeetingLink } from './use-teacher-meeting-link';

const L = t.studentLists;

/** Only an http(s) URL is shown; a platform-classroom teacher's families get the platform link. */
export function TeacherMeetingLink({ link, platform }: { link: string | null; platform: boolean }) {
  const m = useTeacherMeetingLink(link);
  const url = m.url;
  return (
    <View accessibilityLabel={L.meetingLink} style={{ gap: 6, alignSelf: 'stretch' }}>
      <SmallHeading>{L.meetingLink}</SmallHeading>
      {url ? (
        <>
          {/* No LTR isolates: a long-press copy would paste them, and a URL already reads LTR. */}
          <AppText selectable numberOfLines={2} style={m.urlStyle}>
            {url}
          </AppText>
          <ButtonRow>
            <Button
              variant="secondary"
              icon={copyIcon}
              label={L.copyLink}
              onPress={() => m.copy(url)}
            />
            <Button variant="secondary" label={L.shareLink} onPress={() => m.share(url)} />
            <Button
              variant="secondary"
              icon={openIcon}
              label={L.openLink}
              onPress={() => m.open(url)}
            />
          </ButtonRow>
          {m.copied ? (
            <AppText accessibilityLiveRegion="polite" style={m.noteStyle}>
              {L.copied}
            </AppText>
          ) : null}
          {m.failed ? (
            <AppText accessibilityRole="alert" style={m.noteStyle}>
              {L.shareFailed}
            </AppText>
          ) : null}
        </>
      ) : (
        <Note>{L.meetingLinkNone}</Note>
      )}
      {platform ? <Note>{L.meetingLinkAuto}</Note> : null}
    </View>
  );
}
