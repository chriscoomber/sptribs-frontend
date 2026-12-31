import { z } from 'zod';

import { ErrorCode } from './error-codes';
import { readForm, validate } from './form';
import { QuestionPage } from './page';

const createPage = <Answers>(
  schema: z.ZodType<Answers>,
  fields: QuestionPage<Answers>['fields']
): QuestionPage<Answers> => ({
  path: '/page',
  template: 'journey-page',
  schema,
  fields,
  text: { en: { title: 'Page' }, cy: { title: 'Tudalen' } },
});

const TEXT_FIELD = { type: 'text' };

describe('readForm', () => {
  const page = createPage(z.object({ name: z.string(), born: z.unknown() }), {
    name: TEXT_FIELD,
    born: { type: 'date', values: [] },
  });

  test('keeps only the questions on the page, exactly as they were sent', () => {
    expect(readForm(page, { name: ' Sam ', born: 'x', id: '1234', _csrf: 'token' })).toEqual({
      name: ' Sam ',
      born: 'x',
    });
  });

  test('puts together the boxes of a question that has several', () => {
    expect(readForm(page, { 'born-day': '1', 'born-month': 'x', 'bornElsewhere-day': '2' })).toEqual({
      name: undefined,
      born: { day: '1', month: 'x' },
    });
  });
});

describe('validate', () => {
  const page = createPage(
    z.object({
      name: z
        .string(ErrorCode.REQUIRED)
        .min(1, ErrorCode.REQUIRED)
        .regex(/^S/, ErrorCode.INVALID)
        .transform(name => name.toUpperCase()),
      agree: z.literal('Yes', ErrorCode.NOT_SELECTED),
    }),
    { name: TEXT_FIELD, agree: { type: 'checkboxes' } }
  );

  test('returns the parsed answers', () => {
    expect(validate(page, { name: 'Sam', agree: 'Yes' })).toEqual({ answers: { name: 'SAM', agree: 'Yes' } });
  });

  test('returns every error that the schema gives, in order', () => {
    expect(validate(page, { name: '' })).toEqual({
      errors: [
        { propertyName: 'name', errorType: ErrorCode.REQUIRED },
        { propertyName: 'name', errorType: ErrorCode.INVALID },
        { propertyName: 'agree', errorType: ErrorCode.NOT_SELECTED },
      ],
    });
  });

  test('refuses a schema whose error is not an error code', () => {
    const badPage = createPage(z.object({ name: z.string() }), { name: TEXT_FIELD });
    expect(() => validate(badPage, {})).toThrow('not an ErrorCode');
  });
});
