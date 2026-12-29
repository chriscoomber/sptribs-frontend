import { CaseWithId } from '../../app/case/case';
import { AppRequest } from '../../app/controller/AppRequest';

/**
 * Prepares the session for someone who has chosen to start a new appeal.
 *
 * If they have already submitted one, its answers and files are cleared so that the new appeal gets its own case. If they
 * have one unfinished, they carry on with it.
 */
export const startNewAppeal = ({ session }: AppRequest): void => {
  if (!session.isAppealSubmitted) {
    return;
  }

  session.isAppealSubmitted = false;
  session.userCase = { id: '', state: '' } as CaseWithId;
  session.caseDocuments = [];
  session.supportingCaseDocuments = [];
  session.otherCaseInformation = [];
};
