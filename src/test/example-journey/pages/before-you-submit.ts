import { InformationPage, defineInformationPage } from '../../../main/journey/page';

/** A page with no questions. The default template shows `line1` under the title. */
export const BEFORE_YOU_SUBMIT: InformationPage = defineInformationPage({
  path: '/parking-appeal/before-you-submit',
  text: {
    en: { title: 'Before you submit', line1: 'You can’t change your appeal after you submit it.' },
    cy: { title: 'Cyn i chi gyflwyno', line1: 'Ni allwch newid eich apêl ar ôl ei chyflwyno.' },
  },
});
