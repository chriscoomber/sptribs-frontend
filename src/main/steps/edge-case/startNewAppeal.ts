import config from 'config';

import { CaseWithId } from '../../app/case/case';
import { AppRequest } from '../../app/controller/AppRequest';
import { startJourney } from '../../journey/state';
import { NEW_CIC_APPEAL } from '../../journeys/new-cic-appeal/journey';

/**
 * Prepares the session for someone who has chosen to start a new appeal.
 *
 * If they have already submitted one, its answers and files are cleared so that the new appeal gets its own case. If they
 * have one unfinished, they carry on with it.
 */
export const startNewAppeal = ({ session }: AppRequest): void => {
  if (config.get<boolean>('featureFlags.newCicPages')) {
    startJourney(session, NEW_CIC_APPEAL);
    return;
  }

  if (!session.isAppealSubmitted) {
    return;
  }

  session.isAppealSubmitted = false;
  session.userCase = { id: '', state: '' } as CaseWithId;
  session.caseDocuments = [];
  session.supportingCaseDocuments = [];
  session.otherCaseInformation = [];
};
