import { ValidationArguments } from 'class-validator';
import { I18nContext, I18nService } from 'nestjs-i18n';

import { Translator } from './translator.service';

describe('Translator', () => {
  const texts: Record<string, string> = { 'field.firstName': 'First name' };
  const translate = jest.fn((key: string) => texts[key] ?? key);

  afterEach(() => jest.restoreAllMocks());

  const inRequest = (lang = 'ar') =>
    jest
      .spyOn(I18nContext, 'current')
      .mockReturnValue({ lang, translate } as unknown as I18nContext);

  it('uses the language of the request, and none outside one', () => {
    const translator = new Translator({ translate } as unknown as I18nService);

    translator.tr('otp.errors.resend_cooldown', { seconds: 5 });
    expect(translate).toHaveBeenLastCalledWith('otp.errors.resend_cooldown', {
      lang: undefined,
      args: { seconds: 5 },
    });

    inRequest('ar');
    translator.trDynamic('storage.errors.file_not_found');
    expect(translate).toHaveBeenLastCalledWith('storage.errors.file_not_found', {
      lang: 'ar',
      args: undefined,
    });
  });

  it('labels a field, and falls back to its name', () => {
    expect(Translator.fieldLabel('firstName')).toBe('firstName');

    inRequest();
    expect(Translator.fieldLabel('firstName')).toBe('First name');
    expect(Translator.fieldLabel('unknownField')).toBe('unknownField');
  });

  it('gives a validation message the label of the field and the bound of the decorator', () => {
    inRequest();

    const message = Translator.trValMsg('common.validation.string.too_long')({
      property: 'firstName',
      constraints: [100],
      value: 'x',
    } as ValidationArguments);

    expect(message).toMatch(/^common\.validation\.string\.too_long\|/);
    expect(JSON.parse(message.slice(message.indexOf('{')))).toMatchObject({
      property: 'First name',
      max: 100,
    });
  });
});
