import { validateDto } from 'test-utils/test-helpers';

import { IsName } from './is-name.decorator';

class Dto {
  @IsName()
  name: string;
}

describe('IsName', () => {
  it.each(['Ahmad', 'Ahmad Ali', 'محمد علي', 'مُحَمَّد', 'Jean-Luc', "O'Connor", 'José', 'Şükrü'])(
    'accepts %s',
    (name) => {
      expect(validateDto(Dto, { name }).invalidFields).toEqual([]);
    },
  );

  it.each(['', ' Ahmad', 'Ahmad ', 'Ahmad  Ali', 'Ahmad1', 'محمد٣', 'أحمد؟', '-Ali', '<b>', 42])(
    'rejects %p',
    (name) => {
      expect(validateDto(Dto, { name }).invalidFields).toEqual(['name']);
    },
  );
});
