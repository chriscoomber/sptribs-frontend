import { z } from 'zod';

import { ErrorCode } from './error-codes';
import {
  filledInDate,
  optionalPlainText,
  realDate,
  requiredEmailAddress,
  requiredPhoneNumber,
  requiredPlainText,
  requiredText,
  requiredYesOrNo,
  trimDate,
} from './schemas';

const errorsFor = (schema: z.ZodType, answer: unknown) =>
  schema.safeParse(answer).error?.issues.map(({ message }) => message);

describe('requiredText', () => {
  test.each([undefined, '', '  ', ['a', 'b']])('does not accept %j', answer => {
    expect(errorsFor(requiredText, answer)).toEqual([ErrorCode.REQUIRED]);
  });

  test('keeps text as it is', () => {
    expect(requiredText.parse(' Sam ')).toBe(' Sam ');
  });
});

describe('text with several rules', () => {
  const LINK_AND_HTML = '<b>[Sam](https://example.com)</b>';

  test('gives every error for optional text', () => {
    expect(errorsFor(optionalPlainText, LINK_AND_HTML)).toEqual([
      ErrorCode.CONTAINS_MARKDOWN_LINK,
      ErrorCode.CONTAINS_INVALID_CHARACTERS,
    ]);
  });

  test('gives only the first error for required text', () => {
    expect(errorsFor(requiredPlainText, LINK_AND_HTML)).toEqual([ErrorCode.CONTAINS_MARKDOWN_LINK]);
  });

  test.each([requiredPlainText, requiredEmailAddress, requiredPhoneNumber])('only says that it is missing', schema => {
    expect(errorsFor(schema, '')).toEqual([ErrorCode.REQUIRED]);
    expect(errorsFor(schema, undefined)).toEqual([ErrorCode.REQUIRED]);
  });
});

describe('requiredYesOrNo', () => {
  test('accepts only Yes or No', () => {
    expect(errorsFor(requiredYesOrNo, 'Yes')).toBeUndefined();
    expect(errorsFor(requiredYesOrNo, 'No')).toBeUndefined();
    expect(errorsFor(requiredYesOrNo, 'Maybe')).toEqual([ErrorCode.REQUIRED]);
    expect(errorsFor(requiredYesOrNo, undefined)).toEqual([ErrorCode.REQUIRED]);
  });
});

describe('dates', () => {
  const date = filledInDate.pipe(realDate);

  test.each([
    ['no boxes', {}, ErrorCode.REQUIRED, ['day', 'month', 'year']],
    ['empty boxes', { day: '', month: '2', year: '' }, ErrorCode.INCOMPLETE_DAY_AND_YEAR, ['day', 'year']],
    ['an impossible day', { day: '32', month: '1', year: '2020' }, ErrorCode.INVALID_DAY, ['day']],
    ['a date that does not exist', { day: '30', month: '2', year: '2020' }, ErrorCode.INVALID, ['day', 'month']],
  ])('gives one error for %s, with the boxes to highlight', (_name, answer, message, subitemNames) => {
    expect(date.safeParse(answer).error?.issues).toEqual([
      expect.objectContaining({ message, params: { subitemNames } }),
    ]);
  });

  test('does not accept something that is not a date', () => {
    expect(errorsFor(date, undefined)).toEqual([ErrorCode.REQUIRED]);
    expect(errorsFor(date, '1 2 2020')).toEqual([ErrorCode.REQUIRED]);
  });

  test('removes spaces', () => {
    expect(date.transform(trimDate).parse({ day: '1 ', month: ' 2', year: '2020' })).toEqual({
      day: '1',
      month: '2',
      year: '2020',
    });
  });
});
