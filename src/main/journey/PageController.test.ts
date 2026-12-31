/**
 * Runs the example journey in a real Express app with the real templates, and uses it as a browser without JavaScript
 * would. Only CCD is replaced.
 */
import { once } from 'events';
import { AddressInfo } from 'net';

import express, { Application, urlencoded } from 'express';
import session from 'express-session';

import { PARKING_APPEAL, ParkingAnswers } from '../../test/example-journey/journey';
import * as AnythingElse from '../../test/example-journey/pages/anything-else';
import * as AppealSubmitted from '../../test/example-journey/pages/appeal-submitted';
import * as BeforeYouSubmit from '../../test/example-journey/pages/before-you-submit';
import * as CheckYourAnswers from '../../test/example-journey/pages/check-your-answers';
import * as HasWitness from '../../test/example-journey/pages/has-witness';
import * as WitnessDetails from '../../test/example-journey/pages/witness-details';
import * as YourDetails from '../../test/example-journey/pages/your-details';
import { ErrorHandler } from '../modules/error-handler';
import { LanguageToggle } from '../modules/i18n';
import { Nunjucks } from '../modules/nunjucks';
import { generatePageContent } from '../steps/common/common.content';

import * as CcdClientModule from './ccd/CcdClient';
import { ErrorCode } from './error-codes';
import { registerJourney } from './register';
import { JourneyState, startJourney } from './state';

const YOUR_DETAILS = YourDetails.YOUR_DETAILS.path;
const HAS_WITNESS = HasWitness.HAS_WITNESS.path;
const WITNESS_DETAILS = WitnessDetails.WITNESS_DETAILS.path;
const ANYTHING_ELSE = AnythingElse.ANYTHING_ELSE.path;
const BEFORE_YOU_SUBMIT = BeforeYouSubmit.BEFORE_YOU_SUBMIT.path;
const CHECK_YOUR_ANSWERS = CheckYourAnswers.CHECK_YOUR_ANSWERS.path;
const APPEAL_SUBMITTED = AppealSubmitted.APPEAL_SUBMITTED.path;

const DETAILS = {
  fullName: 'Sam Smith',
  'dateOfBirth-day': '1',
  'dateOfBirth-month': '2',
  'dateOfBirth-year': '1990',
};

const WITNESS = { witnessName: 'Jo Jones', witnessPhoneNumber: '01234 567890' };

const ccd = { createCase: jest.fn(), updateCase: jest.fn() };
const logger = { info: jest.fn(), error: jest.fn() };

/** The browser's session, so that tests can look at it or change it. */
let userSession: { journeys?: Record<string, JourneyState<ParkingAnswers>> };
let origin: string;
let server: ReturnType<Application['listen']>;

const createApp = (): Application => {
  const app = express();
  app.use(urlencoded({ extended: false }));
  new ErrorHandler().enableFor(app, logger as never);
  new Nunjucks().enableFor(app);
  app.use((req, res, next) => {
    // Copied through JSON, as a real session store does.
    const stored = JSON.parse(JSON.stringify(userSession));
    const save = (done?: () => void) => {
      const { save: _save, ...data } = req.session;
      userSession = JSON.parse(JSON.stringify(data));
      done?.();
    };
    req.session = { user: { id: '1' }, ...stored, save } as unknown as session.Session & session.SessionData;
    res.on('finish', () => save());
    next();
  });
  new LanguageToggle().enableFor(app);
  app.get('/start', (req, res) => {
    startJourney(req.session as never, PARKING_APPEAL);
    res.redirect(YOUR_DETAILS);
  });
  registerJourney(app, PARKING_APPEAL);
  return app;
};

const open = async (path: string): Promise<{ redirect: string | null; status: number; html: string }> => {
  const response = await fetch(origin + path, { redirect: 'manual' });
  return { redirect: response.headers.get('location'), status: response.status, html: await response.text() };
};

/** Submits a page, and returns where the browser is sent next. */
const submit = async (path: string, body: Record<string, string>): Promise<string | null> => {
  const response = await fetch(origin + path, { method: 'POST', body: new URLSearchParams(body), redirect: 'manual' });
  return response.headers.get('location');
};

