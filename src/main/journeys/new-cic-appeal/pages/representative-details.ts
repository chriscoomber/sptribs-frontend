import { z } from 'zod';

import { ErrorCode } from '../../../journey/error-codes';
import { QuestionPage, defineQuestionPage } from '../../../journey/page';
import { requiredEmailAddress, requiredPhoneNumber, requiredPlainText } from '../../../journey/schemas';

export interface RepresentativeDetailsAnswers {
  representativeFullName: string;
  representativeOrganisationName: string;
  representativeContactNumber: string;
  representativeEmailAddress: string;
}

export const REPRESENTATIVE_DETAILS: QuestionPage<RepresentativeDetailsAnswers> = defineQuestionPage({
  path: '/representative-details',
  schema: z.object({
    representativeFullName: requiredPlainText,
    representativeOrganisationName: requiredPlainText,
    representativeContactNumber: requiredPhoneNumber,
    representativeEmailAddress: requiredEmailAddress,
  }),
  fields: {
    representativeFullName: { type: 'text', label: l => l.fullNameLabel },
    representativeOrganisationName: { type: 'text', label: l => l.organisationNameLabel },
    representativeContactNumber: { type: 'text', label: l => l.contactNumberLabel, hint: l => l.contactNumberHint },
    representativeEmailAddress: { type: 'text', label: l => l.emailAddressLabel, hint: l => l.emailAddressHint },
  },
  text: {
    en: {
      title: "Representative's Details",
      paragraphs: [
        'Please enter details of the representative as stated on your tribunal form.',
        'We will only use these details to contact this representative about this appeal.',
      ],
      fullNameLabel: 'Full name',
      organisationNameLabel: 'Organisation or business name',
      contactNumberLabel: 'Contact number',
      contactNumberHint: 'Enter a contact number in the correct format, like 01632 960 001 or 07700 900 982',
      emailAddressLabel: 'Email address',
      emailAddressHint: 'Enter an email address in the correct format, like name@example.com',
      errors: {
        representativeFullName: {
          [ErrorCode.REQUIRED]: 'Enter full name of the representative',
          [ErrorCode.CONTAINS_MARKDOWN_LINK]: 'Full name must not include a link',
          [ErrorCode.CONTAINS_INVALID_CHARACTERS]: 'Full name must not include HTML',
        },
        representativeOrganisationName: {
          [ErrorCode.REQUIRED]: 'Enter organisation or business name of the representative',
          [ErrorCode.CONTAINS_MARKDOWN_LINK]: 'Organisation or business name must not include a link',
          [ErrorCode.CONTAINS_INVALID_CHARACTERS]: 'Organisation or business name must not include HTML',
        },
        representativeContactNumber: {
          [ErrorCode.REQUIRED]: 'Enter a contact number of the representative',
          [ErrorCode.INVALID]: 'Enter a contact number in the correct format',
        },
        representativeEmailAddress: {
          [ErrorCode.REQUIRED]: 'Enter an email address of the representative',
          [ErrorCode.INVALID]: 'Enter an email address in the correct format',
        },
      },
    },
    cy: {
      title: 'Manylion y cynrychiolydd',
      paragraphs: [
        'Rhowch fanylion y cynrychiolydd fel y’u nodir ar eich ffurflen tribiwnlys.',
        'Byddwn ond yn defnyddio’r manylion hyn i gysylltu â’r cynrychiolydd ynghylch yr apêl hon.',
      ],
      fullNameLabel: 'Enw llawn',
      organisationNameLabel: 'Enw’r sefydliad neu’r busnes',
      contactNumberLabel: 'Rhif cyswllt',
      contactNumberHint: 'Rhowch rif cyswllt yn y fformat cywir, fel 01632 960 001 neu 07700 900 982',
      emailAddressLabel: 'Cyfeiriad e-bost',
      emailAddressHint: 'Rhowch gyfeiriad e-bost yn y fformat cywir, fel enw@enghraifft.com',
      errors: {
        representativeFullName: {
          [ErrorCode.REQUIRED]: 'Rhowch enw llawn y cynrychiolydd',
          [ErrorCode.CONTAINS_MARKDOWN_LINK]: "Ni ddylai'r enw llawn gynnwys dolen",
          [ErrorCode.CONTAINS_INVALID_CHARACTERS]: "Ni ddylai'r enw llawn gynnwys HTML",
        },
        representativeOrganisationName: {
          [ErrorCode.REQUIRED]: 'Rhowch enw busnes neu sefydliad y cynrychiolydd',
          [ErrorCode.CONTAINS_MARKDOWN_LINK]: 'Ni ddylai’r enw busnes neu sefydliad gynnwys dolen',
          [ErrorCode.CONTAINS_INVALID_CHARACTERS]: 'Ni ddylai’r enw busnes neu sefydliad gynnwys HTML',
        },
        representativeContactNumber: {
          [ErrorCode.REQUIRED]: 'Rhowch rif cyswllt y cynrychiolydd',
          [ErrorCode.INVALID]: 'Nodwch rif cyswllt yn y fformat cywir',
        },
        representativeEmailAddress: {
          [ErrorCode.REQUIRED]: 'Rhowch gyfeiriad e-bost y cynrychiolydd',
          [ErrorCode.INVALID]: 'Rhowch gyfeiriad e-bost yn y fformat cywir',
        },
      },
    },
  },
});
