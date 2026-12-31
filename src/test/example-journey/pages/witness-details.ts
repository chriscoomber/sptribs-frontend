import { z } from 'zod';

import { ErrorCode } from '../../../main/journey/error-codes';
import { QuestionPage, defineQuestionPage } from '../../../main/journey/page';
import { requiredText } from '../../../main/journey/schemas';

export interface WitnessDetailsAnswers {
  witnessName: string;
  witnessPhoneNumber: string;
}

export const WITNESS_DETAILS: QuestionPage<WitnessDetailsAnswers> = defineQuestionPage({
  path: '/parking-appeal/witness-details',
  schema: z.object({ witnessName: requiredText, witnessPhoneNumber: requiredText }),
  fields: {
    witnessName: { type: 'text', label: l => l.witnessNameLabel },
    witnessPhoneNumber: { type: 'text', label: l => l.witnessPhoneNumberLabel },
  },
  text: {
    en: {
      title: 'Witness details',
      witnessNameLabel: 'Witness’s full name',
      witnessPhoneNumberLabel: 'Witness’s phone number',
      errors: {
        witnessName: { [ErrorCode.REQUIRED]: 'Enter the witness’s full name' },
        witnessPhoneNumber: { [ErrorCode.REQUIRED]: 'Enter the witness’s phone number' },
      },
    },
    cy: {
      title: 'Manylion y tyst',
      witnessNameLabel: 'Enw llawn y tyst',
      witnessPhoneNumberLabel: 'Rhif ffôn y tyst',
      errors: {
        witnessName: { [ErrorCode.REQUIRED]: 'Nodwch enw llawn y tyst' },
        witnessPhoneNumber: { [ErrorCode.REQUIRED]: 'Nodwch rif ffôn y tyst' },
      },
    },
  },
});
