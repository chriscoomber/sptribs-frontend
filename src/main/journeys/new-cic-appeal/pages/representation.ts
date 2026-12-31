import { z } from 'zod';

import { YesOrNo } from '../../../app/case/definition';
import { ErrorCode } from '../../../journey/error-codes';
import { QuestionPage, defineQuestionPage } from '../../../journey/page';
import { requiredYesOrNo } from '../../../journey/schemas';

export interface RepresentationAnswers {
  representation: YesOrNo;
}

/** Whether there is a representative. If there is, the next two pages ask about them. That rule is in `journey.ts`. */
export const REPRESENTATION: QuestionPage<RepresentationAnswers> = defineQuestionPage({
  path: '/representation',
  schema: z.object({
    representation: requiredYesOrNo,
  }),
  fields: {
    representation: {
      type: 'radios',
      label: l => l.title,
      isPageHeading: true,
      values: [
        { label: l => l.yesLabel, value: YesOrNo.YES },
        { label: l => l.noLabel, value: YesOrNo.NO },
      ],
    },
  },
  text: {
    en: {
      title: 'Is there a representative named on completed tribunal form?',
      yesLabel: 'Yes',
      noLabel: 'No',
      errors: {
        representation: {
          [ErrorCode.REQUIRED]: 'You must select an answer before you can proceed further',
        },
      },
    },
    cy: {
      title: 'A oes cynrychiolydd wedi’i enwi ar y ffurflen tribiwnlys sydd wedi’i llenwi?',
      yesLabel: 'Oes',
      noLabel: 'Nac oes',
      errors: {
        representation: {
          [ErrorCode.REQUIRED]: 'Rhaid i chi ddewis ateb cyn y gallwch symud ymlaen',
        },
      },
    },
  },
});
