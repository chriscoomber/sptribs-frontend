import { z } from 'zod';

import { isDateInputInvalid, isDateInputNotFilled } from '../app/form/validation';

import { ErrorCode } from './error-codes';
import { readForm, validate } from './form';
import { QuestionPage } from './page';
import { dateWith, requiredText, requiredYesOrNo } from './schemas';

const TEXT = { en: { title: 'Page' }, cy: { title: 'Tudalen' } };

const createPage = (schema: z.ZodObject, fields: QuestionPage['fields'] = {}): QuestionPage => ({
  url: '/page',
  schema,
  fields,
  text: TEXT,
});

const errorsFor = (schema: z.ZodType, answer: unknown) =>
  validate(createPage(z.object({ answer: schema })), { answer }).errors?.map(({ propertyName, ...error }) => error);

describe('readForm', () => {
  test('keeps only the fields on the page, exactly as they were sent', () => {
    const page = createPage(z.object({}), { name: { type: 'text' }, email: { type: 'text' } });
    expect(readForm(page, { name: ' Sam ', id: '1234', _csrf: 'token' })).toEqual({ name: ' Sam ', email: undefined });
  });

  test('puts the parts of a date together', () => {
    const page = createPage(z.object({}), { born: { type: 'date', values: [] } });
    expect(readForm(page, { 'born-day': '1', 'born-month': 'x' })).toEqual({
      born: { day: '1', month: 'x', year: '' },
    });
  });
});

describe('validate', () => {
  test('returns the tidied answers', () => {
    const page = createPage(z.object({ name: requiredText.transform(name => name.trim()) }));
    expect(validate(page, { name: ' Sam ' })).toEqual({ answers: { name: 'Sam' } });
  });

  test('returns only the first error for each question', () => {
    const page = createPage(z.object({ name: requiredText.regex(/^S/, ErrorCode.INVALID), agree: requiredYesOrNo }));
    expect(validate(page, { name: '' })).toEqual({
      errors: [
        { propertyName: 'name', errorType: 'required' },
        { propertyName: 'agree', errorType: 'required' },
      ],
    });
  });

  test('refuses a schema whose error is not an error code', () => {
    const page = createPage(z.object({ name: z.string() }));
    expect(() => validate(page, {})).toThrow('not an ErrorCode');
  });
});

describe('requiredText', () => {
  test.each([undefined, '', '  ', ['a', 'b']])('does not accept %j', answer => {
    expect(errorsFor(requiredText, answer)).toEqual([{ errorType: 'required' }]);
  });
});

describe('requiredYesOrNo', () => {
  test('accepts only Yes or No', () => {
    expect(errorsFor(requiredYesOrNo, 'Yes')).toBeUndefined();
    expect(errorsFor(requiredYesOrNo, 'No')).toBeUndefined();
    expect(errorsFor(requiredYesOrNo, 'Maybe')).toEqual([{ errorType: 'required' }]);
  });
});

describe('dateWith', () => {
  const date = dateWith(isDateInputNotFilled, isDateInputInvalid);

  test('returns the first error, with the parts of the date to highlight', () => {
    expect(errorsFor(date, { day: '', month: '', year: '' })).toEqual([
      { errorType: 'required', subitemNames: ['day', 'month', 'year'] },
    ]);
    expect(errorsFor(date, { day: '32', month: '1', year: '2020' })).toEqual([
      { errorType: 'invalidDay', subitemNames: ['day'] },
    ]);
  });

  test('does not lose an error that is not about particular parts', () => {
    const check = () => ({ errorType: ErrorCode.INVALID });
    expect(errorsFor(dateWith(check), { day: '1', month: '1', year: '2020' })).toEqual([{ errorType: 'invalid' }]);
  });

  test('tidies a valid date', () => {
    expect(date.parse({ day: '1 ', month: '2', year: '2020' })).toEqual({ day: '1', month: '2', year: '2020' });
  });
});
