import config from 'config';

import { mockRequest } from '../../../test/unit/utils/mockRequest';
import { getJourneyState } from '../../journey/state';
import { NEW_CIC_APPEAL } from '../../journeys/new-cic-appeal/journey';

import { startNewAppeal } from './startNewAppeal';

const requestWithAppeal = (isAppealSubmitted: boolean) =>
  mockRequest({
    session: {
      isAppealSubmitted,
      userCase: { id: '1234', state: 'DSS_Draft', subjectFullName: 'Test Name' },
      caseDocuments: [{ originalDocumentName: 'form.pdf' }],
      supportingCaseDocuments: [{ originalDocumentName: 'supporting.pdf' }],
      otherCaseInformation: [{ originalDocumentName: 'other.pdf' }],
    },
  });

describe('startNewAppeal', () => {
  test('clears the answers and files of an appeal that has been submitted', () => {
    const { session } = requestWithAppeal(true);
    startNewAppeal({ session } as any);

    expect(session.userCase).toEqual({ id: '', state: '' });
    expect(session.caseDocuments).toEqual([]);
    expect(session.supportingCaseDocuments).toEqual([]);
    expect(session.otherCaseInformation).toEqual([]);
    expect(session.isAppealSubmitted).toBe(false);
  });

  test('keeps an unfinished appeal', () => {
    const { session } = requestWithAppeal(false);
    startNewAppeal({ session } as any);

    expect(session.userCase).toEqual({ id: '1234', state: 'DSS_Draft', subjectFullName: 'Test Name' });
    expect(session.caseDocuments).toHaveLength(1);
  });

  test('starts the new journey if the new pages are turned on', () => {
    const { session } = requestWithAppeal(false);
    getJourneyState(session, NEW_CIC_APPEAL).submitted = true;
    const getConfig = jest.spyOn(config, 'get').mockReturnValue(true);
    startNewAppeal({ session } as any);
    getConfig.mockRestore();

    expect(getJourneyState(session, NEW_CIC_APPEAL).submitted).toBe(false);
  });
});
