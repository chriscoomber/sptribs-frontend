/**
 * A made-up journey for appealing a parking fine. It shows how to add a new type of appeal, and the tests for the shared
 * journey code use it. It isn't part of the app.
 *
 * A real journey has the same files, in a folder under `src/main/journeys`.
 */
import { YesOrNo } from '../../main/app/case/definition';
import { Journey } from '../../main/journey/journey';
import { AnswersTo } from '../../main/journey/page';

import { parkingAppealCcd } from './ccd';
import { anythingElse } from './pages/anything-else/page';
import { appealSubmitted } from './pages/appeal-submitted/page';
import { beforeYouSubmit } from './pages/before-you-submit/page';
import { checkYourAnswers } from './pages/check-your-answers/page';
import { hasWitness } from './pages/has-witness/page';
import { witnessDetails } from './pages/witness-details/page';
import { yourDetails } from './pages/your-details/page';

export type ParkingAnswers = AnswersTo<typeof yourDetails> &
  AnswersTo<typeof hasWitness> &
  AnswersTo<typeof witnessDetails> &
  AnswersTo<typeof anythingElse>;

export const parkingAppeal: Journey<ParkingAnswers> = {
  name: 'parking-appeal',
  pages: [
    { page: yourDetails },
    { page: hasWitness },
    { page: witnessDetails, showWhen: answers => answers.hasWitness === YesOrNo.YES },
    { page: anythingElse },
    { page: beforeYouSubmit },
    { page: checkYourAnswers },
  ],
  confirmation: appealSubmitted,
  ccd: parkingAppealCcd,
};
