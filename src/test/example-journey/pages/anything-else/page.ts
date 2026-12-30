import { z } from 'zod';

import { ErrorCode } from '../../../../main/journey/error-codes';
import { definePage } from '../../../../main/journey/page';

/** This question is optional, but the user still has to see the page before they can submit. */
export const anythingElse = definePage({
  url: '/parking-appeal/anything-else',
  schema: z.object({
    anythingElse: z.string({ error: ErrorCode.INVALID }).regex(/^[^<>]*$/, ErrorCode.CONTAINS_INVALID_CHARACTERS),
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
