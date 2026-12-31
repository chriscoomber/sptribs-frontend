import { InformationPage, defineInformationPage } from '../../../journey/page';

/** For now this only shows its title. The case number and the rest will be added in a later piece of work. */
export const APPLICATION_SUBMITTED: InformationPage = defineInformationPage({
  path: '/application-submitted',
  text: { en: { title: 'Tribunal form sent' }, cy: { title: 'Ffurflen y tribiwnlys wedi’i hanfon' } },
});