const getState = () => userSession.journeys![PARKING_APPEAL.name];

const completeUpTo = async (lastPage: string, witness = 'Yes') => {
  const answers: [string, Record<string, string>][] = [
    [YOUR_DETAILS, DETAILS],
    [HAS_WITNESS, { hasWitness: witness }],
    ...(witness === 'Yes' ? [[WITNESS_DETAILS, WITNESS] as [string, Record<string, string>]] : []),
    [ANYTHING_ELSE, { anythingElse: '' }],
  ];
  for (const [path, body] of answers) {
    await submit(path, body);
    if (path === lastPage) {
      return;
    }
  }
};

describe('PageController', () => {
  beforeAll(async () => {
    jest.spyOn(CcdClientModule, 'getCcdClient').mockReturnValue(ccd as never);
    server = createApp().listen(0);
    await once(server, 'listening');
    origin = `http://localhost:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    server.close();
    await once(server, 'close');
  });

  beforeEach(() => {
    jest.clearAllMocks();
    userSession = {};
    ccd.createCase.mockResolvedValue('1234');
    ccd.updateCase.mockResolvedValue(undefined);
  });

  describe('page order', () => {
    test('goes through every page in turn', async () => {
      expect(await submit(YOUR_DETAILS, DETAILS)).toBe(`${HAS_WITNESS}#`);
      expect(await submit(HAS_WITNESS, { hasWitness: 'Yes' })).toBe(`${WITNESS_DETAILS}#`);
      expect(await submit(WITNESS_DETAILS, WITNESS)).toBe(`${ANYTHING_ELSE}#`);
      expect(await submit(ANYTHING_ELSE, { anythingElse: '' })).toBe(`${BEFORE_YOU_SUBMIT}#`);
      expect(await submit(BEFORE_YOU_SUBMIT, {})).toBe(`${CHECK_YOUR_ANSWERS}#`);
      expect((await open(CHECK_YOUR_ANSWERS)).status).toBe(200);
    });

    test('leaves out a page that does not apply', async () => {
      await completeUpTo(YOUR_DETAILS);
      expect(await submit(HAS_WITNESS, { hasWitness: 'No' })).toBe(`${ANYTHING_ELSE}#`);
    });

    test.each([HAS_WITNESS, CHECK_YOUR_ANSWERS, APPEAL_SUBMITTED])('does not open %s too early', async path => {
      expect((await open(path)).redirect).toBe(YOUR_DETAILS);
    });

    test('does not accept answers to a page that is too early or does not apply', async () => {
      expect(await submit(ANYTHING_ELSE, { anythingElse: 'Hello' })).toBe(YOUR_DETAILS);

      await completeUpTo(HAS_WITNESS, 'No');
      expect(await submit(WITNESS_DETAILS, WITNESS)).toBe(ANYTHING_ELSE);
      expect(Object.keys(getState().accepted)).toEqual([YOUR_DETAILS, HAS_WITNESS]);
    });

    test('sends the user to the last page when they open one that does not apply', async () => {
      await completeUpTo(ANYTHING_ELSE, 'No');
      expect((await open(WITNESS_DETAILS)).redirect).toBe(CHECK_YOUR_ANSWERS);
    });
  });

  describe('changing an answer', () => {
    test('goes straight back to check your answers', async () => {
      await completeUpTo(ANYTHING_ELSE);
      expect(await submit(`${YOUR_DETAILS}?check-answers`, DETAILS)).toBe(`${CHECK_YOUR_ANSWERS}#`);
    });

    test('asks any new questions first', async () => {
      await completeUpTo(ANYTHING_ELSE, 'No');
      expect(await submit(`${HAS_WITNESS}?check-answers`, { hasWitness: 'Yes' })).toBe(
        `${WITNESS_DETAILS}?check-answers#`
      );
      expect((await open(CHECK_YOUR_ANSWERS)).redirect).toBe(WITNESS_DETAILS);
      expect(await submit(`${WITNESS_DETAILS}?check-answers`, WITNESS)).toBe(`${CHECK_YOUR_ANSWERS}#`);
    });

    test('forgets answers that no longer apply, and blanks them in CCD', async () => {
      await completeUpTo(ANYTHING_ELSE);
      ccd.updateCase.mockClear();

      expect(await submit(`${HAS_WITNESS}?check-answers`, { hasWitness: 'No' })).toBe(`${CHECK_YOUR_ANSWERS}#`);
      expect(ccd.updateCase).toHaveBeenCalledTimes(1);
      expect(ccd.updateCase).toHaveBeenCalledWith('1234', 'update-parking-appeal', { witness: null, hasWitness: 'No' });
      expect(JSON.stringify(userSession)).not.toContain('Jo Jones');
    });

    test('forgets what was entered on a page that no longer applies, even if it was never accepted', async () => {
      await completeUpTo(HAS_WITNESS);
      ccd.updateCase.mockRejectedValueOnce(new Error('CCD is down'));
      await submit(WITNESS_DETAILS, WITNESS);
      expect(JSON.stringify(userSession)).toContain('Jo Jones');

      await submit(HAS_WITNESS, { hasWitness: 'No' });
      expect(JSON.stringify(userSession)).not.toContain('Jo Jones');
    });
  });

  describe('raw input and accepted answers', () => {
    test('shows what the user entered, and keeps the parsed answer separately', async () => {
      await submit(YOUR_DETAILS, { ...DETAILS, fullName: '  Sam Smith ' });

      expect(getState().accepted[YOUR_DETAILS].fullName).toBe('Sam Smith');
      const { html } = await open(YOUR_DETAILS);
      expect(html).toContain('value="  Sam Smith "');
      expect(html).toContain('value="1990"');
    });

    test('shows errors once, and keeps what the user entered', async () => {
      const body = { ...DETAILS, fullName: '', 'dateOfBirth-day': '' };
      expect(await submit(`${YOUR_DETAILS}?check-answers`, body)).toBe(`${YOUR_DETAILS}?check-answers#`);

      const { html } = await open(YOUR_DETAILS);
      const { fullName, dateOfBirth } = YourDetails.YOUR_DETAILS.text.en.errors as Record<string, never>;
      expect(html).toContain('href="#fullName"');
      expect(html).toContain(fullName['required']);
      expect(html).toContain('href="#dateOfBirth-day"');
      expect(html).toContain(dateOfBirth['incompleteDay']);
      expect(html).toContain('value="1990"');

      expect((await open(YOUR_DETAILS)).html).not.toContain('href="#fullName"');
    });

    test('uses the wording that all pages share for an error the page has no wording for', async () => {
      await completeUpTo(HAS_WITNESS, 'No');
      await submit(ANYTHING_ELSE, {});

      const { required } = generatePageContent({ language: 'en' });
      expect((await open(ANYTHING_ELSE)).html).toContain(`<a href="#anythingElse">${required}</a>`);
    });

    test('fails, rather than show an error with no wording', async () => {
      userSession = {};
      await open(YOUR_DETAILS);
      getState().errors[YOUR_DETAILS] = [{ propertyName: 'fullName', errorType: ErrorCode.INVALID }];

      expect((await open(YOUR_DETAILS)).status).toBe(500);
      expect((await open(YOUR_DETAILS)).status).toBe(200);
    });

    test('a mistake does not replace an accepted answer', async () => {
      await completeUpTo(YOUR_DETAILS);
      await submit(YOUR_DETAILS, { ...DETAILS, fullName: '' });

      expect(getState().accepted[YOUR_DETAILS].fullName).toBe('Sam Smith');
      expect(ccd.updateCase).not.toHaveBeenCalled();
    });

    test('ignores anything the page does not ask for', async () => {
      await submit(YOUR_DETAILS, { ...DETAILS, caseId: '9999', submitted: 'true', witnessName: 'Jo Jones' });

      expect(getState().caseId).toBe('1234');
      expect(getState().submitted).toBe(false);
      expect(JSON.stringify(userSession)).not.toContain('Jo Jones');
    });
  });

  describe('saving to CCD', () => {
    test('creates the case after the chosen page, then saves each page', async () => {
      await completeUpTo(WITNESS_DETAILS);

      expect(ccd.createCase).toHaveBeenCalledTimes(1);
      expect(ccd.createCase).toHaveBeenCalledWith('ParkingAppeal', 'create-parking-appeal', {
        appellantName: 'Sam Smith',
        appellantDateOfBirth: '1990-02-01',
      });
      expect(ccd.updateCase.mock.calls).toEqual([
        ['1234', 'update-parking-appeal', { hasWitness: 'Yes' }],
        ['1234', 'update-parking-appeal', { witness: { name: 'Jo Jones', phoneNumber: '01234 567890' } }],
      ]);
    });

    test('does not send an update if nothing has changed', async () => {
      await completeUpTo(HAS_WITNESS);
      ccd.updateCase.mockClear();

      expect(await submit(YOUR_DETAILS, DETAILS)).toBe(`${HAS_WITNESS}#`);
      expect(ccd.updateCase).not.toHaveBeenCalled();
    });

    test('keeps the user on the page, with an error, if the case cannot be created', async () => {
      ccd.createCase.mockRejectedValueOnce(new Error('CCD is down'));

      expect(await submit(YOUR_DETAILS, DETAILS)).toBe(`${YOUR_DETAILS}#`);
      expect((await open(HAS_WITNESS)).redirect).toBe(YOUR_DETAILS);
      const { html } = await open(YOUR_DETAILS);
      expect(html).toContain('govuk-error-summary');
      expect(html).toContain('value="Sam Smith"');

      expect(await submit(YOUR_DETAILS, DETAILS)).toBe(`${HAS_WITNESS}#`);
    });

    test('keeps the old answer if a change cannot be saved', async () => {
      await completeUpTo(HAS_WITNESS);
      ccd.updateCase.mockRejectedValueOnce(new Error('CCD is down'));

      expect(await submit(HAS_WITNESS, { hasWitness: 'No' })).toBe(`${HAS_WITNESS}#`);
      expect(getState().accepted[HAS_WITNESS]).toEqual({ hasWitness: 'Yes' });
    });
  });

  test('shows only the confirmation page after submitting, until the user starts again', async () => {
    await completeUpTo(ANYTHING_ELSE);
    getState().submitted = true;

    expect((await open(YOUR_DETAILS)).redirect).toBe(APPEAL_SUBMITTED);
    expect(await submit(YOUR_DETAILS, DETAILS)).toBe(APPEAL_SUBMITTED);
    expect((await open(APPEAL_SUBMITTED)).status).toBe(200);

    await open('/start');
    expect(getState()).toEqual({ rawInput: {}, accepted: {}, errors: {}, submitted: false });
    expect((await open(YOUR_DETAILS)).status).toBe(200);
  });

  test('carries on with an unfinished journey when the user starts again', async () => {
    await completeUpTo(HAS_WITNESS);
    await open('/start');
    expect((await open(WITNESS_DETAILS)).status).toBe(200);
  });

  test('shows pages in Welsh', async () => {
    const { title } = YourDetails.YOUR_DETAILS.text.cy;
    expect((await open(YOUR_DETAILS)).html).not.toContain(title);
    expect((await open(`${YOUR_DETAILS}?lng=cy`)).html).toContain(title);
    expect((await open(YOUR_DETAILS)).html).toContain(title);
  });

  test.each(['en', 'cy'] as const)("shows the journey's service name on every page (%s)", async language => {
    const { serviceName } = PARKING_APPEAL;
    await completeUpTo(ANYTHING_ELSE);
    for (const path of [YOUR_DETAILS, BEFORE_YOU_SUBMIT, CHECK_YOUR_ANSWERS]) {
      const { html } = await open(`${path}?lng=${language}`);
      expect(html).toContain(`>${serviceName[language]}</a>`);
      expect(html.match(/<title>(.*?)<\/title>/s)?.[1]).toContain(serviceName[language]);
    }
  });

  test('keeps the page address when switching language while changing an answer', async () => {
    expect((await open(`${YOUR_DETAILS}?check-answers`)).html).toContain('href="?lng=cy&check-answers"');
  });
});
