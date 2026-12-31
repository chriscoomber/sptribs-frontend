/**
 * What a confirmation page is made of.
 */
import { InformationPage, PagePath, PageText } from '../page';

import { ConfirmationController } from './ConfirmationController';

/** Shown once the user has submitted, with their case number. */
export interface ConfirmationPage<Answers> extends InformationPage<typeof ConfirmationController> {
  /** The answers that the template uses. Submitting clears the others, so this page can't show them. */
  answersToShow: (keyof Answers)[];
}

/** The wording that the template needs, as well as the title and any paragraphs. */
interface ConfirmationText extends PageText {
  /** Shown above the case number. */
  caseNumberLabel: string;
  /** Goes between each four digits of the case number. */
  caseNumberSeparator: string;
}

/** Creates a confirmation page. */
export const defineConfirmationPage = <Answers, Text extends ConfirmationText>(page: {
  path: PagePath;
  text: { en: Text; cy: NoInfer<Text> };
  /** Default: none. */
  answersToShow?: (keyof Answers)[];
  /** Only needed if the page has to show something that the default template can't. */
  template?: string;
}): ConfirmationPage<Answers> => ({
  template: 'confirmation/confirmation-page',
  controller: ConfirmationController,
  answersToShow: [],
  ...page,
});
