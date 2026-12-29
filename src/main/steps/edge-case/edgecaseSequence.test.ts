import { APPLICATION_SUBMITTED, SUBJECT_DETAILS } from '../urls';

import { edgecaseSequence } from './edgecaseSequence';

describe('edgecaseSequence', () => {
  test('leads from the first page to the application submitted page', () => {
    const visited: string[] = [];
    let url: string = SUBJECT_DETAILS;

    while (url !== APPLICATION_SUBMITTED) {
      // Fails on a loop, which would otherwise never finish.
      expect(visited).not.toContain(url);
      visited.push(url);

      const step = edgecaseSequence.find(({ url: stepUrl }) => stepUrl === url);
      expect(step).toBeDefined();
      url = step!.getNextStep({});
    }

    expect(visited).toEqual([
      '/subject-details',
      '/subject-contact-details',
      '/representation',
      '/representation-qualified',
      '/representative-details',
      '/cica-reference-number',
      '/cica-decision-date',
      '/upload-appeal-form',
      '/upload-supporting-documents',
      '/upload-other-information',
      '/equality',
      '/check-your-answers',
    ]);
  });
});
