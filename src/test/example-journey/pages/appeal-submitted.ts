import { ConfirmationPage, defineConfirmationPage } from '../../../main/journey/confirmation/confirmation-page';
import type { ParkingAnswers } from '../journey';

/** Shown after submitting, with the case number. */
export const APPEAL_SUBMITTED: ConfirmationPage<ParkingAnswers> = defineConfirmationPage({
  path: '/parking-appeal/appeal-submitted',
  // Leave this out to show the CCD case ID as it is.
  formatCaseNumber: caseId => `PARKING-${caseId}`,
  text: {
    en: {
      title: 'Appeal submitted',
      caseNumberLabel: 'Your case number:',
      paragraphs: ['We’ll write to you within 10 days.'],
    },
    cy: {
      title: 'Apêl wedi’i chyflwyno',
      caseNumberLabel: 'Rhif eich achos:',
      paragraphs: ['Byddwn yn ysgrifennu atoch o fewn 10 diwrnod.'],
    },
  },
});
