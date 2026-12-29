import {
  APPLICATION_SUBMITTED,
  CHECK_YOUR_ANSWERS,
  CICA_DECISION_DATE,
  CICA_REFERENCE_NUMBER,
  COOKIES,
  EQUALITY,
  REPRESENTATION,
  REPRESENTATION_QUALIFIED,
  REPRESENTATIVES_DETAILS,
  SUBJECT_CONTACT_DETAILS,
  SUBJECT_DETAILS,
  UPLOAD_APPEAL_FORM,
  UPLOAD_OTHER_INFORMATION,
  UPLOAD_SUPPORTING_DOCUMENTS,
} from '../urls';

import { edgecaseSequence } from './edgecaseSequence';

describe('Sequence must match respective path', () => {
  test('must match the path', () => {
    expect(edgecaseSequence).toHaveLength(14);

    expect(edgecaseSequence[0].url).toBe(SUBJECT_DETAILS);
    expect(edgecaseSequence[0].getNextStep({})).toBe(SUBJECT_CONTACT_DETAILS);

    expect(edgecaseSequence[1].url).toBe(SUBJECT_CONTACT_DETAILS);
    expect(edgecaseSequence[1].getNextStep({})).toBe(REPRESENTATION);

    expect(edgecaseSequence[2].url).toBe(REPRESENTATION);
    expect(edgecaseSequence[2].getNextStep({})).toBe(REPRESENTATION_QUALIFIED);

    expect(edgecaseSequence[3].url).toBe(REPRESENTATION_QUALIFIED);
    expect(edgecaseSequence[3].getNextStep({})).toBe(REPRESENTATIVES_DETAILS);

    expect(edgecaseSequence[4].url).toBe(REPRESENTATIVES_DETAILS);
    expect(edgecaseSequence[4].getNextStep({})).toBe(CICA_REFERENCE_NUMBER);

    expect(edgecaseSequence[5].url).toBe(CICA_REFERENCE_NUMBER);
    expect(edgecaseSequence[5].getNextStep({})).toBe(CICA_DECISION_DATE);

    expect(edgecaseSequence[6].url).toBe(CICA_DECISION_DATE);
    expect(edgecaseSequence[6].getNextStep({})).toBe(UPLOAD_APPEAL_FORM);

    expect(edgecaseSequence[7].url).toBe(UPLOAD_APPEAL_FORM);
    expect(edgecaseSequence[7].getNextStep({})).toBe(UPLOAD_SUPPORTING_DOCUMENTS);

    expect(edgecaseSequence[8].url).toBe(UPLOAD_SUPPORTING_DOCUMENTS);
    expect(edgecaseSequence[8].getNextStep({})).toBe(UPLOAD_OTHER_INFORMATION);

    expect(edgecaseSequence[9].url).toBe(UPLOAD_OTHER_INFORMATION);
    expect(edgecaseSequence[9].getNextStep({})).toBe(EQUALITY);

    expect(edgecaseSequence[10].url).toBe(EQUALITY);
    expect(edgecaseSequence[10].getNextStep({})).toBe(CHECK_YOUR_ANSWERS);

    expect(edgecaseSequence[11].url).toBe(CHECK_YOUR_ANSWERS);
    expect(edgecaseSequence[11].getNextStep({})).toBe(APPLICATION_SUBMITTED);

    expect(edgecaseSequence[12].url).toBe(APPLICATION_SUBMITTED);
    expect(edgecaseSequence[12].getNextStep({})).toBe(SUBJECT_DETAILS);

    expect(edgecaseSequence[13].url).toBe(COOKIES);
    expect(edgecaseSequence[13].getNextStep({})).toBe(SUBJECT_DETAILS);
  });
});
