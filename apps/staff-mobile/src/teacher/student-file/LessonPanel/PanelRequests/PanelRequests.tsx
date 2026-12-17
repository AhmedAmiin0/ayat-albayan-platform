import { View } from 'react-native';
import {
  AppText,
  ErrorLine,
  RequestAnswer,
  raisedCard,
  space,
  type,
  useTheme,
} from '@ab/mobile-kit';
import type { PanelRequestsProps } from './PanelRequests.types';
import { usePanelRequests } from './use-panel-requests';

/**
 * A family's pending reschedule request on this student's lessons (docs/72 Part 7 item 2), with
 * «accept» (asks once) and «decline» (an optional note): the same answers as the chat card.
 */
export function PanelRequests(p: PanelRequestsProps) {
  const { color } = useTheme();
  const v = usePanelRequests(p);
  if (v.items.length === 0) return null;
  return (
    <View style={{ gap: space[2] }}>
      {v.items.map((r) => (
        <View
          key={r.requestId}
          testID="panel-request"
          style={[raisedCard(color), { gap: space[2], padding: space[3] }]}
        >
          <View accessible accessibilityRole="text" style={{ gap: space[1] }}>
            <AppText style={{ color: color.ink, fontFamily: type.ui[600], fontSize: type.size.sm }}>
              {r.title}
            </AppText>
            <AppText style={{ color: color.ink2, fontSize: type.size.sm }}>{r.proposed}</AppText>
            {r.note ? (
              <AppText style={{ color: color.ink2, fontSize: type.size.sm }}>{r.note}</AppText>
            ) : null}
          </View>
          <RequestAnswer
            onAccept={() => v.accept(r.requestId)}
            onDecline={(note) => v.decline(r.requestId, note)}
            pending={v.pendingId === r.requestId}
          />
        </View>
      ))}
      {v.error ? <ErrorLine message={v.error} /> : null}
    </View>
  );
}
