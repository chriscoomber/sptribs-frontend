/** Tests checking and submitting the example journey, and its confirmation page. */
import { APPEAL_SUBMITTED } from '../../../test/example-journey/pages/appeal-submitted';
import { CHECK_YOUR_ANSWERS } from '../../../test/example-journey/pages/check-your-answers';
import { HAS_WITNESS } from '../../../test/example-journey/pages/has-witness';
import { PHOTOS } from '../../../test/example-journey/pages/photos';
import { WITNESS_DETAILS } from '../../../test/example-journey/pages/witness-details';
import { YOUR_DETAILS } from '../../../test/example-journey/pages/your-details';
import { app, ccd, completeUpTo, getState, useParkingAppeal } from '../../../test/unit/utils/parkingAppeal';

const { path } = CHECK_YOUR_ANSWERS;

/** The answers on the page, in order. */
const listedAnswers = (html: string) =>
  [...html.matchAll(/<dd class="govuk-summary-list__value">(.*?)<\/dd>/gs)].map(([, answer]) => answer.trim());

describe('CheckYourAnswersController', () => {
  useParkingAppeal();

  test('lists the answers, with links to change them', async () => {
    await completeUpTo(PHOTOS.path);
    const { html } = await app.open(path);

    expect(listedAnswers(html)).toEqual(['Sam Smith', '1 February 1990', 'Yes', 'Jo Jones', '01234 567890', '', '']);
    expect(html).toContain(`href="${WITNESS_DETAILS.path}?check-answers"`);
  });

  test('leaves out answers that do not apply', async () => {
    await completeUpTo(PHOTOS.path, 'No');
    const { html } = await app.open(path);

    expect(listedAnswers(html)).toEqual(['Sam Smith', '1 February 1990', 'No', '', '']);
    expect(html).not.toContain(WITNESS_DETAILS.path);
  });

  test('submits every answer, then shows the case number', async () => {
    await completeUpTo(PHOTOS.path);
    await app.submit(`${HAS_WITNESS.path}?check-answers`, { hasWitness: 'No' });
    ccd.updateCase.mockClear();

    expect(await app.submit(path, {})).toBe(`${APPEAL_SUBMITTED.path}#`);
    expect(ccd.updateCase.mock.calls).toEqual([
      [
        '1234567812345678',
        'submit-parking-appeal',
        {
          appellantName: 'Sam Smith',
          appellantDateOfBirth: '1990-02-01',
          hasWitness: 'No',
          witness: null,
          otherInformation: '',
          photos: [],
          preferredLanguage: 'English',
        },
      ],
    ]);

    expect((await app.open(APPEAL_SUBMITTED.path)).html).toContain('PARKING-1234567812345678');
    expect(JSON.stringify(app.session)).not.toContain('Sam Smith');
  });

  test('blanks a field that does not apply, even if saving it seemed to fail', async () => {
    await completeUpTo(HAS_WITNESS.path);
    ccd.updateCase.mockRejectedValueOnce(new Error('CCD took too long'));
    await app.submit(WITNESS_DETAILS.path, { witnessName: 'Jo Jones', witnessPhoneNumber: '01234 567890' });

    await completeUpTo(PHOTOS.path, 'No');
    await app.submit(path, {});
    const [, , submission] = ccd.updateCase.mock.lastCall;
    expect(submission.witness).toBeNull();
  });

  test('saves the language that the user has chosen', async () => {
    await completeUpTo(PHOTOS.path);
    await app.open(`${path}?lng=cy`);
    await app.submit(path, {});

    const [, , submission] = ccd.updateCase.mock.lastCall;
    expect(submission.preferredLanguage).toBe('Welsh');
  });

  test('keeps the answers if they cannot be submitted, so the user can try again', async () => {
    await completeUpTo(PHOTOS.path);
    ccd.updateCase.mockRejectedValueOnce(new Error('CCD is down'));

    expect(await app.submit(path, {})).toBe(`${path}#`);
    const { html } = await app.open(path);
    expect(html).toContain('govuk-error-summary');
    expect(html).toContain(CHECK_YOUR_ANSWERS.text.en.errorSubmitting);
    expect((await app.open(path)).html).not.toContain('govuk-error-summary');

    expect(await app.submit(path, {})).toBe(`${APPEAL_SUBMITTED.path}#`);
  });

  test('cannot be submitted while a page is incomplete, or twice', async () => {
    await completeUpTo(HAS_WITNESS.path);
    expect(await app.submit(path, {})).toBe(WITNESS_DETAILS.path);

    await completeUpTo(PHOTOS.path);
    await app.submit(path, {});
    ccd.updateCase.mockClear();
    expect(await app.submit(path, {})).toBe(APPEAL_SUBMITTED.path);
    expect(ccd.updateCase).not.toHaveBeenCalled();
    expect(getState().submitted).toBe(true);
    expect((await app.open(YOUR_DETAILS.path)).redirect).toBe(APPEAL_SUBMITTED.path);
  });
});
