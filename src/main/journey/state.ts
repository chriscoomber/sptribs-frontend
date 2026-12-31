/**
 * What the session holds for each journey.
 */
import { AppSession } from '../app/controller/AppRequest';
import { FormError } from '../app/form/Form';

import { Journey } from './journey';

/** What was sent for each question on a page, whether or not it was valid. */
export type RawInput = Record<string, unknown>;

/**
 * What the session holds for one journey. The raw input is kept apart from the answers we accepted, so that going back to
 * a page shows what the user entered, and a mistake never replaces an accepted answer.
 *
 * `rawInput`, `accepted` and `errors` are kept by page, using the page's path.
 */
export interface JourneyState<Answers> {
  /** What the user last submitted on each page. Never sent to CCD. */
  rawInput: Record<string, RawInput>;
  /** The valid, parsed answers from each page. A question page is complete once it is in here. */
  accepted: AcceptedAnswers<Answers>;
  /** Errors to show the next time each page is opened. */
  errors: Record<string, FormError[]>;
  /** The CCD case, once it has been created. */
  caseId?: string;
  /**
   * Every CCD field that has been sent for this case. That includes any where the save failed, because CCD sometimes saves
   * a change and then fails to tell us.
   */
  sentCcdFields: string[];
  submitted: boolean;
  /**
   * Empty until the user submits. Then it has only the answers in the confirmation page's `answersToKeep`, such as an email
   * address, and `accepted` is cleared.
   */
  confirmationAnswers: Partial<Answers>;
}

/** Accepted answers, by the path of the page that asked for them. */
export type AcceptedAnswers<Answers> = Record<string, Partial<Answers>>;

const createState = <Answers>(): JourneyState<Answers> => ({
  rawInput: {},
  accepted: {},
  errors: {},
  sentCcdFields: [],
  submitted: false,
  confirmationAnswers: {},
});

/** Puts the accepted answers from every page into one object. */
export const mergePages = <Answers>(accepted: AcceptedAnswers<Answers>): Partial<Answers> =>
  Object.assign({}, ...Object.values(accepted));

/**
 * The part of the session state associated with this journey. It is created if needed. Changes made to it are saved with
 * the session.
 */
export const getJourneyState = <Answers>(session: AppSession, journey: Journey<Answers>): JourneyState<Answers> => {
  if (!session.journeys) {
    session.journeys = {};
  }
  if (!session.journeys[journey.name]) {
    session.journeys[journey.name] = createState();
  }
  // The session holds every journey, so it can't know the type of each one's answers. This is safe because the journey's
  // name is unique, and only answers that pass its pages' schemas are stored.
  return session.journeys[journey.name] as JourneyState<Answers>;
};

/**
 * Call this when the user chooses to start the journey. After submitting, they start afresh with a new case. If they
 * have one unfinished, they carry on with it.
 */
export const startJourney = <Answers>(session: AppSession, journey: Journey<Answers>): void => {
  if (getJourneyState(session, journey).submitted) {
    session.journeys = { ...session.journeys, [journey.name]: createState() };
  }
};

/**
 * Call this once every answer has been submitted to CCD. It clears everything the user entered from the session, apart from
 * `confirmationAnswers`, which are the ones that the confirmation page shows.
 */
export const finishJourney = <Answers>(state: JourneyState<Answers>, confirmationAnswers: Partial<Answers>): void => {
  Object.assign(state, createState(), { caseId: state.caseId, submitted: true, confirmationAnswers });
};
