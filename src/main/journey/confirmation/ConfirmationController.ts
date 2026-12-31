/**
 * Handles requests for the confirmation page of a journey.
 */
import { AppRequest } from '../../app/controller/AppRequest';
import { getPreferredLanguage } from '../../modules/i18n';
import { PageController } from '../PageController';
import { Journey } from '../journey';
import { JourneyState } from '../state';

/** Tells the user that they have submitted, and gives them their case number. */
export class ConfirmationController<Answers> extends PageController<Answers> {
  constructor(journey: Journey<Answers>) {
    super(journey, journey.confirmation);
  }

  protected getTemplateData(req: AppRequest, state: JourneyState<Answers>): Record<string, unknown> {
    const { formatCaseNumber } = this.journey.confirmation;
    return {
      answers: state.confirmationAnswers,
      caseNumber: state.caseId && formatCaseNumber(state.caseId, getPreferredLanguage(req)),
    };
  }
}
