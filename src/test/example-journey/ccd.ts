/**
 * How the parking appeal is saved in CCD. The names here have to match the case type's definition in CCD.
 */
import { CcdDetails, toCcdDate } from '../../main/journey/ccd/ccd-details';
import { toCcdDocument } from '../../main/journey/uploads/upload-page';

import type { ParkingAnswers } from './journey';

export const PARKING_APPEAL_CCD = new CcdDetails<ParkingAnswers>({
  /** The ID of the case type. Each parking appeal is a new case of this type. */
  caseType: 'ParkingAppeal',

  /** The ID of the jurisdiction that the case type belongs to. */
  jurisdiction: 'ParkingTribunal',

  /**
   * The IDs of the CCD events that save the appeal. Citizens need permission to use them.
   * - `create` makes the case, with the answers so far.
   * - `update` saves one page's answers, each time the user continues.
   * - `submit` sends the finished appeal to the tribunal.
   */
  events: { create: 'create-parking-appeal', update: 'update-parking-appeal', submit: 'submit-parking-appeal' },

  /** Where each answer in `ParkingAnswers` is saved. */
  fields: {
    // Saved as it is, in the CCD field `appellantName`.
    fullName: 'appellantName',

    // We keep the date as three separate numbers, as the user entered it. CCD needs it as one, such as `1980-03-27`.
    dateOfBirth: date => ({ appellantDateOfBirth: toCcdDate(date) }),

    // The CCD field can have the same name as the question, but it still has to be listed.
    hasWitness: 'hasWitness',

    // In CCD, `witness` is a complex type, with `name` and `phoneNumber` inside it. These two are merged, so CCD is sent
    // `witness: { name, phoneNumber }`. If the user changes their answer to say that there was no witness, the whole of
    // `witness` is blanked.
    witnessName: name => ({ witness: { name } }),
    witnessPhoneNumber: phoneNumber => ({ witness: { phoneNumber } }),

    anythingElse: 'otherInformation',

    // Files need to be converted to CCD's own format. In CCD, `photos` is a list of a complex type, with `file` and
    // `description` inside it.
    photos: photos => ({
      photos: photos.map(photo => ({
        id: photo.id,
        value: { file: toCcdDocument(photo), description: photo.description },
      })),
    }),
  },

  /** Saved with all of the answers when the user submits. This is only needed if CCD needs anything else. */
  extraFieldsOnSubmit: session => ({ preferredLanguage: session.lang === 'cy' ? 'Welsh' : 'English' }),
});
