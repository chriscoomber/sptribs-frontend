import { z } from 'zod';

import { CaseDate } from '../../../app/case/case';
import { ErrorCode } from '../../../journey/error-codes';
import { QuestionPage, defineQuestionPage } from '../../../journey/page';
import {
  dateNotInFuture,
  dateSince1900,
  filledInDate,
  realDate,
  requiredPlainText,
  trimDate,
} from '../../../journey/schemas';

export interface SubjectDetailsAnswers {
  subjectFullName: string;
  subjectDateOfBirth: CaseDate;
}

export const SUBJECT_DETAILS: QuestionPage<SubjectDetailsAnswers> = defineQuestionPage({
  path: '/subject-details',
  // Leaves out the Back link, because this is the first page.
  template: 'new-cic-appeal/pages/subject-details',
  schema: z.object({
    subjectFullName: requiredPlainText,
    subjectDateOfBirth: filledInDate.pipe(realDate).pipe(dateNotInFuture).pipe(dateSince1900).transform(trimDate),
  }),
  fields: {
    subjectFullName: { type: 'text', label: l => l.fullNameLabel },
    subjectDateOfBirth: {
      type: 'date',
      label: l => l.dateOfBirthLabel,
      hint: l => l.dateOfBirthHint,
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
      title: 'Who is the subject of this appeal?',
      hint: 'The subject of an appeal may be you, or the person who you are submitting this tribunal form on behalf of.',
      fullNameLabel: 'Full name',
      dateOfBirthLabel: 'Date of birth',
      dateOfBirthHint: 'For example, 31 3 1980',
      errors: {
        subjectFullName: {
          [ErrorCode.REQUIRED]: 'Enter full name',
          [ErrorCode.CONTAINS_MARKDOWN_LINK]: 'Full name must not include a link',
          [ErrorCode.CONTAINS_INVALID_CHARACTERS]: 'Full name must not include HTML',
        },
        subjectDateOfBirth: {
          [ErrorCode.REQUIRED]: 'Enter date of birth',
          [ErrorCode.INCOMPLETE_DAY]: 'Date of birth must include a day',
          [ErrorCode.INCOMPLETE_MONTH]: 'Date of birth must include a month',
          [ErrorCode.INCOMPLETE_YEAR]: 'Date of birth must include a year',
          [ErrorCode.INCOMPLETE_DAY_AND_MONTH]: 'Date of birth must include a day and month',
          [ErrorCode.INCOMPLETE_DAY_AND_YEAR]: 'Date of birth must include a day and year',
          [ErrorCode.INCOMPLETE_MONTH_AND_YEAR]: 'Date of birth must include a month and year',
          [ErrorCode.INVALID]: 'Date of birth must be a real date',
          [ErrorCode.INVALID_DAY]: 'Date of birth must include a valid day',
          [ErrorCode.INVALID_MONTH]: 'Date of birth must include a valid month',
          [ErrorCode.INVALID_YEAR]: 'Date of birth must include a valid year',
          [ErrorCode.INVALID_DATE_IN_FUTURE]: 'Date of birth must be in the past',
          [ErrorCode.INVALID_DATE_OBSOLETE]: 'Date of birth must be after 31/12/1899',
        },
      },
    },
    cy: {
      title: "Pwy sy'n destun yr apêl hon?",
      hint: "Gall y sawl sy'n destun yr apêl fod yn chi, neu’r unigolyn rydych yn cyflwyno’r ffurflen tribiwnlys hon ar eu rhan.",
      fullNameLabel: 'Enw llawn',
      dateOfBirthLabel: 'Dyddiad geni',
      dateOfBirthHint: 'Er enghraifft, 31 3 1980',
      errors: {
        subjectFullName: {
          [ErrorCode.REQUIRED]: 'Nodwch enw llawn',
          [ErrorCode.CONTAINS_MARKDOWN_LINK]: 'Ni ddylai’r enw llawn gynnwys dolen',
          [ErrorCode.CONTAINS_INVALID_CHARACTERS]: 'Ni ddylai’r enw llawn gynnwys HTML',
        },
        subjectDateOfBirth: {
          [ErrorCode.REQUIRED]: 'Nodwch ddyddiad geni',
          [ErrorCode.INCOMPLETE_DAY]: 'Rhaid i’r dyddiad geni gynnwys diwrnod',
          [ErrorCode.INCOMPLETE_MONTH]: 'Rhaid i’r dyddiad geni gynnwys mis',
          [ErrorCode.INCOMPLETE_YEAR]: 'Rhaid i’r dyddiad geni gynnwys blwyddyn',
          [ErrorCode.INCOMPLETE_DAY_AND_MONTH]: 'Rhaid i’r dyddiad geni gynnwys diwrnod a mis',
          [ErrorCode.INCOMPLETE_DAY_AND_YEAR]: 'Rhaid i’r dyddiad geni gynnwys diwrnod a blwyddyn',
          [ErrorCode.INCOMPLETE_MONTH_AND_YEAR]: 'Rhaid i’r dyddiad geni gynnwys mis a blwyddyn',
          [ErrorCode.INVALID]: 'Rhaid i’r dyddiad geni fod yn ddyddiad go iawn',
          [ErrorCode.INVALID_DAY]: 'Rhaid i’r dyddiad geni gynnwys diwrnod dilys',
          [ErrorCode.INVALID_MONTH]: 'Rhaid i’r dyddiad geni gynnwys mis dilys',
          [ErrorCode.INVALID_YEAR]: 'Rhaid i’r dyddiad geni gynnwys blwyddyn ddilys',
          [ErrorCode.INVALID_DATE_IN_FUTURE]: 'Rhaid i’r dyddiad geni fod yn y gorffennol',
          [ErrorCode.INVALID_DATE_OBSOLETE]: 'Rhaid i’r dyddiad geni fod ar ôl 31/12/1899',
        },
      },
    },
  },
});
