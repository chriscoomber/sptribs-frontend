import { z } from 'zod';

import { CaseDate } from '../../../app/case/case';
import { ErrorCode } from '../../../journey/error-codes';
import { QuestionPage, defineQuestionPage } from '../../../journey/page';
import { filledInDate, realDate, trimDate } from '../../../journey/schemas';

export interface CicaDecisionDateAnswers {
  initialCicaDecisionDate: CaseDate;
}

export const CICA_DECISION_DATE: QuestionPage<CicaDecisionDateAnswers> = defineQuestionPage({
  path: '/cica-decision-date',
  schema: z.object({
    initialCicaDecisionDate: filledInDate.pipe(realDate).transform(trimDate),
  }),
  fields: {
    initialCicaDecisionDate: {
      type: 'date',
      label: l => l.decisionDateLabel,
      hint: l => l.decisionDateHint,
      values: [
        {
          name: 'day',
          label: l => l.dateFormat['day'],
          classes: 'govuk-input--width-2',
          attributes: { maxLength: 2, pattern: '[0-9]*', inputMode: 'numeric' },
        },
        {
          name: 'month',
          label: l => l.dateFormat['month'],
          classes: 'govuk-input--width-2',
          attributes: { maxLength: 2, pattern: '[0-9]*', inputMode: 'numeric' },
        },
        {
          name: 'year',
          label: l => l.dateFormat['year'],
          classes: 'govuk-input--width-4',
          attributes: { maxLength: 4, pattern: '[0-9]*', inputMode: 'numeric' },
        },
      ],
    },
  },
  text: {
    en: {
      title: 'Enter the date of your Criminal Injuries Compensation Authority initial review decision letter',
      hint: 'You can find this on your CICA initial review decision letter',
      decisionDateLabel: 'Date of CICA initial review decision letter',
      decisionDateHint: 'For example, 31 3 2026',
      errors: {
        initialCicaDecisionDate: {
          [ErrorCode.REQUIRED]: 'Enter date of CICA initial review decision letter',
          [ErrorCode.INCOMPLETE_DAY]: 'Date of CICA initial review decision letter must include a day',
          [ErrorCode.INCOMPLETE_MONTH]: 'Date of CICA initial review decision letter must include a month',
          [ErrorCode.INCOMPLETE_YEAR]: 'Date of CICA initial review decision letter must include a year',
          [ErrorCode.INCOMPLETE_DAY_AND_MONTH]:
            'Date of CICA initial review decision letter must include a day and month',
          [ErrorCode.INCOMPLETE_DAY_AND_YEAR]:
            'Date of CICA initial review decision letter must include a day and year',
          [ErrorCode.INCOMPLETE_MONTH_AND_YEAR]:
            'Date of CICA initial review decision letter must include a month and year',
          [ErrorCode.INVALID]: 'Date of CICA initial review decision letter must be a real date',
          [ErrorCode.INVALID_DAY]: 'Date of CICA initial review decision letter must include a valid day',
          [ErrorCode.INVALID_MONTH]: 'Date of CICA initial review decision letter must include a valid month',
          [ErrorCode.INVALID_YEAR]: 'Date of CICA initial review decision letter must include a valid year',
        },
      },
    },
    cy: {
      title:
        'Rhowch ddyddiad eich llythyr adolygiad cychwynnol o benderfyniad yr Awdurdod Digolledu am Anafiadau Troseddol (CICA)',
      hint: 'Gallwch ddod o hyd iddo ar eich llythyr adolygiad cychwynnol o benderfyniad CICA',
      decisionDateLabel: 'Dyddiad llythyr adolygiad cychwynnol o benderfyniad CICA',
      decisionDateHint: 'Er enghraifft, 31 3 2026',
      errors: {
        initialCicaDecisionDate: {
          [ErrorCode.REQUIRED]: 'Nodwch ddyddiad y llythyr adolygiad cychwynnol o benderfyniad CICA',
          [ErrorCode.INCOMPLETE_DAY]:
            'Rhaid i ddyddiad y llythyr adolygiad cychwynnol o benderfyniad CICA gynnwys diwrnod',
          [ErrorCode.INCOMPLETE_MONTH]:
            'Rhaid i ddyddiad y llythyr adolygiad cychwynnol o benderfyniad CICA gynnwys mis',
          [ErrorCode.INCOMPLETE_YEAR]:
            'Rhaid i ddyddiad y llythyr adolygiad cychwynnol o benderfyniad CICA gynnwys blwyddyn',
          [ErrorCode.INCOMPLETE_DAY_AND_MONTH]:
            'Rhaid i ddyddiad y llythyr adolygiad cychwynnol o benderfyniad CICA gynnwys diwrnod a mis',
          [ErrorCode.INCOMPLETE_DAY_AND_YEAR]:
            'Rhaid i ddyddiad y llythyr adolygiad cychwynnol o benderfyniad CICA gynnwys diwrnod a blwyddyn',
          [ErrorCode.INCOMPLETE_MONTH_AND_YEAR]:
            'Rhaid i ddyddiad y llythyr adolygiad cychwynnol o benderfyniad CICA gynnwys mis a blwyddyn',
          [ErrorCode.INVALID]:
            'Rhaid i ddyddiad y llythyr adolygiad cychwynnol o benderfyniad CICA fod yn ddyddiad go iawn',
          [ErrorCode.INVALID_DAY]:
            'Rhaid i ddyddiad y llythyr adolygiad cychwynnol o benderfyniad CICA gynnwys diwrnod dilys',
          [ErrorCode.INVALID_MONTH]:
            'Rhaid i ddyddiad y llythyr adolygiad cychwynnol o benderfyniad CICA gynnwys mis dilys',
          [ErrorCode.INVALID_YEAR]:
            'Rhaid i ddyddiad y llythyr adolygiad cychwynnol o benderfyniad CICA gynnwys blwyddyn ddilys',
        },
      },
    },
  },
});
