/**
 * Handles requests for the confirmation page of a journey.
 */
import type { Language } from '../../steps/common/common.content';
import { PageController } from '../PageController';
import { Journey } from '../journey';
import { JourneyState } from '../state';

/** Tells the user that they have submitted, and gives them their case number. */
export class ConfirmationController<Answers> extends PageController<Answers> {
  constructor(journey: Journey<Answers>) {
    super(journey, journey.confirmation);
  }

  protected getTemplateData(state: JourneyState<Answers>, language: Language): Record<string, unknown> {
    const { caseNumberSeparator } = this.journey.confirmation.text[language];
    const groupsOfFourDigits = state.caseId?.match(/.{1,4}/g) ?? [];
    return {
      answers: state.confirmationAnswers,
      caseNumber: groupsOfFourDigits.join(caseNumberSeparator as string),
    };
  }
}
