import { ParkingAnswers, PARKING_APPEAL as journey } from '../../test/example-journey/journey';
import { ANYTHING_ELSE } from '../../test/example-journey/pages/anything-else';
import { APPEAL_SUBMITTED } from '../../test/example-journey/pages/appeal-submitted';
import { BEFORE_YOU_SUBMIT } from '../../test/example-journey/pages/before-you-submit';
import { CHECK_YOUR_ANSWERS } from '../../test/example-journey/pages/check-your-answers';
import { HAS_WITNESS } from '../../test/example-journey/pages/has-witness';
import { PHOTOS } from '../../test/example-journey/pages/photos';
import { WITNESS_DETAILS } from '../../test/example-journey/pages/witness-details';
import { YOUR_DETAILS } from '../../test/example-journey/pages/your-details';
import { YesOrNo } from '../app/case/definition';

import { acceptAnswers, getNextPage, getNextPageAfterChange, getRedirect, getRoute } from './route';
import { AcceptedAnswers, JourneyState } from './state';

const details = {
  [YOUR_DETAILS.path]: { fullName: 'Sam Smith', dateOfBirth: { day: '1', month: '2', year: '1990' } },
};
const witness = { [HAS_WITNESS.path]: { hasWitness: YesOrNo.YES } };
const noWitness = { [HAS_WITNESS.path]: { hasWitness: YesOrNo.NO } };
const witnessName = { [WITNESS_DETAILS.path]: { witnessName: 'Jo Jones', witnessPhoneNumber: '01234 567890' } };
const nothingElse = { [ANYTHING_ELSE.path]: { anythingElse: '' }, [PHOTOS.path]: { photos: [] } };

const stateWith = (accepted: AcceptedAnswers<ParkingAnswers>, submitted = false): JourneyState<ParkingAnswers> => ({
  rawInput: {},
  accepted,
  errors: {},
  sentCcdFields: [],
  submitted,
  confirmationAnswers: {},
});

const everyPage = [
  YOUR_DETAILS,
  HAS_WITNESS,
  WITNESS_DETAILS,
  ANYTHING_ELSE,
  PHOTOS,
  BEFORE_YOU_SUBMIT,
  CHECK_YOUR_ANSWERS,
];
const withoutWitnessDetails = everyPage.filter(page => page !== WITNESS_DETAILS);

describe('getRoute', () => {
  test('has the pages in order, and ends with check your answers', () => {
    expect(getRoute(journey, { ...details, ...witness })).toEqual(everyPage);
  });

  test('leaves out a page whose condition is not met', () => {
    expect(getRoute(journey, {})).toEqual(withoutWitnessDetails);
    expect(getRoute(journey, { ...details, ...noWitness })).toEqual(withoutWitnessDetails);
  });

  test('ignores answers from a page that is not on the route', () => {
    // The last page depends on an answer from the witness page, which only applies if there is a witness.
    const lastPage = { page: BEFORE_YOU_SUBMIT, showWhen: (answers: Partial<ParkingAnswers>) => !!answers.witnessName };
    const changed = { ...journey, pages: [...journey.pages.slice(0, 3), lastPage] };

    expect(getRoute(changed, { ...witness, ...witnessName })).toContain(BEFORE_YOU_SUBMIT);
    expect(getRoute(changed, { ...noWitness, ...witnessName })).not.toContain(BEFORE_YOU_SUBMIT);
  });

  test('gives a condition only the answers from earlier pages', () => {
    const showWhen = jest.fn().mockReturnValue(true);
    const [first, second, ...rest] = journey.pages;
    getRoute(
      { ...journey, pages: [first, { ...second, showWhen }, ...rest] },
      { ...details, ...witness, ...nothingElse }
    );

    expect(showWhen).toHaveBeenCalledWith(details[YOUR_DETAILS.path]);
  });
});

describe('getRedirect', () => {
  const partWay = stateWith({ ...details, ...witness });

  test('allows completed pages, and the first incomplete one', () => {
    for (const { path } of [YOUR_DETAILS, HAS_WITNESS, WITNESS_DETAILS]) {
      expect(getRedirect(journey, partWay, path)).toBeUndefined();
    }
  });

  test('sends the user to the first incomplete page from any other', () => {
    for (const { path } of [ANYTHING_ELSE, BEFORE_YOU_SUBMIT, CHECK_YOUR_ANSWERS, APPEAL_SUBMITTED]) {
      expect(getRedirect(journey, partWay, path)).toBe(WITNESS_DETAILS.path);
    }
  });

  test('sends the user to check your answers from a page that does not apply, once everything is complete', () => {
    const complete = stateWith({ ...details, ...noWitness, ...nothingElse });
    expect(getRedirect(journey, complete, WITNESS_DETAILS.path)).toBe(CHECK_YOUR_ANSWERS.path);
    expect(getRedirect(journey, complete, CHECK_YOUR_ANSWERS.path)).toBeUndefined();
  });

  test('allows only the confirmation page after submitting', () => {
    const submitted = stateWith({ ...details, ...noWitness, ...nothingElse }, true);
    expect(getRedirect(journey, submitted, APPEAL_SUBMITTED.path)).toBeUndefined();
    expect(getRedirect(journey, submitted, CHECK_YOUR_ANSWERS.path)).toBe(APPEAL_SUBMITTED.path);
  });
});

describe('getNextPage', () => {
  test('is the next page on the route', () => {
    expect(getNextPage(journey, stateWith({ ...details, ...witness }), HAS_WITNESS.path)).toBe(WITNESS_DETAILS.path);
    expect(getNextPage(journey, stateWith({ ...details, ...noWitness }), HAS_WITNESS.path)).toBe(ANYTHING_ELSE.path);
    expect(getNextPage(journey, stateWith({}), BEFORE_YOU_SUBMIT.path)).toBe(CHECK_YOUR_ANSWERS.path);
  });

  test('is undefined for check your answers', () => {
    expect(getNextPage(journey, stateWith({}), CHECK_YOUR_ANSWERS.path)).toBeUndefined();
  });
});

describe('getNextPageAfterChange', () => {
  test('is check your answers if every question is answered', () => {
    const state = stateWith({ ...details, ...noWitness, ...nothingElse });
    expect(getNextPageAfterChange(journey, state)).toBe(CHECK_YOUR_ANSWERS.path);
  });

  test('is the first new question if there is one', () => {
    const state = stateWith({ ...details, ...witness, ...nothingElse });
    expect(getNextPageAfterChange(journey, state)).toBe(WITNESS_DETAILS.path);
  });
});

describe('acceptAnswers', () => {
  const complete = { ...details, ...witness, ...witnessName, ...nothingElse };

  test('replaces the answers from that page', () => {
    const answers = { ...details[YOUR_DETAILS.path], fullName: 'Alex Smith' };
    expect(acceptAnswers(journey, complete, YOUR_DETAILS.path, answers)).toEqual({
      ...complete,
      [YOUR_DETAILS.path]: answers,
    });
  });

  test('leaves out the answers from pages that no longer apply', () => {
    expect(acceptAnswers(journey, complete, HAS_WITNESS.path, noWitness[HAS_WITNESS.path])).toEqual({
      ...details,
      ...noWitness,
      ...nothingElse,
    });
  });
});
