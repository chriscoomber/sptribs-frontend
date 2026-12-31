import { z } from 'zod';

import { PARKING_APPEAL, ParkingAnswers } from '../../test/example-journey/journey';
import { ANYTHING_ELSE } from '../../test/example-journey/pages/anything-else';
import { BEFORE_YOU_SUBMIT } from '../../test/example-journey/pages/before-you-submit';
import { HAS_WITNESS } from '../../test/example-journey/pages/has-witness';
import { PHOTOS } from '../../test/example-journey/pages/photos';
import { WITNESS_DETAILS } from '../../test/example-journey/pages/witness-details';
import { YOUR_DETAILS } from '../../test/example-journey/pages/your-details';

import { PageController } from './PageController';
import { CcdDetails } from './ccd/ccd-details';
import { Journey, defineJourney } from './journey';
import { InformationPage, QuestionPage } from './page';
import { requiredText } from './schemas';

const { pages: _pages, ...rest } = PARKING_APPEAL;
const { ccd } = PARKING_APPEAL;

/** Each of these mistakes must be a compile error. If one starts to compile, `@ts-expect-error` fails this file. */
describe('mistakes that do not compile', () => {
  test('no service name', () => {
    const { serviceName: _serviceName, ...withoutServiceName } = PARKING_APPEAL;
    // @ts-expect-error `serviceName` is missing
    const journey: Journey<ParkingAnswers> = withoutServiceName;
    expect(journey).toBeDefined();
  });

  test('a question that no page asks', () => {
    // @ts-expect-error `questionsNotAsked` is "witnessName" | "witnessPhoneNumber"
    const journey: Journey<ParkingAnswers> = defineJourney({
      pages: [{ page: YOUR_DETAILS }, { page: HAS_WITNESS }, { page: ANYTHING_ELSE }, { page: PHOTOS }],
      ...rest,
    });
    expect(journey).toBeDefined();
  });

  test('a question that is not in the journey', () => {
    const extraQuestion: QuestionPage<{ anythingElse: string; favouriteColour: string }> = {
      ...ANYTHING_ELSE,
      schema: z.object({ anythingElse: requiredText, favouriteColour: requiredText }),
      fields: { ...ANYTHING_ELSE.fields, favouriteColour: { type: 'text' } },
    };
    // @ts-expect-error `questionsNotInJourney` is "favouriteColour"
    const journey: Journey<ParkingAnswers> = defineJourney({
      pages: [
        { page: YOUR_DETAILS },
        { page: HAS_WITNESS },
        { page: WITNESS_DETAILS },
        { page: extraQuestion },
        { page: PHOTOS },
      ],
      ...rest,
    });
    expect(journey).toBeDefined();
  });

  test('a page whose answer has a different type from the journey', () => {
    const wrongType: QuestionPage<{ anythingElse: number }> = {
      ...ANYTHING_ELSE,
      schema: z.object({ anythingElse: z.number() }),
    };
    const journey: Journey<ParkingAnswers> = defineJourney({
      pages: [
        { page: YOUR_DETAILS },
        { page: HAS_WITNESS },
        { page: WITNESS_DETAILS },
        // @ts-expect-error `anythingElse` should be a string
        { page: wrongType },
        { page: PHOTOS },
      ],
      ...rest,
    });
    expect(journey).toBeDefined();
  });

  test('a condition on a question that is not in the journey', () => {
    const journey: Journey<ParkingAnswers> = defineJourney({
      pages: [
        { page: YOUR_DETAILS },
        { page: HAS_WITNESS },
        // @ts-expect-error there is no `hasWitnes`
        { page: WITNESS_DETAILS, showWhen: answers => answers.hasWitnes === 'Yes' },
        { page: ANYTHING_ELSE },
        { page: PHOTOS },
      ],
      ...rest,
    });
    expect(journey).toBeDefined();
  });

  test('a controller for a different journey', () => {
    class OtherController extends PageController<{ favouriteColour: string }> {}
    const otherPage: InformationPage<typeof OtherController> = { ...BEFORE_YOU_SUBMIT, controller: OtherController };
    const journey: Journey<ParkingAnswers> = defineJourney({
      pages: [
        { page: YOUR_DETAILS },
        { page: HAS_WITNESS },
        { page: WITNESS_DETAILS },
        { page: ANYTHING_ELSE },
        { page: PHOTOS },
        // @ts-expect-error `OtherController` is for a journey that asks for `favouriteColour`
        { page: otherPage },
      ],
      ...rest,
    });
    expect(journey).toBeDefined();
  });

  test('an answer that is not saved in CCD, or a CCD field for a question that is not in the journey', () => {
    const { witnessName: _witnessName, ...fields } = ccd.fields;
    // @ts-expect-error `witnessName` isn't saved anywhere
    const notSaved = new CcdDetails<ParkingAnswers>({ ...ccd, fields });
    // @ts-expect-error there is no `witnessAge`
    const notAsked = new CcdDetails<ParkingAnswers>({ ...ccd, fields: { ...ccd.fields, witnessAge: 'age' } });
    expect([notSaved, notAsked]).toHaveLength(2);
  });
});
