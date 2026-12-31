import { z } from 'zod';

import { ErrorCode } from '../../../main/journey/error-codes';
import { QuestionPage, defineQuestionPage } from '../../../main/journey/page';
import { requiredText } from '../../../main/journey/schemas';
import type { ParkingAnswers } from '../journey';

export const WITNESS_DETAILS: QuestionPage<Pick<ParkingAnswers, 'witnessName'>> = defineQuestionPage({
  path: '/parking-appeal/witness-details',
  schema: z.object({ witnessName: requiredText }),
  fields: { witnessName: { type: 'text', label: l => l.witnessNameLabel } },
  text: {
    en: {
      title: 'Witness details',
      witnessNameLabel: 'Witness’s full name',
      errors: { witnessName: { [ErrorCode.REQUIRED]: 'Enter the witness’s full name' } },
    },
    cy: {
      title: 'Manylion y tyst',
      witnessNameLabel: 'Enw llawn y tyst',
      errors: { witnessName: { [ErrorCode.REQUIRED]: 'Nodwch enw llawn y tyst' } },
    },
  },
});
