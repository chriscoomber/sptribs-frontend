import { z } from 'zod';

import { YesOrNo } from '../../../app/case/definition';
import { ErrorCode } from '../../../journey/error-codes';
import { QuestionPage, defineQuestionPage } from '../../../journey/page';
import { requiredCheckbox, requiredEmailAddress, requiredPhoneNumber, requiredText } from '../../../journey/schemas';

export interface SubjectContactDetailsAnswers {
  subjectEmailAddress: string;
  subjectContactNumber: string;
  subjectAgreeContact: YesOrNo.YES;
}

export const SUBJECT_CONTACT_DETAILS: QuestionPage<SubjectContactDetailsAnswers> = defineQuestionPage({
  path: '/subject-contact-details',
  schema: z.object({
    subjectEmailAddress: requiredText.transform(value => value.trim()).pipe(requiredEmailAddress),
    subjectContactNumber: requiredText.transform(value => value.trim()).pipe(requiredPhoneNumber),
    subjectAgreeContact: requiredCheckbox,
  }),
  fields: {
    subjectEmailAddress: { type: 'text', label: l => l.emailAddressLabel, hint: l => l.emailAddressHint },
    subjectContactNumber: { type: 'text', label: l => l.contactNumberLabel, hint: l => l.contactNumberHint },
    subjectAgreeContact: {
      type: 'checkboxes',
      values: [{ name: 'subjectAgreeContact', label: l => l.agreeContactLabel, value: YesOrNo.YES }],
    },
  },
  text: {
    en: {
      title: 'Enter contact information',
      paragraphs: ['Please enter your contact details to use for this appeal.'],
      emailAddressLabel: 'Email address',
      emailAddressHint: 'Enter an email address in the correct format, like name@example.com',
      contactNumberLabel: 'Contact number',
      contactNumberHint: 'Enter a contact number in the correct format, like 01632 960 001 or 07700 900 982',
      agreeContactLabel: 'I agree to be contacted about this appeal using the details I have provided',
      errors: {
        subjectEmailAddress: {
          [ErrorCode.REQUIRED]: 'Enter an email address',
          [ErrorCode.INVALID]: 'Enter an email address in the correct format',
        },
        subjectContactNumber: {
          [ErrorCode.REQUIRED]: 'Enter a contact number',
          [ErrorCode.INVALID]: 'Enter a contact number in the correct format',
        },
        subjectAgreeContact: {
          [ErrorCode.REQUIRED]: 'You must agree to be contacted using the details provided to continue',
        },
      },
    },
    cy: {
      title: 'Rhowch fanylion cyswllt',
      paragraphs: ["Rhowch eich manylion cyswllt i'w defnyddio ar gyfer yr apêl hon."],
      emailAddressLabel: 'Cyfeiriad e-bost',
      emailAddressHint: 'Rhowch gyfeiriad e-bost yn y fformat cywir, fel enw@enghraifft.com',
      contactNumberLabel: 'Rhif cyswllt',
      contactNumberHint: 'Rhowch rif cyswllt yn y fformat cywir, fel 01632 960 001 neu 07700 900 982',
      agreeContactLabel:
        "Rwy’n cytuno i’r llys gysylltu â mi am yr apêl hon trwy ddefnyddio’r manylion rwyf wedi'i darparu",
      errors: {
        subjectEmailAddress: {
          [ErrorCode.REQUIRED]: 'Nodwch gyfeiriad e-bost',
          [ErrorCode.INVALID]: 'Rhowch gyfeiriad e-bost yn y fformat cywir',
        },
        subjectContactNumber: {
          [ErrorCode.REQUIRED]: 'Nodwch rif cyswllt',
          [ErrorCode.INVALID]: 'Nodwch rif cyswllt yn y fformat cywir',
        },
        subjectAgreeContact: {
          [ErrorCode.REQUIRED]:
            'Mae’n rhaid i chi gytuno i ni gysylltu â chi trwy ddefnyddio’r manylion a ddarparwyd i barhau',
        },
      },
    },
  },
});
