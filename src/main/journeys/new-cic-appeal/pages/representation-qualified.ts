import { z } from 'zod';

import { YesOrNo } from '../../../app/case/definition';
import { ErrorCode } from '../../../journey/error-codes';
import { QuestionPage, defineQuestionPage } from '../../../journey/page';
import { requiredYesOrNo } from '../../../journey/schemas';

export interface RepresentationQualifiedAnswers {
  representationQualified: YesOrNo;
}

export const REPRESENTATION_QUALIFIED: QuestionPage<RepresentationQualifiedAnswers> = defineQuestionPage({
  path: '/representation-qualified',
  schema: z.object({
    representationQualified: requiredYesOrNo,
  }),
  fields: {
    representationQualified: {
      type: 'radios',
      label: l => l.title,
      hint: l => l.qualifiedHint,
      isPageHeading: true,
      values: [
        { label: l => l.yesLabel, value: YesOrNo.YES },
        { label: l => l.noLabel, value: YesOrNo.NO },
      ],
    },
  },
  text: {
    en: {
      title: 'Is the named representative legally qualified?',
      qualifiedHint: 'A solicitor or a barrister are legally qualified representatives.',
      yesLabel: 'Yes',
      noLabel: 'No',
      errors: {
        representationQualified: {
          [ErrorCode.REQUIRED]: 'You must select an answer before you can proceed further',
        },
      },
    },
    cy: {
      title: 'A yw’r cynrychiolydd a enwyd wedi cymhwyso yn y gyfraith?',
      qualifiedHint: 'Mae cyfreithwyr neu fargyfreithwyr yn gynrychiolwyr sydd wedi cymhwyso yn y gyfraith.',
      yesLabel: 'Ydy',
      noLabel: 'Nac ydy',
      errors: {
        representationQualified: {
          [ErrorCode.REQUIRED]: 'Rhaid i chi ddewis ateb cyn y gallwch symud ymlaen',
        },
      },
    },
  },
});
