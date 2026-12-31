import { z } from 'zod';

import { PageController } from './PageController';
import { ErrorCode } from './error-codes';
import { QuestionPage, defineInformationPage, defineQuestionPage } from './page';
import { requiredText } from './schemas';

type NamePage = QuestionPage<{ name: string }>;

const path = '/page';
const schema = z.object({ name: requiredText });
const fields = { name: { type: 'text' } };
const errors = { name: { [ErrorCode.REQUIRED]: 'Enter your name' } };
const text = { en: { title: 'Name', errors }, cy: { title: 'Enw', errors } };

test('a page uses the default template unless it has its own', () => {
  const page: NamePage = defineQuestionPage({ path, schema, fields, text });
  const ownTemplate: NamePage = defineQuestionPage({ path, schema, fields, text, template: 'name' });

  expect(page.template).toBe('journey-page');
  expect(ownTemplate.template).toBe('name');
  expect(defineInformationPage({ path, text }).template).toBe('journey-page');
});

/** Each of these mistakes must be a compile error. If one starts to compile, `@ts-expect-error` fails this file. */
describe('mistakes that do not compile', () => {
  test('missing Welsh', () => {
    const page: NamePage = defineQuestionPage({
      path,
      schema,
      fields,
      text: {
        en: { title: 'Name', hint: 'Full name', errors },
        // @ts-expect-error there is no Welsh for `hint`
        cy: { title: 'Enw', errors },
      },
    });
    const informationPage = defineInformationPage({
      path,
      // @ts-expect-error there is no Welsh for `line1`
      text: { en: { title: 'Name', line1: 'Hello' }, cy: { title: 'Enw' } },
    });
    expect([page, informationPage]).toHaveLength(2);
  });

  test('a question that has no validation, field or error wording', () => {
    // @ts-expect-error the schema has no `name`
    const noValidation: NamePage = defineQuestionPage({ path, schema: z.object({}), fields, text });
    // @ts-expect-error `fields` has no `name`
    const noField: NamePage = defineQuestionPage({ path, schema, fields: {}, text });
    const noErrors = { title: 'Name', errors: {} };
    // @ts-expect-error `errors` has no `name`
    const noWording: NamePage = defineQuestionPage({ path, schema, fields, text: { en: noErrors, cy: noErrors } });
    expect([noValidation, noField, noWording]).toHaveLength(3);
  });

  test('a schema that returns the wrong type of answer', () => {
    // @ts-expect-error `name` should be a string
    const page: NamePage = defineQuestionPage({ path, schema: z.object({ name: z.number() }), fields, text });
    expect(page).toBeDefined();
  });

  test('a controller that is not in the type of the page', () => {
    class NameController extends PageController<{ name: string }> {}
    // @ts-expect-error the type should be `QuestionPage<{ name: string }, typeof NameController>`
    const page: NamePage = defineQuestionPage({ path, schema, fields, text, controller: NameController });
    expect(page).toBeDefined();
  });

  test('a path without a leading slash', () => {
    // @ts-expect-error it should be `/page`
    const page = defineInformationPage({ path: 'page', text });
    expect(page).toBeDefined();
  });
});
