import { z } from 'zod';

import { ErrorCode } from '../../../main/journey/error-codes';
import { QuestionPage, defineQuestionPage } from '../../../main/journey/page';
import { filledInDate, realDate, requiredText } from '../../../main/journey/schemas';
import type { ParkingAnswers } from '../journey';

/** A page with two questions. `Pick` says which of the journey's questions they are. */
export const YOUR_DETAILS: QuestionPage<Pick<ParkingAnswers, 'fullName' | 'dateOfBirth'>> = defineQuestionPage({
  path: '/parking-appeal/your-details',
  schema: z.object({
    fullName: requiredText.transform(name => name.trim()),
    // `pipe` means "and then": the date is only checked to be real once all three boxes have something in them.
    dateOfBirth: filledInDate.pipe(realDate),
  }),
  fields: {
    // `l` is the page's text in the user's language, along with the wording that all pages share.
    fullName: { type: 'text', label: l => l.fullNameLabel },
    dateOfBirth: {
      type: 'date',
      label: l => l.dateOfBirthLabel,
      hint: l => l.dateOfBirthHint,
      values: [
        { name: 'day', label: l => l.dateFormat['day'], classes: 'govuk-input--width-2' },
        { name: 'month', label: l => l.dateFormat['month'], classes: 'govuk-input--width-2' },
        { name: 'year', label: l => l.dateFormat['year'], classes: 'govuk-input--width-4' },
      ],
    },
  },
  text: {
    en: {
      title: 'Your details',
      fullNameLabel: 'Full name',
      dateOfBirthLabel: 'Date of birth',
      dateOfBirthHint: 'For example, 27 3 1980',
      errors: {
        fullName: { [ErrorCode.REQUIRED]: 'Enter your full name' },
        dateOfBirth: {
          [ErrorCode.REQUIRED]: 'Enter your date of birth',
          [ErrorCode.INCOMPLETE_DAY]: 'Date of birth must include a day',
          [ErrorCode.INCOMPLETE_MONTH]: 'Date of birth must include a month',
          [ErrorCode.INCOMPLETE_YEAR]: 'Date of birth must include a year',
          [ErrorCode.INCOMPLETE_DAY_AND_MONTH]: 'Date of birth must include a day and month',
          [ErrorCode.INCOMPLETE_DAY_AND_YEAR]: 'Date of birth must include a day and year',
          [ErrorCode.INCOMPLETE_MONTH_AND_YEAR]: 'Date of birth must include a month and year',
          [ErrorCode.INVALID]: 'Date of birth must be a real date',
          [ErrorCode.INVALID_DAY]: 'Date of birth must include a real day',
          [ErrorCode.INVALID_MONTH]: 'Date of birth must include a real month',
          [ErrorCode.INVALID_YEAR]: 'Date of birth must include a real year',
        },
      },
    },
    cy: {
      title: 'Eich manylion',
      fullNameLabel: 'Enw llawn',
      dateOfBirthLabel: 'Dyddiad geni',
      dateOfBirthHint: 'Er enghraifft, 27 3 1980',
      errors: {
        fullName: { [ErrorCode.REQUIRED]: 'Nodwch eich enw llawn' },
        dateOfBirth: {
          [ErrorCode.REQUIRED]: 'Nodwch eich dyddiad geni',
          [ErrorCode.INCOMPLETE_DAY]: 'Rhaid i’r dyddiad geni gynnwys diwrnod',
          [ErrorCode.INCOMPLETE_MONTH]: 'Rhaid i’r dyddiad geni gynnwys mis',
          [ErrorCode.INCOMPLETE_YEAR]: 'Rhaid i’r dyddiad geni gynnwys blwyddyn',
          [ErrorCode.INCOMPLETE_DAY_AND_MONTH]: 'Rhaid i’r dyddiad geni gynnwys diwrnod a mis',
          [ErrorCode.INCOMPLETE_DAY_AND_YEAR]: 'Rhaid i’r dyddiad geni gynnwys diwrnod a blwyddyn',
          [ErrorCode.INCOMPLETE_MONTH_AND_YEAR]: 'Rhaid i’r dyddiad geni gynnwys mis a blwyddyn',
          [ErrorCode.INVALID]: 'Rhaid i’r dyddiad geni fod yn ddyddiad go iawn',
          [ErrorCode.INVALID_DAY]: 'Rhaid i’r dyddiad geni gynnwys diwrnod go iawn',
          [ErrorCode.INVALID_MONTH]: 'Rhaid i’r dyddiad geni gynnwys mis go iawn',
          [ErrorCode.INVALID_YEAR]: 'Rhaid i’r dyddiad geni gynnwys blwyddyn go iawn',
        },
      },
    },
  },
});
