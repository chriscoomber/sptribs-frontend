/**
 * What a page of a journey is made of: its path, wording, questions and validation.
 */
import { z } from 'zod';

import { FormField } from '../app/form/Form';

import { ErrorCode } from './error-codes';

export type PagePath = `/${string}`;

/** A page's wording in one language. Labels and hints can use any other names, which `fields` and templates look up. */
export interface PageText {
  title: string;
  [name: string]: unknown;
}

/** What every page has. */
interface BasePage {
  /** The whole path, including any part that the journey's pages share, such as `/parking-appeal/your-details`. */
  path: PagePath;
  text: { en: PageText; cy: PageText };
  /** The name of the Nunjucks template that shows the page. */
  template: string;
}

/** A page that asks nothing, so it never stops users reaching later pages. */
export interface InformationPage extends BasePage {
  /** Never set. It stops a page that asks questions being used as an information page, which would skip type checks. */
  fields?: undefined;
}

/**
 * A page that asks questions. Users can't go past it until they have submitted valid answers, unless the journey's
 * `showWhen` hides it from them.
 *
 * `Answers` has the questions on this page, and the type of each answer.
 */
export interface QuestionPage<Answers> extends BasePage {
  /**
   * Validates what the user entered, and parses it into the answers that are kept. Errors must be an {@link ErrorCode}.
   * Answers are stored in the session as JSON, so they can't be things like a `Date`.
   */
  schema: z.ZodType<Answers>;
  /** How to show each question. If a user's POST request has anything that isn't listed here, it is ignored. */
  fields: { [Question in keyof Answers]: FormField };
}

/** Any page of a journey. A page usually asks only some of the journey's questions, so its answers are `Partial`. */
export type Page<Answers> = QuestionPage<Partial<Answers>> | InformationPage;

export const isQuestionPage = <Answers>(page: Page<Answers>): page is QuestionPage<Partial<Answers>> =>
  'schema' in page;

/** Shows the title and then the questions, which is all that most pages need. */
const DEFAULT_TEMPLATE = 'journey-page';

/**
 * Wording for a page that asks questions. Every question needs an entry in `errors`.
 *
 * This is only used in this file, by `defineQuestionPage`, as an extra type check.
 */
type QuestionPageText<Answers> = PageText & {
  errors: { [Question in keyof Answers]-?: Partial<Record<ErrorCode, string>> };
};

/**
 * Creates a page that asks questions. Declare the page's answers first, and use them in the type of the page:
 *
 *     export interface YourNameAnswers {
 *       fullName: string;
 *     }
 *
 *     export const YOUR_NAME: QuestionPage<YourNameAnswers> = defineQuestionPage({ ... });
 *
 * It doesn't compile if a question is missing from the schema, fields or error wording, or if the Welsh text is missing
 * something that the English has. `NoInfer` is what makes English the one that Welsh is compared with.
 */
export const defineQuestionPage = <Answers, Text extends QuestionPageText<Answers>>(page: {
  path: PagePath;
  schema: z.ZodType<Answers>;
  fields: { [Question in keyof Answers]-?: FormField };
  text: { en: Text; cy: NoInfer<Text> };
  /** Only needed if the page has to show something that the default template can't. */
  template?: string;
}): QuestionPage<Answers> => ({ template: DEFAULT_TEMPLATE, ...page });

/** Creates a page that asks nothing, with the same check on the Welsh text. */
export const defineInformationPage = <Text extends PageText>(page: {
  path: PagePath;
  text: { en: Text; cy: NoInfer<Text> };
  /** Only needed if the page has to show something that the default template can't. */
  template?: string;
}): InformationPage => ({ template: DEFAULT_TEMPLATE, ...page });
