import { Inject, Injectable, Module, Optional } from '@nestjs/common';
import { ModulesContainer } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { expect, it } from 'vitest';
import { untakenOf } from './untaken.test-util';

@Injectable()
class Needed {}
@Injectable()
class NeededByField {}
@Injectable()
class NeededByFactory {}
@Injectable()
class Extra {}
@Injectable()
class ExtraField {}
@Injectable()
class Alone {
  constructor(
    readonly needed: Needed,
    @Optional() readonly extra?: Extra,
  ) {}
  @Inject(NeededByField) readonly field?: NeededByField;
  @Optional() @Inject(ExtraField) readonly extraField?: ExtraField;
}

@Module({
  providers: [
    Needed,
    NeededByField,
    NeededByFactory,
    Extra,
    ExtraField,
    Alone,
    { provide: 'MADE', inject: [NeededByFactory], useFactory: (): Extra => new Extra() },
  ],
})
class SmallModule {}

it('names the providers that nothing needs, also when something takes them as optional', async () => {
  const app = await Test.createTestingModule({ imports: [SmallModule] }).compile();
  const small = [...app.get(ModulesContainer).values()].filter((m) => m.name === 'SmallModule');
  await app.close();
  expect(untakenOf(small)).toEqual([
    'SmallModule Extra',
    'SmallModule ExtraField',
    'SmallModule Alone',
    'SmallModule MADE = Extra',
  ]);
});
