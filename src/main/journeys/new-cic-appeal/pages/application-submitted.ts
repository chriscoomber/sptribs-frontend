import { ConfirmationPage, defineConfirmationPage } from '../../../journey/confirmation/confirmation-page';
import type { CicAnswers } from '../journey';

export const APPLICATION_SUBMITTED: ConfirmationPage<CicAnswers> = defineConfirmationPage({
  path: '/application-submitted',
  // Shows the email address, and asks for feedback.
  template: 'new-cic-appeal/pages/application-submitted',
  answersToKeep: ['subjectEmailAddress'],
  // Splits it into groups of four digits, such as `1234 - 5678 - 1234 - 5678`. In Welsh, there are no spaces.
  formatCaseNumber: (caseId, language) => caseId.match(/.{1,4}/g)?.join(language === 'cy' ? '-' : ' - ') ?? caseId,
  text: {
    en: {
      title: 'Tribunal form sent',
      caseNumberLabel: 'HMCTS Number:',
      paragraphs: ['Your tribunal form and related documents have been sent.'],
      whatHappensNext: (email: string) => `An email will be sent to ${email}, that explains what happens next.`,
      feedbackTitle: 'Feedback',
      feedbackHeading: 'We would like to hear your thoughts',
      feedbackText: 'Complete this short 5-minutes survey to help improve our services for you and others',
      feedbackLink: 'Please leave your feedback (opens in a new tab)',
      closeAndExit: 'Close and exit',
    },
    cy: {
      title: 'Ffurflen y tribiwnlys wedi’i hanfon',
      caseNumberLabel: 'Rhif GLlTEF:',
      paragraphs: ['Mae ffurflenni’r tribiwnlys a’ch dogfennau perthnasol wedi’u hanfon.'],
      whatHappensNext: (email: string) => `Fe anfonir neges e-bost i ${email}, i esbonio beth fydd yn digwydd nesaf.`,
      feedbackTitle: 'Adborth',
      feedbackHeading: 'Hoffwn glywed eich barn',
      feedbackText:
        'Llenwch yr arolwg byr hwn, sy’n cymryd 5 munud i’w lenwi, i’n helpu i wella ein gwasanaethau i chi a phobl eraill',
      feedbackLink: 'Rhowch eich adborth os gwelwch yn dda (yn agor mewn tab newydd)',
      closeAndExit: 'Cau ac ymadael',
    },
  },
});
