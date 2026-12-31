/**
 * What a check your answers page is made of.
 */
import type { Language } from '../../steps/common/common.content';
import { InformationPage, PagePath, PageText } from '../page';

import { CheckYourAnswersController } from './CheckYourAnswersController';

/** Some answers with a heading above them. */
export interface Section {
  title: string;
  rows: Row[];
}

/** One answer. */
export interface Row {
  label: string;
  /** What the user answered, in words. It's left blank if they didn't. */
  answer?: string;
  /** The page that asks the question. Default: there is no link to change this answer. */
  changeOn?: PagePath;
  /** Leaves out the line under this row, because the next one is about the same thing. Default: false. */
  joinToNext?: boolean;
}

/** The last page before the user submits, where they can check all their answers, and change any of them. */
export interface CheckYourAnswersPage<Answers> extends InformationPage<typeof CheckYourAnswersController> {
  /** What to list, in order. */
  getSections: (answers: Partial<Answers>, language: Language) => Section[];
}

/** The wording that the template needs, as well as the title. */
interface CheckYourAnswersText extends PageText {
  /** The link to change an answer. */
  change: string;
  /** The heading above the declaration. */
  submitTitle: string;
  /** What the user confirms by submitting. */
  declaration: string;
  /** The wording on the button that submits the journey. */
  continue: string;
  /** Shown if the journey can't be submitted. */
  errorSubmitting: string;
}

/**
 * Creates a check your answers page. `getSections` is given:
 * - `answers`: every answer that applies to this user
 * - `text`: the page's wording, in the user's language
 * - `language`: for formatting things such as dates
 */
export const defineCheckYourAnswersPage = <Answers, Text extends CheckYourAnswersText>(page: {
  path: PagePath;
  text: { en: Text; cy: NoInfer<Text> };
  getSections: (answers: Partial<Answers>, text: NoInfer<Text>, language: Language) => Section[];
}): CheckYourAnswersPage<Answers> => ({
  path: page.path,
  text: page.text,
  template: 'check-your-answers/check-your-answers-page',
  controller: CheckYourAnswersController,
  getSections: (answers, language) => page.getSections(answers, page.text[language], language),
});
