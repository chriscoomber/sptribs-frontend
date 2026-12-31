import languageAssertions from '../../../test/unit/utils/languageAssertions';
import { ResourceReader } from '../../modules/resourcereader/ResourceReader';
import { CommonContent, generatePageContent } from '../common/common.content';

import { form, generateContent } from './content';

jest.mock('../../app/form/validation');

const TRANSLATION_FILE = 'cica-confirm-new';

const resourceLoader = new ResourceReader();
resourceLoader.Loader(TRANSLATION_FILE);

const translations = resourceLoader.getFileContents().translations;
const errors = resourceLoader.getFileContents().errors;

const EN = 'en';
const CY = 'cy';

const enContent = {
  ...translations.en,
  errors: {
    ...errors.en,
  },
};

const cyContent = {
  ...translations.cy,
  errors: {
    ...errors.cy,
  },
};

describe('cica confirm new > content', () => {
  const commonContent = generatePageContent({
    language: EN,
  }) as CommonContent;

  test('should return correct english content', () => {
    languageAssertions(EN, enContent, () => generateContent(commonContent));
  });

  test('should return correct welsh content', () => {
    languageAssertions(CY, cyContent, () => generateContent({ ...commonContent, language: CY }));
  });

  test('should include form configuration', () => {
    const result = generateContent(commonContent);

    expect(result.form).toBe(form);
  });
});
