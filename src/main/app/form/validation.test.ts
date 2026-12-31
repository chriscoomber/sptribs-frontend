import { CaseDate } from '../case/case';

import {
  containsInvalidCharacters,
  isCCDReferenceNumberAcceptable,
  isCICAReferenceNumberAcceptable,
  isDateInputInvalid,
  isDateInputNotFilled,
  isEmailValid,
  isFieldFilledIn,
  isFileNameValid,
  isFutureDate,
  isInvalidPostcode,
  isMarkDownLinkIncluded,
  isObsoleteDate,
  isPhoneNoValid,
} from './validation';

describe('Validation', () => {
  describe('isFieldFilledIn()', () => {
    test('Should check if value exist', async () => {
      const isValid = isFieldFilledIn('Yes');

      expect(isValid).toStrictEqual(undefined);
    });

    test('Should check if value does not exist', async () => {
      let value;
      const isValid = isFieldFilledIn(value);

      expect(isValid).toStrictEqual('required');
    });

    test('Should check if value is only whitespaces', async () => {
      const isValid = isFieldFilledIn('    ');

      expect(isValid).toStrictEqual('required');
    });
  });

  describe('isFileNameValid()', () => {
    test.each([
      { filename: 'document.pdf', expected: true },
      { filename: 'my file-[draft].pdf', expected: true },
      { filename: undefined, expected: false },
      { filename: '   ', expected: false },
      { filename: '.', expected: false },
      { filename: '..', expected: false },
      { filename: 'folder/document.pdf', expected: false },
      { filename: 'folder\\document.pdf', expected: false },
      { filename: 'document?.pdf', expected: false },
      { filename: 'document\u0000.pdf', expected: false },
    ])('validates filename when %o', ({ filename, expected }) => {
      expect(isFileNameValid(filename)).toBe(expected);
    });
  });

  describe('isCICAReferenceNumberAcceptable()', () => {
    test.each([
      { note: 'valid (empty)', value: '', expected: undefined },
      { note: 'valid (begins with G)', value: 'G testCicaRef123', expected: undefined },
      { note: 'valid (begins with X)', value: 'X testCicaRef123', expected: undefined },
      { note: 'valid (begins with g)', value: 'g testCicaRef123', expected: undefined },
      { note: 'valid (begins with x)', value: 'x testCicaRef123', expected: undefined },
      { note: 'invalid (does not begin with G or X)', value: 'testCicaRef123', expected: 'invalid' },
      { note: 'invalid (does not begin with G or X and additional text before)', value: 'ref G', expected: 'invalid' },
      {
        note: 'invalid (does not begin with G or X and additional text before and after)',
        value: 'ref G testCicaRef123',
        expected: 'invalid',
      },
      { note: 'invalid (begins with whitespace but not G or X)', value: ' G testCicaRef123', expected: 'invalid' },
      {
        note: 'invalid (begins with multiple whitespaces but not G or X)',
        value: '     G testCicaRef123',
        expected: 'invalid',
      },
    ])('validates when $note', ({ value, expected }) => {
      const isValid = isCICAReferenceNumberAcceptable(value);
      expect(isValid).toStrictEqual(expected);
    });
  });

  describe('isFutureDate()', () => {
    test('Should check if date entered is future date', async () => {
      const dateObj = new Date();
      const date = {
        day: dateObj.getUTCDate().toString(),
        month: dateObj.getUTCMonth().toString(),
        year: (dateObj.getUTCFullYear() - 1).toString(),
      };

      let isValid = isFutureDate(undefined);
      expect(isValid).toStrictEqual(undefined);

      isValid = isFutureDate(date);
      expect(isValid).toStrictEqual(undefined);

      date.year += '1';
      isValid = isFutureDate(date);

      expect(isValid).toStrictEqual({ errorType: 'invalidDateInFuture', subitemNames: ['day', 'month', 'year'] });
    });
  });

  describe('isDateInputNotFilled()', () => {
    test.each([
      { date: undefined, errorType: 'required', subitemNames: ['day', 'month', 'year'] },
      {
        date: { day: '', month: '12', year: '2000' },
        errorType: 'incompleteDay',
        subitemNames: ['day'],
      },
      {
        date: { day: '31', month: '', year: '2000' },
        errorType: 'incompleteMonth',
        subitemNames: ['month'],
      },
      {
        date: { day: '31', month: '12', year: '' },
        errorType: 'incompleteYear',
        subitemNames: ['year'],
      },
      {
        date: { day: '', month: '', year: '' },
        errorType: 'required',
        subitemNames: ['day', 'month', 'year'],
      },
      {
        date: { day: '', month: '', year: '2000' },
        errorType: 'incompleteDayAndMonth',
        subitemNames: ['day', 'month'],
      },
      {
        date: { day: '', month: '12', year: '' },
        errorType: 'incompleteDayAndYear',
        subitemNames: ['day', 'year'],
      },
      {
        date: { day: '31', month: '', year: '' },
        errorType: 'incompleteMonthAndYear',
        subitemNames: ['month', 'year'],
      },
    ])('Should return $errorType error if date fields are missing', ({ date, errorType, subitemNames }) => {
      expect(isDateInputNotFilled(date)).toStrictEqual({ errorType, subitemNames });
    });
  });

  describe('isObsoleteDate()', () => {
    test('Should check if date entered is too far in the past', async () => {
      const date = {
        day: '01',
        month: '01',
        year: '1899',
      };

      let isValid = isObsoleteDate(undefined);
      expect(isValid).toStrictEqual(undefined);
      isValid = isObsoleteDate(date);
      expect(isValid).toStrictEqual({ errorType: 'invalidDateObsolete', subitemNames: ['day', 'month', 'year'] });
    });
  });

  describe('isDateInputInvalid()', () => {
    test.each([
      { date: undefined, expected: undefined },
      { date: { day: '15', month: '11', year: '2026' }, expected: undefined },
      { date: { day: ' 15', month: '11 ', year: ' 2026 ' }, expected: undefined },
      { date: { day: '1', month: '1', year: '1000' }, expected: undefined },
      { date: { day: '31', month: '12', year: '3000' }, expected: undefined },
      { date: { day: '01', month: '01', year: '2000' }, expected: undefined },
      { date: { day: 1, month: 1, year: 2000 }, expected: undefined },
      // Basic bounds checks
      // day
      {
        date: { day: '-31', month: '12', year: '2000' },
        expected: { errorType: 'invalidDay', subitemNames: ['day'] },
      },
      {
        date: { day: '0', month: '12', year: '2000' },
        expected: { errorType: 'invalidDay', subitemNames: ['day'] },
      },
      {
        date: { day: '32', month: '12', year: '2000' },
        expected: { errorType: 'invalidDay', subitemNames: ['day'] },
      },
      // month
      {
        date: { day: '1', month: '-12', year: '2000' },
        expected: { errorType: 'invalidMonth', subitemNames: ['month'] },
      },
      {
        date: { day: '1', month: '0', year: '2000' },
        expected: { errorType: 'invalidMonth', subitemNames: ['month'] },
      },
      {
        date: { day: '1', month: '13', year: '2000' },
        expected: { errorType: 'invalidMonth', subitemNames: ['month'] },
      },
      // year
      {
        date: { day: '1', month: '12', year: '-2000' },
        expected: { errorType: 'invalidYear', subitemNames: ['year'] },
      },
      {
        date: { day: '1', month: '12', year: '999' },
        expected: { errorType: 'invalidYear', subitemNames: ['year'] },
      },
      // combinations
      {
        date: { day: '0', month: '0', year: '2000' },
        expected: { errorType: 'invalid', subitemNames: ['day', 'month'] },
      },
      {
        date: { day: '1', month: '0', year: '0' },
        expected: { errorType: 'invalid', subitemNames: ['month', 'year'] },
      },
      {
        date: { day: '0', month: '1', year: '0' },
        expected: { errorType: 'invalid', subitemNames: ['day', 'year'] },
      },
      // invalid characters
      {
        date: { day: 'no', month: '!%', year: 'way' },
        expected: { errorType: 'invalid', subitemNames: ['day', 'month', 'year'] },
      },
      {
        date: { day: ' ', month: ' ', year: ' ' },
        expected: { errorType: 'invalid', subitemNames: ['day', 'month', 'year'] },
      },
      {
        date: { day: '31', month: 'ab', year: '2000' },
        expected: { errorType: 'invalidMonth', subitemNames: ['month'] },
      },
      {
        date: { day: 'cd', month: '12', year: '2000' },
        expected: { errorType: 'invalidDay', subitemNames: ['day'] },
      },
      {
        date: { day: '31', month: '12', year: 'ef' },
        expected: { errorType: 'invalidYear', subitemNames: ['year'] },
      },
      {
        date: { day: '31hello', month: '12', year: '2000' },
        expected: { errorType: 'invalidDay', subitemNames: ['day'] },
      },
      {
        date: { day: 'hello31', month: '12', year: '2000' },
        expected: { errorType: 'invalidDay', subitemNames: ['day'] },
      },
      // Months with different numbers of days
      {
        date: { day: '31', month: '1', year: '2000' },
        expected: undefined,
      },
      {
        date: { day: '31', month: '4', year: '2000' },
        expected: { errorType: 'invalid', subitemNames: ['day', 'month'] },
      },
      // Leap years
      { date: { day: '29', month: '2', year: '2000' }, expected: undefined },
      { date: { day: '29', month: '2', year: '2004' }, expected: undefined },
      {
        date: { day: '29', month: '2', year: '2001' },
        expected: { errorType: 'invalid', subitemNames: ['day', 'month', 'year'] },
      },
      {
        date: { day: '29', month: '2', year: '2100' },
        expected: { errorType: 'invalid', subitemNames: ['day', 'month', 'year'] },
      },
    ])('checks dates validity when %o', ({ date, expected }) => {
      const isValid = isDateInputInvalid(date as unknown as CaseDate);

      expect(isValid).toStrictEqual(expected);
    });
  });

  describe('isInvalidPostcode()', () => {
    it.each([
      { mockRef: '', expected: 'required' },
      { mockRef: '1', expected: undefined },
      { mockRef: '12345', expected: undefined },
      { mockRef: '90210', expected: undefined },
      { mockRef: '75008 paris', expected: undefined },
      { mockRef: 'K1A-0B1', expected: undefined },
      { mockRef: 'SW1A-1AA', expected: undefined },
      { mockRef: '@£$£@$%', expected: 'invalid' },
      { mockRef: 'not a postcode', expected: 'invalid' },
      { mockRef: 'SW1A 1AA', expected: undefined },
      { mockRef: 'SW1A1AA', expected: undefined },
      { mockRef: 'sw1a1aa', expected: undefined },
      { mockRef: 'sw1a 1aa', expected: undefined },
      { mockRef: ' sw1a 1aa ', expected: undefined },
      { mockRef: 'SW1A   1AA', expected: undefined },
      { mockRef: 'SW1A!1AA', expected: 'invalid' },
      { mockRef: '<script>test</script>', expected: 'invalid' },
      { mockRef: '[me]google.com[me]', expected: 'invalid' },
      { mockRef: '[link](https://example.com)', expected: 'invalid' },
    ])('validates the help with fees ref when %o', ({ mockRef, expected }) => {
      expect(isInvalidPostcode(mockRef)).toEqual(expected);
    });
  });

  describe('isPhoneNoValid()', () => {
    it.each([
      { mockTel: '', expected: undefined },
      { mockTel: '1', expected: 'invalid' },
      { mockTel: '12345', expected: 'invalid' },
      { mockTel: '1234567', expected: 'invalid' },
      { mockTel: '12345!', expected: 'invalid' },
      { mockTel: 'A1B23C', expected: 'invalid' },
      { mockTel: '123456', expected: 'invalid' },
      { mockTel: '0123456789', expected: 'invalid' },
      { mockTel: '01234567890', expected: undefined },
      { mockTel: '+1 (0)12345678901', expected: undefined },
      { mockTel: '+1 (0)12345678901$', expected: 'invalid' },
    ])('validates a phone number when %o', ({ mockTel, expected }) => {
      expect(isPhoneNoValid(mockTel)).toEqual(expected);
    });
  });

  describe('isEmailValid()', () => {
    it.each([
      { mockEmail: '', expected: undefined },
      { mockEmail: 'test', expected: 'invalid' },
      { mockEmail: '12345', expected: 'invalid' },
      { mockEmail: 'test@test.com', expected: undefined },
      { mockEmail: 'test_123@test.com', expected: undefined },
      { mockEmail: 'test_123@test@test.com', expected: 'invalid' },
    ])('validates an email when %o', ({ mockEmail, expected }) => {
      expect(isEmailValid(mockEmail)).toEqual(expected);
    });
  });
});

