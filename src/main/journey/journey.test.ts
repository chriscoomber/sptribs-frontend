import { PARKING_APPEAL, ParkingAnswers } from '../../test/example-journey/journey';
import { ANYTHING_ELSE } from '../../test/example-journey/pages/anything-else';
import { HAS_WITNESS } from '../../test/example-journey/pages/has-witness';
import { WITNESS_DETAILS } from '../../test/example-journey/pages/witness-details';
import { YOUR_DETAILS } from '../../test/example-journey/pages/your-details';

import { CcdDetails } from './ccd/ccd-details';
import { Journey, defineJourney } from './journey';

const { name, checkYourAnswers, confirmation, ccd } = PARKING_APPEAL;

/** Each of these mistakes must be a compile error. If one starts to compile, `@ts-expect-error` fails this file. */
describe('mistakes that do not compile', () => {
  test('a question that no page asks', () => {
    // @ts-expect-error `questionsNotAsked` is "witnessName"
    const journey: Journey<ParkingAnswers> = defineJourney({
      name,
      pages: [{ page: YOUR_DETAILS }, { page: HAS_WITNESS }, { page: ANYTHING_ELSE }],
      checkYourAnswers,
      confirmation,
      ccd,
    });
    expect(journey).toBeDefined();
  });

  test('a condition on a question that is not in the journey', () => {
    const journey: Journey<ParkingAnswers> = defineJourney({
      name,
      pages: [
        { page: YOUR_DETAILS },
        { page: HAS_WITNESS },
        // @ts-expect-error there is no `hasWitnes`
        { page: WITNESS_DETAILS, showWhen: answers => answers.hasWitnes === 'Yes' },
        { page: ANYTHING_ELSE },
      ],
      checkYourAnswers,
      confirmation,
      ccd,
    });
    expect(journey).toBeDefined();
  });

  test('an answer that is not saved in CCD, or a CCD field for a question that is not in the journey', () => {
    const { witnessName: _witnessName, ...fields } = ccd.fields;
    // @ts-expect-error `witnessName` isn't saved anywhere
    const notSaved: CcdDetails<ParkingAnswers> = { ...ccd, fields };
    // @ts-expect-error there is no `witnessAge`
    const notAsked: CcdDetails<ParkingAnswers> = { ...ccd, fields: { ...ccd.fields, witnessAge: 'age' } };
    expect([notSaved, notAsked]).toHaveLength(2);
  });
});
