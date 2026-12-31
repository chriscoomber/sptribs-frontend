import { upperFirst } from 'lodash';
import { z } from 'zod';

import { ErrorCode } from '../../../journey/error-codes';
import { QuestionPage, defineQuestionPage } from '../../../journey/page';
import { requiredPlainText } from '../../../journey/schemas';

export interface CicaReferenceNumberAnswers {
  cicaReferenceNumber: string;
}

export const CICA_REFERENCE_NUMBER: QuestionPage<CicaReferenceNumberAnswers> = defineQuestionPage({
  path: '/cica-reference-number',
  schema: z.object({
    // It has to start with G or X. We accept a small letter, but keep it as a capital.
    cicaReferenceNumber: requiredPlainText.regex(/^[GX]/i, ErrorCode.INVALID).transform(value => upperFirst(value)),
  }),
  fields: {
    cicaReferenceNumber: { type: 'text', label: l => l.referenceNumberLabel, hint: l => l.referenceNumberHint },
  },
  text: {
    en: {
      title: 'Enter your Criminal Injuries Compensation Authority Reference Number',
      hint: "You can find this on any correspondence that you've received from CICA",
      referenceNumberLabel: 'CICA reference number',
      referenceNumberHint: 'CICA reference numbers begin with the letter X or G',
      errors: {
        cicaReferenceNumber: {
          [ErrorCode.REQUIRED]: 'Enter CICA reference number',
          [ErrorCode.CONTAINS_MARKDOWN_LINK]: 'CICA reference number must not include a link',
          [ErrorCode.CONTAINS_INVALID_CHARACTERS]: 'CICA reference number must not include HTML',
          [ErrorCode.INVALID]: 'CICA reference number must begin with the letter X or G',
        },
      },
    },
    cy: {
      title: 'Rhowch eich cyfeirnod Awdurdod Digolledu am Anafiadau Troseddol (CICA)',
      hint: "Gallwch ddod o hyd i hwn ar unrhyw ohebiaeth rydych wedi'i derbyn gan CICA",
      referenceNumberLabel: 'Cyfeirnod CICA',
      referenceNumberHint: 'Mae cyfeirnodau CICA yn dechrau gyda’r lythyren X neu G',
      errors: {
        cicaReferenceNumber: {
          [ErrorCode.REQUIRED]: 'Nodwch gyfeirnod CICA',
          [ErrorCode.CONTAINS_MARKDOWN_LINK]: 'Ni ddylai cyfeirnod CICA gynnwys dolen',
          [ErrorCode.CONTAINS_INVALID_CHARACTERS]: 'Ni ddylai cyfeirnod CICA gynnwys HTML',
          [ErrorCode.INVALID]: 'Rhaid i gyfeirnod CICA ddechrau gyda llythyren X neu G',
        },
      },
    },
  },
});
