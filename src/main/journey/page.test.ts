import { z } from 'zod';

import { parkingAppeal } from '../../test/example-journey/journey';
import { anythingElse } from '../../test/example-journey/pages/anything-else/page';

import { ErrorCode } from './error-codes';
import { Journey } from './journey';
import { defineInformationPage, definePage } from './page';
import { requiredText } from './schemas';

/** Each of these mistakes must be a compile error. If one starts to compile, `@ts-expect-error` fails this file. */
describe('mistakes that do not compile', () => {
  const schema = z.object({ name: requiredText });
  const fields = { name: { type: 'text' } };
  const errors = { name: { [ErrorCode.REQUIRED]: 'Enter your name' } };

  test('missing Welsh', () => {
    const page = definePage({
      url: '/page',
      schema,
      fields,
      text: {
        en: { title: 'Name', hint: 'Full name', errors },
        // @ts-expect-error there is no Welsh for `hint`
        cy: { title: 'Enw', errors },
      },
    });
    const informationPage = defineInformationPage({
      url: '/page',
      // @ts-expect-error there is no Welsh for `line1`
      text: { en: { title: 'Name', line1: 'Hello' }, cy: { title: 'Enw' } },
    });
    expect([page, informationPage]).toHaveLength(2);
  });

  test('a question that has no field or error wording', () => {
    const text = { title: 'Name', errors };
    // @ts-expect-error `fields` has no `name`
    const noField = definePage({ url: '/page', schema, fields: {}, text: { en: text, cy: text } });
    const noErrors = { title: 'Name', errors: {} };
    // @ts-expect-error `errors` has no `name`
    const noWording = definePage({ url: '/page', schema, fields, text: { en: noErrors, cy: noErrors } });
    expect([noField, noWording]).toHaveLength(2);
  });

  test('an address without a leading slash', () => {
    const text = { title: 'Name' };
    // @ts-expect-error it should be `/page`
    const page = defineInformationPage({ url: 'page', text: { en: text, cy: text } });
    expect(page).toBeDefined();
  });

  test('a condition or a CCD field for a question that is not asked, or a question with no CCD field', () => {
    const journey: Journey<{ name: string }> = {
      ...parkingAppeal,
      pages: [
        // @ts-expect-error no page asks for `nmae`
        { page: anythingElse, showWhen: answers => answers.nmae === 'Sam' },
      ],
      ccd: {
        ...parkingAppeal.ccd,
        // @ts-expect-error `name` isn't saved anywhere
        fields: {},
      },
    };
    expect(journey).toBeDefined();
  });
});
