/**
 * What a journey is made of: its service name, its pages, in order, and how it is saved in CCD.
 */
import { CcdDetails } from './ccd/ccd-details';
import { CheckYourAnswersPage } from './check-your-answers/check-your-answers-page';
import { ConfirmationPage } from './confirmation/confirmation-page';
import { Page } from './page';

/**
 * A series of pages that someone goes through to complete one task, such as making a type of appeal.
 *
 * This is the only place that says what order the pages come in. The next page, which pages can be opened, and what is
 * saved are all worked out from it.
 *
 * `Answers` has every question in the journey, and the type of each answer.
 */
export interface Journey<Answers> {
  /** Identifies this journey's answers in the session, so it must be different from every other journey's. */
  name: string;
  /** The name at the top of every page of the journey, and in the title of the browser's tab. */
  serviceName: { en: string; cy: string };
  /** Every page before check your answers, in order. */
  pages: JourneyPage<Answers>[];
  /** Comes after all of `pages`. The user submits from here, and comes back here after changing an answer. */
  checkYourAnswers: CheckYourAnswersPage<Answers>;
  /** Shown after submitting, in place of every other page, until the user starts again. */
  confirmation: ConfirmationPage<Answers>;
  /**
   * The case is created in CCD once this page is complete, with every answer so far. After that, each question page is
   * saved as the user continues. Every user must go through this page.
   */
  createCaseAfter: Page<Answers>;
  /** How the answers are saved in CCD. */
  ccd: CcdDetails<Answers>;
}

export interface JourneyPage<Answers> {
  page: Page<Answers>;
  /**
   * Whether to show this page.
   *
   * Input: the answers so far, from the pages before this one. Answers to later pages are never included, even when the
   * user has come back from check your answers.
   *
   * Default: always show.
   */
  showWhen?: (answers: Partial<Answers>) => boolean;
}

/** The questions that a page asks. An information page has none. */
type QuestionsOn<AnyPage> = AnyPage extends { fields: infer Fields } ? keyof Fields : never;

/** Requires nothing if there are no `Questions`. Otherwise, requires a property whose type is the questions' names. */
type FailIfAny<Questions, Property extends string> = [Questions] extends [never]
  ? unknown
  : { [Name in Property]: Questions };

/**
 * Creates a journey, and checks that its pages ask the same questions that are in `Answers`. If they don't, it doesn't
 * compile, and the error says that one of these properties is missing. Its type names the questions to fix. Don't add
 * the property: change the pages or `Answers`.
 * - `questionsNotAsked`: these are in `Answers`, but no page asks them.
 * - `questionsNotInJourney`: a page asks these, but they aren't in `Answers`.
 *
 * `Answers` is taken from the type of `ccd`.
 */
export const defineJourney = <Answers, Pages extends JourneyPage<NoInfer<Answers>>[]>(
  journey: Omit<Journey<Answers>, 'pages'> & { pages: [...Pages] } & FailIfAny<
      Exclude<keyof Answers, QuestionsOn<Pages[number]['page']>>,
      'questionsNotAsked'
    > &
    FailIfAny<Exclude<QuestionsOn<Pages[number]['page']>, keyof Answers>, 'questionsNotInJourney'>
): Journey<Answers> => journey;
