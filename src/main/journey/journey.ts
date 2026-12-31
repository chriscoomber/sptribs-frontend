/**
 * What a journey is made of: its pages, in order, and how it is saved in CCD.
 */
import { CcdDetails } from './ccd/ccd-details';
import { InformationPage, Page } from './page';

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
  /** Every page before check your answers, in order. */
  pages: JourneyPage<Answers>[];
  /** Comes after all of `pages`. The user submits from here, and comes back here after changing an answer. */
  checkYourAnswers: InformationPage;
  /** Shown after submitting, in place of every other page, until the user starts again. */
  confirmation: InformationPage;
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

/** The questions that none of these pages ask. */
type QuestionsNotAsked<Answers, Pages extends JourneyPage<Answers>[]> = Exclude<
  keyof Answers,
  QuestionsOn<Pages[number]['page']>
>;

/** Requires nothing if every question is asked. Otherwise, requires a property that names the questions that aren't. */
type EveryQuestionIsAsked<Answers, Pages extends JourneyPage<Answers>[]> = [QuestionsNotAsked<Answers, Pages>] extends [
  never,
]
  ? unknown
  : { questionsNotAsked: QuestionsNotAsked<Answers, Pages> };

/**
 * Creates a journey, and checks that every question is asked by at least one page. If one isn't, the compile error says
 * that `questionsNotAsked` is missing, and names the questions. Don't add that property: add a page that asks them.
 *
 * `Answers` is taken from the type of `ccd`.
 */
export const defineJourney = <Answers, Pages extends JourneyPage<NoInfer<Answers>>[]>(
  journey: Omit<Journey<Answers>, 'pages'> & { pages: [...Pages] } & EveryQuestionIsAsked<Answers, Pages>
): Journey<Answers> => journey;
