/**
 * How the parking appeal is saved in CCD. The names here have to match the case type's definition in CCD.
 */
import { CcdDetails } from '../../main/journey/ccd/ccd-details';

import type { ParkingAnswers } from './journey';
import { YOUR_DETAILS } from './pages/your-details';

export const PARKING_APPEAL_CCD: CcdDetails<ParkingAnswers> = {
  /** The ID of the case type. Each parking appeal is a new case of this type. */
  caseType: 'ParkingAppeal',

  /**
   * The IDs of the CCD events that save the appeal. Citizens need permission to use them.
   * - `create` makes the case, with the answers so far.
   * - `update` saves one page's answers, each time the user continues.
   * - `submit` sends the finished appeal to the tribunal.
   */
  events: { create: 'create-parking-appeal', update: 'update-parking-appeal', submit: 'submit-parking-appeal' },

  /**
   * The page that has to be completed before there is a case. Before that, answers are only in the session. This journey
   * creates the case as soon as we know who is appealing, so that as little as possible is lost if the session ends.
   */
  createCaseAfter: YOUR_DETAILS,

  /** Where each answer in `ParkingAnswers` is saved. */
  fields: {
    // Saved as it is, in the CCD field `appellantName`.
    fullName: 'appellantName',

    // We keep the date as three separate numbers, as the user entered it. CCD needs it as one, such as `1980-03-27`.
    dateOfBirth: ({ day, month, year }) => ({
      appellantDateOfBirth: `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`,
    }),

    // The CCD field can have the same name as the question, but it still has to be listed.
    hasWitness: 'hasWitness',

    // In CCD, `witness` is a complex type, and `name` is one of the fields inside it. If the user changes their answer to
    // say that there was no witness, the whole of `witness` is blanked.
    witnessName: name => ({ witness: { name } }),

    anythingElse: 'otherInformation',
  },
};
