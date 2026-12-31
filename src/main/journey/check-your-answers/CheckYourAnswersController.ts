/**
 * Handles requests for the check your answers page of a journey.
 */
import { pick } from 'lodash';

import { AppRequest } from '../../app/controller/AppRequest';
import { getPreferredLanguage } from '../../modules/i18n';
import { updateQuery } from '../../steps/url-utils';
import { CHANGING_ANSWER, PageController, WHOLE_PAGE } from '../PageController';
import { getCcdClient } from '../ccd/CcdClient';
import { Journey } from '../journey';
import { JourneyState, finishJourney, mergePages } from '../state';

import type { Row } from './check-your-answers-page';

/**
 * Lists the user's answers, then submits them.
 *
 * `PageController` does what this page has in common with the others: sending the user elsewhere if they aren't ready for
 * it, showing the wording and errors, saving the session, and going to the next page.
 */
export class CheckYourAnswersController<Answers> extends PageController<Answers> {
  constructor(journey: Journey<Answers>) {
    super(journey, journey.checkYourAnswers);
  }

  protected getTemplateData(req: AppRequest, state: JourneyState<Answers>): Record<string, unknown> {
    const language = getPreferredLanguage(req);
    const { text, getSections } = this.journey.checkYourAnswers;
    const sections = getSections(mergePages(state.accepted), language);
    return {
      sections: sections.map(({ title, rows }) => ({
        title,
        rows: rows.map(row => toSummaryListRow(row, text[language].change)),
      })),
    };
  }

  /** Submits the journey. If that fails, the user keeps their answers and can try again. */
  protected async handleForm(req: AppRequest, state: JourneyState<Answers>): Promise<boolean> {
    const { ccd, checkYourAnswers, confirmation } = this.journey;
    const answers = mergePages(state.accepted);

    try {
      if (!state.caseId) {
        throw new Error('There is no case. The page in createCaseAfter must be one that every user goes through');
      }
      const submission = ccd.toCcdSubmission(answers, state.sentCcdFields, req.session);
      await getCcdClient(req.session.user, req.locals.logger).updateCase(state.caseId, ccd.events.submit, submission);
    } catch (error) {
      req.locals.logger.error(`Error submitting ${this.journey.name}`, error);
      state.errors[checkYourAnswers.path] = [{ propertyName: WHOLE_PAGE, errorType: 'errorSubmitting' }];
      return false;
    }

    finishJourney(state, pick(answers, confirmation.answersToKeep));
    return true;
  }
}

/** Converts a row to what GOV.UK's summary list component needs. */
const toSummaryListRow = ({ label, answer, changeOn, joinToNext }: Row, changeText: string) => ({
  key: { text: label },
  value: { text: answer },
  classes: joinToNext ? 'govuk-summary-list__row--no-border' : undefined,
  actions: changeOn && {
    items: [
      {
        href: updateQuery(changeOn, query => query.set(CHANGING_ANSWER, '')),
        text: changeText,
        visuallyHiddenText: label,
        // `assets/js/go-back.ts` finds these links by this, to work out where the Back link goes.
        attributes: { 'data-cya-change-link': true },
      },
    ],
  },
});
