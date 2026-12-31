import { z } from 'zod';

import { YesOrNo } from '../../../main/app/case/definition';
import { ErrorCode } from '../../../main/journey/error-codes';
import { QuestionPage, defineQuestionPage } from '../../../main/journey/page';
import { requiredYesOrNo } from '../../../main/journey/schemas';
import type { ParkingAnswers } from '../journey';

/** The answer to this decides whether the next page is shown. That rule is in `journey.ts`. */
export const HAS_WITNESS: QuestionPage<Pick<ParkingAnswers, 'hasWitness'>> = defineQuestionPage({
  path: '/parking-appeal/has-witness',
  schema: z.object({ hasWitness: requiredYesOrNo }),
  fields: {
    hasWitness: {
      type: 'radios',
      label: l => l.title,
      isPageHeading: true,
      values: [
        { label: l => l.yes, value: YesOrNo.YES },
        { label: l => l.no, value: YesOrNo.NO },
      ],
    },
  },
  text: {
    en: {
      title: 'Did anyone see where you parked?',
      errors: { hasWitness: { [ErrorCode.REQUIRED]: 'Select yes if anyone saw where you parked' } },
    },
    cy: {
      title: 'A welodd unrhyw un ble wnaethoch chi barcio?',
      errors: { hasWitness: { [ErrorCode.REQUIRED]: 'Dewiswch do os gwelodd rhywun ble wnaethoch chi barcio' } },
    },
  },
});
