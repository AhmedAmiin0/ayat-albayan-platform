import { describe, expect, it } from 'vitest';
import { CLIENT_ENGINES, ROOM_ENGINES_HEADER, roomEnginesHeaderSchema } from '..';

describe('the x-ab-engines header (docs/82 §2)', () => {
  it('is lower case, as Node lists the request headers', () => {
    expect(ROOM_ENGINES_HEADER).toBe('x-ab-engines');
    expect(ROOM_ENGINES_HEADER).toBe(ROOM_ENGINES_HEADER.toLowerCase());
  });

  it('reads the engines a client can run', () => {
    expect(roomEnginesHeaderSchema.parse('agora')).toEqual(['agora']);
    expect(roomEnginesHeaderSchema.parse(' Agora , agora')).toEqual(['agora']);
    expect(roomEnginesHeaderSchema.parse(CLIENT_ENGINES.join(','))).toEqual([...CLIENT_ENGINES]);
  });

  it('leaves out an engine this server does not know yet, and keeps the others', () => {
    expect(roomEnginesHeaderSchema.parse('webex,agora')).toEqual(['agora']);
    expect(roomEnginesHeaderSchema.parse('webex')).toEqual([]);
  });

  it.each([undefined, '', null, ['agora', 'agora'], 7])(
    'never refuses a join: %j is no engine',
    (raw) => expect(roomEnginesHeaderSchema.parse(raw)).toEqual([]),
  );
});
