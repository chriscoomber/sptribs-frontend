import { CcdDetails } from './ccd/ccd-details';
import { InformationPage, Page } from './page';

/**
 * A series of pages that someone goes through to complete one task, such as making a type of appeal.
 *
 * This is the only place that says what order the pages come in. The next page, which pages can be opened, and what is
 * saved are all worked out from it.
 */
export interface Journey<Answers = any> {
  /** Identifies this journey's answers in the session, so it must be different from every other journey's. */
  name: string;
  /** Every page, in order. The last one is check your answers, where the user submits. */
  pages: JourneyPage<Answers>[];
  /** Shown after submitting, in place of every other page, until the user starts again. */
  confirmation: InformationPage;
  ccd: CcdDetails<Answers>;
}

export interface JourneyPage<Answers> {
  page: Page;
  /** Show this page only when this is true. It is given the answers to the earlier pages. Leave out to always show it. */
  showWhen?: (answers: Partial<Answers>) => boolean;
}
