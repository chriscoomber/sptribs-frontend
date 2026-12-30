import { AppSession } from '../app/controller/AppRequest';
import { FormError } from '../app/form/Form';

import { Journey } from './journey';

/** What was sent for each question on a page, whether or not it was valid. */
export type TypedInput = Record<string, unknown>;

/** The valid, tidied answers from one or more pages. */
export type AcceptedAnswers = Record<string, unknown>;

/**
 * What the session holds for one journey. What the user typed is kept apart from the answers we accepted, so that going
 * back to a page shows what they typed, and a mistake never replaces an accepted answer.
 *
 * `typed`, `accepted` and `errors` are kept by page, using the page's URL.
 */
export interface JourneyState {
  /** What the user last submitted on each page. Never sent to CCD. */
  typed: Record<string, TypedInput>;
  /** The accepted answers from each page. A question page is complete once it is in here. */
  accepted: Record<string, AcceptedAnswers>;
  /** Errors to show the next time each page is opened. */
  errors: Record<string, FormError[]>;
  /** The CCD case, once it has been created. */
  caseId?: string;
  submitted: boolean;
}

const newState = (): JourneyState => ({ typed: {}, accepted: {}, errors: {}, submitted: false });

/** This journey's part of the session, which is created if needed. Changes made to it are saved with the session. */
export const getJourneyState = (session: AppSession, journey: Journey): JourneyState => {
  session.journeys ??= {};
  return (session.journeys[journey.name] ??= newState());
};

/**
 * Call this when the user chooses to start the journey. After submitting, they start afresh with a new case. If they
 * have one unfinished, they carry on with it.
 */
export const startJourney = (session: AppSession, journey: Journey): void => {
  if (getJourneyState(session, journey).submitted) {
    session.journeys![journey.name] = newState();
  }
};
