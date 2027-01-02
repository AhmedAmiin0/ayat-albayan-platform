import { describe, expect, it } from 'vitest';
import { faultName, mediaFault } from '@ab/web-kit/classroom/room/device-trouble';

const thrown = (name: string) => new DOMException('no', name);

describe('mediaFault: why a camera or microphone did not open', () => {
  it.each(['NotAllowedError', 'SecurityError', 'PermissionDeniedError'])('%s: refused', (name) => {
    expect(mediaFault(thrown(name))).toBe('denied');
  });

  it.each(['NotReadableError', 'AbortError', 'TrackStartError'])(
    '%s: held by another app, not «no device»',
    (name) => {
      expect(mediaFault(thrown(name))).toBe('busy');
    },
  );

  it.each([thrown('NotFoundError'), thrown('OverconstrainedError'), new TypeError('x'), null, 'x'])(
    'anything else is a device that is not there: %s',
    (error) => {
      expect(mediaFault(error)).toBe('missing');
    },
  );
});

describe('faultName: the error’s name alone', () => {
  it('reads the name, and «unknown» where there is none', () => {
    expect(faultName(thrown('NotReadableError'))).toBe('NotReadableError');
    expect(faultName({ message: 'Front camera of Maryam' })).toBe('unknown');
    expect(faultName(undefined)).toBe('unknown');
  });
});
