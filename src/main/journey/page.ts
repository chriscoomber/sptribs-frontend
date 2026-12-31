/**
 * What a page of a journey is made of: its path, wording, questions, validation and controller.
 */
import { z } from 'zod';

import { FormField } from '../app/form/Form';

import type { PageController } from './PageController';
import { ErrorCode } from './error-codes';
import type { Journey } from './journey';

export type PagePath = `/${string}`;

/**
 * The class that handles requests for a page. It extends `PageController`, or is `PageController` itself.
 *
 * `JourneyAnswers` has every question in the journey, not only the ones on the page.
 */
export type ControllerClass<JourneyAnswers> = new (
  journey: Journey<JourneyAnswers>,
  page: Page<JourneyAnswers>
) => PageController<JourneyAnswers>;

/** What every page has. */
interface BasePage<Controller> {
  /** The whole path, including any part that the journey's pages share, such as `/parking-appeal/your-details`. */
  path: PagePath;
  text: { en: PageText; cy: PageText };
  /** The name of the Nunjucks template that shows the page. */
  template: string;
  /**
   * The class that handles requests for this page, if it does more than ask questions. See {@link ControllerClass}.
   *
   * Some kinds of page set this themselves, such as those made with `defineUploadPage`. A journey can also have its own
   * controllers, which go in the journey's folder.
   *
   * Default: `PageController`.
   */
  controller?: Controller;
}

/** A page that asks nothing, so it never stops users reaching later pages. */
export interface InformationPage<Controller = never> extends BasePage<Controller> {
  /** Never set. It stops a page that asks questions being used as an information page, which would skip type checks. */
  fields?: undefined;
}

/**
 * A page that asks questions. Users can't go past it until they have submitted valid answers, unless the journey's
 * `showWhen` hides it from them.
 *
 * `Answers` has the questions on this page, and the type of each answer. `Controller` is only needed if the page has its
 * own controller.
 */
export interface QuestionPage<Answers, Controller = never> extends BasePage<Controller> {
  /**
   * Validates what the user entered, and parses it into the answers that are kept. Errors must be an {@link ErrorCode}.
   * Answers are stored in the session as JSON, so they can't be things like a `Date`.
   */
  schema: z.ZodType<Answers>;
  /** How to show each question. If a user's POST request has anything that isn't listed here, it is ignored. */
  fields: { [Question in keyof Answers]: FormField };
}

/** Any page of a journey. A page usually asks only some of the journey's questions, so its answers are `Partial`. */
export type Page<Answers> =
  QuestionPage<Partial<Answers>, ControllerClass<Answers>> | InformationPage<ControllerClass<Answers>>;

export const isQuestionPage = <Answers>(
  page: Page<Answers>
): page is QuestionPage<Partial<Answers>, ControllerClass<Answers>> => 'schema' in page;

/** Shows the title and then the questions, which is all that most pages need. */
const DEFAULT_TEMPLATE = 'journey-page';

/** A page's wording in one language. Labels and hints can use any other names, which `fields` and templates look up. */
export interface PageText {
  /**
   * Shown in the title of the browser's tab, and as the heading at the top of the page.
   *
   * If a page asks only one question, the question itself should be the heading, so that it isn't shown twice. To do that,
   * give its field `label: l => l.title` and `isPageHeading: true`. The page then leaves out its own heading.
   */
  title: string;
  /** Shown in grey under the title. */
  hint?: string;
  /** Shown as normal text under the title and hint. */
  paragraphs?: string[];
  /** The wording on the button at the end of the page, if it isn't "Continue". */
  continue?: string;
  [name: string]: unknown;
}

/**
 * Wording for a page that asks questions. Every question needs an entry in `errors`.
 *
 * The functions that create pages, such as `defineQuestionPage`, use this as an extra type check.
 */
export type QuestionPageText<Answers> = PageText & {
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
 * If the page has to do more than ask questions, write a class that extends `PageController`, and name it here:
 *
 *     export const YOUR_NAME: QuestionPage<YourNameAnswers, typeof YourNameController> = defineQuestionPage({
 *       controller: YourNameController,
 *       ...
 *     });
 *
 * It doesn't compile if a question is missing from the schema, fields or error wording, or if the Welsh text is missing
 * something that the English has. `NoInfer` is what makes English the one that Welsh is compared with.
 */
export const defineQuestionPage = <Answers, Text extends QuestionPageText<Answers>, Controller = never>(page: {
  path: PagePath;
  schema: z.ZodType<Answers>;
  fields: { [Question in keyof Answers]-?: FormField };
  text: { en: Text; cy: NoInfer<Text> };
  /** Only needed if the page has to show something that the default template can't. */
  template?: string;
  /** Only needed if the page has to do more than ask questions. */
  controller?: Controller;
}): QuestionPage<Answers, Controller> => ({ template: DEFAULT_TEMPLATE, ...page });

/** Creates a page that asks nothing, with the same check on the Welsh text. */
export const defineInformationPage = <Text extends PageText, Controller = never>(page: {
  path: PagePath;
  text: { en: Text; cy: NoInfer<Text> };
  /** Only needed if the page has to show something that the default template can't. */
  template?: string;
  /** Only needed if the page has to do more than show information. */
  controller?: Controller;
}): InformationPage<Controller> => ({ template: DEFAULT_TEMPLATE, ...page });
