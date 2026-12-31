import { InformationPage, defineInformationPage } from '../../../main/journey/page';

/**
 * This is the check your answers page because `journey.ts` gives it as `checkYourAnswers`. For now it only shows its
 * title. Listing the answers and submitting them will be added in a later piece of work.
 */
export const CHECK_YOUR_ANSWERS: InformationPage = defineInformationPage({
  path: '/parking-appeal/check-your-answers',
  text: { en: { title: 'Check your answers' }, cy: { title: 'Gwiriwch eich atebion' } },
});
