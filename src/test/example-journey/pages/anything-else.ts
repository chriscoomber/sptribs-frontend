import { z } from 'zod';

import { ErrorCode } from '../../../main/journey/error-codes';
import { QuestionPage, defineQuestionPage } from '../../../main/journey/page';

export interface AnythingElseAnswers {
  anythingElse: string;
}

/** This question is optional, but the user still has to see the page before they can submit. */
export const ANYTHING_ELSE: QuestionPage<AnythingElseAnswers> = defineQuestionPage({
  path: '/parking-appeal/anything-else',
  schema: z.object({
    anythingElse: z
      // Browsers send a text box even when it's empty, so this error only happens if the request didn't come from our
      // page. Note that the wording for `ErrorCode.REQUIRED` isn't defined on this page, so it will use the common wording.
      .string(ErrorCode.REQUIRED)
      .regex(/^[^<>]*$/, ErrorCode.CONTAINS_INVALID_CHARACTERS),
  }),
  fields: { anythingElse: { type: 'textarea', label: l => l.anythingElseLabel } },
  text: {
    en: {
      title: 'Anything else',
      anythingElseLabel: 'Is there anything else you want to tell us? (optional)',
      errors: { anythingElse: { [ErrorCode.CONTAINS_INVALID_CHARACTERS]: 'Your answer must not include < or >' } },
    },
    cy: {
      title: 'Unrhyw beth arall',
      anythingElseLabel: 'A oes unrhyw beth arall yr hoffech ei ddweud wrthym? (dewisol)',
      errors: {
        anythingElse: { [ErrorCode.CONTAINS_INVALID_CHARACTERS]: 'Ni ddylai eich ateb gynnwys < neu >' },
      },
    },
  },
});