describe('isMarkDownLinkIncluded()', () => {
  test('should return error if value contains markdown link and additional text before', async () => {
    const isValid = isMarkDownLinkIncluded('info [Text](https://www.google.co.uk)');
    expect(isValid).toStrictEqual('containsMarkdownLink');
  });

  test('should return error if value contains markdown link and additional text before and after', async () => {
    const isValid = isMarkDownLinkIncluded('info [Text](https://www.google.co.uk) some info');
    expect(isValid).toStrictEqual('containsMarkdownLink');
  });

  test('should return error if value is a markdown link', async () => {
    const isValid = isMarkDownLinkIncluded('[Text](https://www.google.co.uk)');
    expect(isValid).toStrictEqual('containsMarkdownLink');
  });

  test('should return null if value passed contains []() and is valid', async () => {
    const isValid = isMarkDownLinkIncluded('[hello](test)');
    expect(isValid).toStrictEqual(undefined);
  });

  test('should return null if value passed contains ) before [ and is valid', async () => {
    const isValid = isMarkDownLinkIncluded('(some)  [tests]');
    expect(isValid).toStrictEqual(undefined);
  });

  test('should return null if value passed is valid', async () => {
    const isValid = isMarkDownLinkIncluded('Some document info');
    expect(isValid).toStrictEqual(undefined);
  });

  test('should return null if value passed is empty', async () => {
    const isValid = isMarkDownLinkIncluded('');
    expect(isValid).toStrictEqual(undefined);
  });

  test('should return null if value passed is undefined', async () => {
    const isValid = isMarkDownLinkIncluded(undefined);
    expect(isValid).toStrictEqual(undefined);
  });
});

