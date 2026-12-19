import { GUARDS_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { DECORATORS } from '@nestjs/swagger/dist/constants';
import { describe, expect, it } from 'vitest';
import {
  CrmInboxController,
  PreviewReadOnlyGuard,
} from '@/modules/messaging/numbers/crm/inbox/access';

@CrmInboxController()
class Sample {}

describe('CrmInboxController', () => {
  it('makes a bearer-auth inbox controller guarded against preview writes', () => {
    expect(Reflect.getMetadata(PATH_METADATA, Sample)).toBe('/');
    expect(Reflect.getMetadata(GUARDS_METADATA, Sample)).toContain(PreviewReadOnlyGuard);
    expect(Reflect.getMetadata('crm:section', Sample)).toBe('inbox');
    expect(Reflect.getMetadata(DECORATORS.API_SECURITY, Sample)).toEqual([{ bearer: [] }]);
  });
});
