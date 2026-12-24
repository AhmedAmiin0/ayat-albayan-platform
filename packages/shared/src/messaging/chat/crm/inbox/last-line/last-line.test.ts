import { describe, expect, it } from 'vitest';
import { aConversationRow } from '../../../../../testing/messaging/crm-inbox';
import { crmLastLine } from './last-line';

describe('crmLastLine', () => {
  it('reads a row’s last message as the chats list words it', () => {
    const row = aConversationRow()
      .lastMessage({
        last_preview: 'الواجب',
        last_direction: 'outbound',
        last_media_mime: 'image/jpeg',
        last_template_key: null,
        last_note: null,
        last_unsupported: false,
      })
      .build();
    expect(crmLastLine(row)).toEqual({
      last_body: 'الواجب',
      last_direction: 'outbound',
      last_media_mime: 'image/jpeg',
      last_template_key: null,
      last_note: null,
      last_unsupported: false,
    });
  });

  it('an older server’s row: inbound, no file, template or note', () => {
    expect(crmLastLine(aConversationRow().previewing(null).build())).toEqual({
      last_body: null,
      last_direction: 'inbound',
      last_media_mime: null,
      last_template_key: null,
      last_note: null,
      last_unsupported: false,
    });
  });
});
