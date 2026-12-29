import { TranslationFn } from '../../app/controller/GetController';

export const en = {
  title: 'You were signed out to protect your privacy',
  line1: 'Your application was inactive for more than 20 minutes so you were signed out.',
  line2: 'STRING_PLACEHOLDER If you have not submitted your appeal, you’ll need to start it again.',
};

export const cy: typeof en = {
  title: 'Cawsoch eich allgofnodi i amddiffyn eich preifatrwydd',
  line1: "Ni chafodd unrhyw beth ei wneud i'ch cais am dros 20 munud, felly cawsoch eich allgofnodi.",
  line2: 'STRING_PLACEHOLDER Os nad ydych wedi cyflwyno eich apêl, bydd angen i chi ei dechrau eto.',
};

const languages = {
  en,
  cy,
};

export const generateContent: TranslationFn = content => {
  return languages[content.language];
};
