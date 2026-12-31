/**
 * Helpers for unit tests of the shared journey code, which use the example journey, in `src/test/example-journey`.
 *
 * They run it in a small Express app with the real templates, and replace CCD and CDAM with Jest mocks. So tests can check
 * what is sent to those, and fill in several pages at once. This doesn't use the `exampleJourney` feature flag, which adds
 * the same journey to the whole app, for developers to try in a browser.
 */
import * as CcdClientModule from '../../../main/journey/ccd/CcdClient';
import * as CdamClientModule from '../../../main/journey/ccd/CdamClient';
import { registerJourney } from '../../../main/journey/register';
import { JourneyState, startJourney } from '../../../main/journey/state';
import { PARKING_APPEAL, ParkingAnswers } from '../../example-journey/journey';
import { ANYTHING_ELSE } from '../../example-journey/pages/anything-else';
import { HAS_WITNESS } from '../../example-journey/pages/has-witness';
import { PHOTOS } from '../../example-journey/pages/photos';
import { WITNESS_DETAILS } from '../../example-journey/pages/witness-details';
import { YOUR_DETAILS } from '../../example-journey/pages/your-details';

import { TestApp } from './testApp';

export const DETAILS = {
  fullName: 'Sam Smith',
  'dateOfBirth-day': '1',
  'dateOfBirth-month': '2',
  'dateOfBirth-year': '1990',
};

export const WITNESS = { witnessName: 'Jo Jones', witnessPhoneNumber: '01234 567890' };

/** What the browser sends when the user presses Continue, on a page that has other buttons too. */
export const CONTINUE = { saveAndContinue: 'true' };

export const ccd = { createCase: jest.fn(), updateCase: jest.fn() };
export const cdam = { upload: jest.fn(), delete: jest.fn() };

export const app = new TestApp<{ journeys?: Record<string, JourneyState<ParkingAnswers>>; lang?: string }>(express => {
  express.get('/start', (req, res) => {
    startJourney(req.session as never, PARKING_APPEAL);
    res.redirect(YOUR_DETAILS.path);
  });
  registerJourney(express, PARKING_APPEAL);
});

export const getState = (): JourneyState<ParkingAnswers> => app.session.journeys![PARKING_APPEAL.name];

/** Answers each page in order, stopping after `lastPage`. */
export const completeUpTo = async (lastPage: string, witness: 'Yes' | 'No' = 'Yes'): Promise<void> => {
  const answers: [string, Record<string, string>][] = [
    [YOUR_DETAILS.path, DETAILS],
    [HAS_WITNESS.path, { hasWitness: witness }],
    ...(witness === 'Yes' ? [[WITNESS_DETAILS.path, WITNESS] as [string, Record<string, string>]] : []),
    [ANYTHING_ELSE.path, { anythingElse: '' }],
    [PHOTOS.path, { ...CONTINUE, whatPhotoShows: '' }],
  ];
  for (const [path, body] of answers) {
    await app.submit(path, body);
    if (path === lastPage) {
      return;
    }
  }
};

/** Call this once in each test file that uses the app. */
export const useParkingAppeal = (): void => {
  beforeAll(async () => {
    jest.spyOn(CcdClientModule, 'getCcdClient').mockReturnValue(ccd as never);
    jest.spyOn(CdamClientModule, 'getCdamClient').mockReturnValue(cdam as never);
    await app.start();
  });

  afterAll(() => app.stop());

  beforeEach(() => {
    jest.clearAllMocks();
    app.session = {};
    ccd.createCase.mockResolvedValue('1234567812345678');
    ccd.updateCase.mockResolvedValue(undefined);
    cdam.upload.mockImplementation(async (file: { name: string }) => ({
      id: `id-of-${file.name}`,
      name: file.name,
      url: `http://cdam/${file.name}`,
      binaryUrl: `http://cdam/${file.name}/binary`,
    }));
    cdam.delete.mockResolvedValue(undefined);
  });
};
