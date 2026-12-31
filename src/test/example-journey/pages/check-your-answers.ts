import { InformationPage, defineInformationPage } from '../../../main/journey/page';

/**
 * This is the check your answers page because `journey.ts` gives it as `checkYourAnswers`. For now it only shows its
 * title: listing the answers and submitting them comes with the CIC appeal's check your answers page.
 */
export const CHECK_YOUR_ANSWERS: InformationPage = defineInformationPage({
  path: '/parking-appeal/check-your-answers',
  text: { en: { title: 'Check your answers' }, cy: { title: 'Gwiriwch eich atebion' } },
});
