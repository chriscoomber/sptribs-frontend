/**
 * What a confirmation page is made of.
 */
import type { Language } from '../../steps/common/common.content';
import { InformationPage, PagePath, PageText } from '../page';

import { ConfirmationController } from './ConfirmationController';

/** Shown once the user has submitted, with their case number. */
export interface ConfirmationPage<Answers> extends InformationPage<typeof ConfirmationController> {
  text: { en: ConfirmationText; cy: ConfirmationText };
  /**
   * The answers that the template uses. Every answer is cleared from the session once it has been submitted to CCD, apart
   * from these.
   */
  answersToKeep: (keyof Answers)[];
  /** Converts the CCD case ID, which is 16 digits, to the case number that users see. */
  formatCaseNumber: (caseId: string, language: Language) => string;
}

/** The wording that the template needs, as well as the title and any paragraphs. */
interface ConfirmationText extends PageText {
  /** Shown above the case number. */
  caseNumberLabel: string;
}

/** Creates a confirmation page. */
export const defineConfirmationPage = <Answers, Text extends ConfirmationText>(page: {
  path: PagePath;
  text: { en: Text; cy: NoInfer<Text> };
  /** The answers that the template uses. The others can't be shown, because submitting clears them. Default: none. */
  answersToKeep?: (keyof Answers)[];
  /** Converts the CCD case ID to the case number that users see. Default: show the ID as it is. */
  formatCaseNumber?: (caseId: string, language: Language) => string;
  /** Only needed if the page has to show something that the default template can't. */
  template?: string;
}): ConfirmationPage<Answers> => ({
  template: 'confirmation/confirmation-page',
  controller: ConfirmationController,
  answersToKeep: [],
  formatCaseNumber: caseId => caseId,
  ...page,
});
