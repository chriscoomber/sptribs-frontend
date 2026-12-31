import { InformationPage, defineInformationPage } from '../../../journey/page';

/** For now this only shows its title. Listing the answers and submitting them will be added in a later piece of work. */
export const CHECK_YOUR_ANSWERS: InformationPage = defineInformationPage({
  path: '/check-your-answers',
  text: {
    en: { title: 'Check your answers before submitting your tribunal form' },
    cy: { title: 'Gwiriwch eich atebion cyn cyflwyno eich ffurflen tribiwnlys' },
  },
});
