/**
 * A made-up journey for appealing a parking fine. It shows how to add a new type of appeal, and the tests for the shared
 * journey code use it. It is only part of the app if the `exampleJourney` feature flag is on.
 *
 * A real journey has the same files, in a folder under `src/main/journeys`. Start with this file, which is an overview of
 * the whole journey: the questions, then the pages that ask them. Then write each page, and `ccd.ts`.
 */
import { CaseDate } from '../../main/app/case/case';
import { YesOrNo } from '../../main/app/case/definition';
import { Journey, defineJourney } from '../../main/journey/journey';
import { UploadedDocument } from '../../main/journey/uploads/upload-page';

import { PARKING_APPEAL_CCD } from './ccd';
import { ANYTHING_ELSE } from './pages/anything-else';
import { APPEAL_SUBMITTED } from './pages/appeal-submitted';
import { BEFORE_YOU_SUBMIT } from './pages/before-you-submit';
import { CHECK_YOUR_ANSWERS } from './pages/check-your-answers';
import { HAS_WITNESS } from './pages/has-witness';
import { PHOTOS } from './pages/photos';
import { WITNESS_DETAILS } from './pages/witness-details';
import { YOUR_DETAILS } from './pages/your-details';

/**
 * Every question in the journey, and the type of its answer once it has been validated.
 *
 * It doesn't compile unless each of these is asked on a page and saved in CCD.
 */
export interface ParkingAnswers {
  fullName: string;
  dateOfBirth: CaseDate;
  hasWitness: YesOrNo;
  /** Only asked if there was a witness. */
  witnessName?: string;
  /** Only asked if there was a witness. */
  witnessPhoneNumber?: string;
  /** Empty if the user has nothing to add. */
  anythingElse: string;
  /** Empty if the user has no photos. */
  photos: UploadedDocument[];
}

export const PARKING_APPEAL: Journey<ParkingAnswers> = defineJourney({
  name: 'parking-appeal',
  serviceName: { en: 'Appeal a parking fine', cy: 'Apelio yn erbyn dirwy parcio' },
  pages: [
    { page: YOUR_DETAILS },
    { page: HAS_WITNESS },
    { page: WITNESS_DETAILS, showWhen: answers => answers.hasWitness === YesOrNo.YES },
    { page: ANYTHING_ELSE },
    { page: PHOTOS },
    { page: BEFORE_YOU_SUBMIT },
  ],
  checkYourAnswers: CHECK_YOUR_ANSWERS,
  confirmation: APPEAL_SUBMITTED,
  // Until this page is complete, there is no case, and the answers are only in the session. This is the first page, so
  // that as little as possible is lost if the session ends.
  createCaseAfter: YOUR_DETAILS,
  ccd: PARKING_APPEAL_CCD,
});
