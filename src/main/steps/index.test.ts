import { mockRequest } from '../../test/unit/utils/mockRequest';

import {
  CHECK_YOUR_ANSWERS,
  CICA_REFERENCE_NUMBER,
  REPRESENTATION,
  REPRESENTATION_QUALIFIED,
  REPRESENTATIVES_DETAILS,
  SUBJECT_CONTACT_DETAILS,
  SUBJECT_DETAILS,
} from './urls';

import { getNextStepUrl } from './index';

describe('getNextStepUrl()', () => {
  it('returns the page after the current one', () => {
    expect(getNextStepUrl(mockRequest({ path: SUBJECT_DETAILS }), {})).toBe(SUBJECT_CONTACT_DETAILS);
  });

  it('returns the first page when the current page is not in the sequence', () => {
    expect(getNextStepUrl(mockRequest({ path: '/non-existing-url' }), {})).toBe(SUBJECT_DETAILS);
  });

  it('returns to check your answers after changing an answer', () => {
    const req = mockRequest({ path: CICA_REFERENCE_NUMBER, query: { 'check-answers': '' } });
    expect(getNextStepUrl(req, {})).toBe(CHECK_YOUR_ANSWERS);
  });

  it('visits the pages that a changed answer added before returning to check your answers', () => {
    const session = { pagesToVisitInCya: [REPRESENTATION_QUALIFIED, REPRESENTATIVES_DETAILS] };
    const query = { 'check-answers': '' };

    expect(getNextStepUrl(mockRequest({ path: REPRESENTATION, query, session }), {})).toBe(REPRESENTATION_QUALIFIED);
    expect(getNextStepUrl(mockRequest({ path: REPRESENTATION_QUALIFIED, query, session }), {})).toBe(
      REPRESENTATIVES_DETAILS
    );
    expect(getNextStepUrl(mockRequest({ path: REPRESENTATIVES_DETAILS, query, session }), {})).toBe(CHECK_YOUR_ANSWERS);
  });
});
