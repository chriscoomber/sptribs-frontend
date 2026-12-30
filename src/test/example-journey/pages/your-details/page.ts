import { z } from 'zod';

import { isDateInputInvalid, isDateInputNotFilled } from '../../../../main/app/form/validation';
import { ErrorCode } from '../../../../main/journey/error-codes';
import { definePage } from '../../../../main/journey/page';
import { dateWith, requiredText } from '../../../../main/journey/schemas';

export const yourDetails = definePage({
  url: '/parking-appeal/your-details',
  schema: z.object({
    fullName: requiredText.transform(name => name.trim()),
    dateOfBirth: dateWith(isDateInputNotFilled, isDateInputInvalid),
  }),
  fields: {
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
          [ErrorCode.INVALID]: 'Enter a real date of birth',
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
          [ErrorCode.INVALID]: 'Nodwch ddyddiad geni dilys',
        },
      },
    },
  },
});
