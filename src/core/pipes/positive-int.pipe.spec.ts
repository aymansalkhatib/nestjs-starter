import { createTranslatorMock } from 'test-utils/test-helpers';

import { PositiveIntPipe } from './positive-int.pipe';

describe('PositiveIntPipe', () => {
  const pipe = new PositiveIntPipe(createTranslatorMock());

  it('converts the parameter to a number', () => {
    expect(pipe.transform('42', { type: 'param', data: 'id' })).toBe(42);
  });

  it.each(['abc', '15abc', '1.5', '0', '-5', '', '99999999999'])('rejects %p', (value) => {
    expect(() => pipe.transform(value, { type: 'param', data: 'cityId' })).toThrow(
      expect.objectContaining({
        code: 'VALIDATION_FAILED',
        fields: [{ field: 'cityId', message: 'common.validation.id.invalid' }],
      }),
    );
  });
});
