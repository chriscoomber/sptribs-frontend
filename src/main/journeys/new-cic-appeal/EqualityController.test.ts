import axios from 'axios';
import config from 'config';
import { Application } from 'express';

import { TestApp } from '../../../test/unit/utils/testApp';
import * as CcdClientModule from '../../journey/ccd/CcdClient';
import { registerJourney } from '../../journey/register';
import { JourneyState } from '../../journey/state';
import { createToken } from '../../steps/edge-case/equality/createToken';

import { CicAnswers, NEW_CIC_APPEAL } from './journey';
import { CHECK_YOUR_ANSWERS } from './pages/check-your-answers';
import { EQUALITY } from './pages/equality';
import { SUBJECT_DETAILS } from './pages/subject-details';

const { path } = EQUALITY;
const NEXT_PAGE = CHECK_YOUR_ANSWERS.path;

const app = new TestApp<{ journeys: Record<string, Partial<JourneyState<CicAnswers>>>; lang?: string }>(
  (express: Application) => registerJourney(express, NEW_CIC_APPEAL)
);
const getState = () => app.session.journeys[NEW_CIC_APPEAL.name];

/** Fills in the session as if the user has just finished the page before this one. */
const arrive = (age = 40) => {
  const today = new Date();
  const subjectDateOfBirth = {
    day: `${today.getDate()}`,
    month: `${today.getMonth() + 1}`,
    year: `${today.getFullYear() - age}`,
  };
  const pagesBefore = NEW_CIC_APPEAL.pages.map(({ page }) => page.path).filter(page => page !== path);
  const accepted = Object.fromEntries(pagesBefore.map(page => [page, {}]));
  accepted[SUBJECT_DETAILS.path] = { subjectDateOfBirth, subjectEmailAddress: 'sam+1@example.com' };
  app.session = {
    journeys: {
      [NEW_CIC_APPEAL.name]: {
        rawInput: {},
        accepted,
        errors: {},
        sentCcdFields: [],
        caseId: '1234567812345678',
        submitted: false,
        confirmationAnswers: {},
      },
    },
  };
};

const open = async (address = path) => (await app.open(address)).redirect;

/** Opens the page, checks that it goes to the questionnaire, and returns what the questionnaire is given. */
const openQuestionnaire = async (): Promise<Record<string, string>> => {
  const url = new URL(`${await open()}`);
  expect(url.origin).toBe(config.get('services.equalityAndDiversity.url'));
  return Object.fromEntries(url.searchParams);
};

describe('EqualityController', () => {
  const getHealth = jest.spyOn(axios, 'get');

  beforeAll(() => app.start());
  afterAll(() => app.stop());

  beforeEach(() => {
    getHealth.mockReset().mockResolvedValue({ data: { status: 'UP' } });
    arrive();
  });

  test('cannot be opened before the pages before it are complete', async () => {
    app.session = { journeys: {} };
    expect(await open()).toBe(SUBJECT_DETAILS.path);
    expect(getHealth).not.toHaveBeenCalled();
  });

  test('sends the user to the questionnaire with their details, and a token that proves we sent them', async () => {
    const { token, ...parameters } = await openQuestionnaire();

    expect(parameters).toEqual({
      actor: 'APPLICANT',
      serviceId: 'SpecialTribunals_CIC',
      ccdCaseId: '1234567812345678',
      pcqId: expect.any(String),
      partyId: 'sam+1@example.com',
      language: 'en',
      returnUrl: expect.stringMatching(/\/equality\?finished$/),
      ageCheck: '2',
    });
    expect(token).toBe(createToken(parameters as never, config.get('services.equalityAndDiversity.tokenKey')));
  });

  test('gives the questionnaire the language the user has chosen', async () => {
    app.session.lang = 'cy';
    expect((await openQuestionnaire()).language).toBe('cy');
  });

  test('sends the user on once they come back, and never to the questionnaire again', async () => {
    const { pcqId } = await openQuestionnaire();

    expect(await open(`${path}?finished`)).toBe(NEXT_PAGE);
    expect(await open()).toBe(NEXT_PAGE);
    expect(getState().accepted![path]).toEqual({ pcqId });
  });

  test('sends the user again, with the same ID, if they left without finishing', async () => {
    const { pcqId } = await openQuestionnaire();
    expect((await openQuestionnaire()).pcqId).toBe(pcqId);
  });

  test('does not stop the user submitting if they left without finishing', async () => {
    const { pcqId } = await openQuestionnaire();
    const updateCase = jest.fn();
    jest.spyOn(CcdClientModule, 'getCcdClient').mockReturnValue({ updateCase } as never);

    expect((await app.open(NEXT_PAGE)).status).toBe(200);
    await app.submit(NEXT_PAGE, {});
    expect(updateCase).toHaveBeenCalledWith(
      '1234567812345678',
      NEW_CIC_APPEAL.ccd.events.submit,
      expect.objectContaining({ dssCaseDataPcqId: pcqId })
    );
  });

  test.each([
    [18, '2'],
    [17, '1'],
    [16, '1'],
  ])('tells the questionnaire the age group of someone aged %s', async (age, ageCheck) => {
    arrive(age);
    expect((await openQuestionnaire()).ageCheck).toBe(ageCheck);
  });

  const switchOff = () => {
    const get = config.get.bind(config);
    jest
      .spyOn(config, 'get')
      .mockImplementation(name => (name === 'services.equalityAndDiversity.enabled' ? false : get(name)));
  };

  test.each([
    ['the user is under 16', () => arrive(15)],
    ['the questionnaire is not working', () => getHealth.mockResolvedValue({ data: { status: 'DOWN' } })],
    ['the questionnaire does not answer', () => getHealth.mockRejectedValue(new Error('timed out'))],
    ['the questionnaire is switched off', switchOff],
  ])('goes straight to the next page if %s', async (_reason, setUp) => {
    setUp();
    expect(await open()).toBe(NEXT_PAGE);
    expect((await app.open(NEXT_PAGE)).status).toBe(200);
    expect(getState().accepted![path]).toEqual({});
  });
});