describe('isCCDReferenceNumberAcceptable()', () => {
  test.each(['1234567890123456', '1234-5678-9012-3456', '1234 5678 9012 3456', ' 1234 - 5678 - 9012 - 3456 '])(
    'accepts %p',
    value => {
      expect(isCCDReferenceNumberAcceptable(value)).toBeUndefined();
    }
  );

  test.each([
    '123456789012345',
    '12345678901234567',
    '1234a-5678-9012-3456',
    '1234/5678-9012-3456',
    '1234 5678/9012 3456',
    ' 1234 5678a 9012 3456 ',
    '1234 - 5678 - 9012 - 3456!',
    '1234\t5678-9012-3456',
    '1234567890123456\n',
    ' - ',
    '',
    undefined,
  ])('rejects %p', value => {
    expect(isCCDReferenceNumberAcceptable(value)).toBe('invalid');
  });
});

describe('containsInvalidCharacters()', () => {
  test('should return error if value contains HTML and additional text before', async () => {
    const isValid = containsInvalidCharacters('info <a>https://www.google.co.uk)</a>');
    expect(isValid).toStrictEqual('containsInvalidCharacters');
  });

  test('should return error if value contains HTML and additional text before and after', async () => {
    const isValid = containsInvalidCharacters('info <a>https://www.google.co.uk)</a> some info');
    expect(isValid).toStrictEqual('containsInvalidCharacters');
  });

  test('should return error if value is HTML', async () => {
    const isValid = containsInvalidCharacters('<a>');
    expect(isValid).toStrictEqual('containsInvalidCharacters');
  });

  test('should return null if value passed is valid', async () => {
    const isValid = containsInvalidCharacters('Some document info');
    expect(isValid).toStrictEqual(undefined);
  });

  test('should return null if value passed is empty', async () => {
    const isValid = containsInvalidCharacters('');
    expect(isValid).toStrictEqual(undefined);
  });

  test('should return null if value passed is undefined', async () => {
    const isValid = containsInvalidCharacters(undefined);
    expect(isValid).toStrictEqual(undefined);
  });
});
