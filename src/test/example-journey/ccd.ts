import { CcdDetails } from '../../main/journey/ccd/ccd-details';

import type { ParkingAnswers } from './journey';
import { yourDetails } from './pages/your-details/page';

export const parkingAppealCcd: CcdDetails<ParkingAnswers> = {
  caseType: 'ParkingAppeal',
  events: { create: 'create-parking-appeal', update: 'update-parking-appeal', submit: 'submit-parking-appeal' },
  createCaseAfter: yourDetails,
  fields: {
    fullName: 'appellantName',
    dateOfBirth: ({ day, month, year }) => ({
      appellantDateOfBirth: `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`,
    }),
    hasWitness: 'hasWitness',
    witnessName: name => ({ witness: { name } }),
    anythingElse: 'otherInformation',
  },
};
