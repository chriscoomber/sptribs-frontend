/**
 * Checks that the new pages do the same as the ones they will replace, by using both in the same way, and comparing what
 * the user sees and what is saved in CCD. This is deleted along with the old pages.
 */

// Tells this lint rule that `expectSamePage` makes assertions too. By default, it only looks for `expect`.
/* eslint jest/expect-expect: ['warn', { assertFunctionNames: ['expect', 'expectSamePage'] }] */
import { omitBy } from 'lodash';

import { TestApp } from '../../../test/unit/utils/testApp';
import { CaseApi } from '../../app/case/CaseApi';
import { CcdClient } from '../../journey/ccd/CcdClient';
import * as CcdClientModule from '../../journey/ccd/CcdClient';
import { registerJourney } from '../../journey/register';
import { Routes } from '../../routes';

import { NEW_CIC_APPEAL } from './journey';

type Body = Record<string, string | string[]>;

const logger = { info: jest.fn(), error: jest.fn() } as never;

/** Stands in for CCD, and holds the case that has been saved. */
class FakeCcd {
  data: Record<string, unknown> = {};

  get = async () => ({ data: { token: 'token' } });

  post = async (_url: string, { data }: { data: Record<string, unknown> }) => {
    // Blanking a field and never having set it are the same.
    this.data = omitBy({ ...this.data, ...data }, value => value === null);
    return { data: { id: '1234', state: 'Draft', data: this.data } };
  };
}

let oldCcd: FakeCcd;
let newCcd: FakeCcd;

const oldApp = new TestApp(express => {
  express.use((req, _res, next) => {
    Object.assign(req, { locals: { logger, api: new CaseApi(oldCcd as never, logger) } });
    next();
  });
  new Routes().enableFor(express);
});
const newApp = new TestApp(express => registerJourney(express, NEW_CIC_APPEAL));

/**
 * Removes differences that don't affect the user: spacing, a class that is listed twice, and a comment with the case ID,
 * which only the old pages have.
 */
const tidy = (html: string): string =>
  html
    .replace(/<!-- (1234)? -->/, '')
    .replace(/class="([^"]*)"/g, (_match, names) => `class="${[...new Set(names.trim().split(/\s+/))].join(' ')}"`)
    .replace(/\s+/g, ' ')
    .replace(/> ?</g, '>\n<');

const expectSamePage = async (path: string) => {
  const [oldPage, newPage] = [await oldApp.open(path), await newApp.open(path)];
  expect(newPage.status).toBe(200);
  expect(tidy(newPage.html)).toBe(tidy(oldPage.html));
};

/** Submits the same thing to both, and checks that they go to the same place. */
const submitToBoth = async (path: string, body: Body) => {
  const oldNext = await oldApp.submit(path, body);
  // The new journey doesn't have the uploads pages yet.
  const expected = oldNext === '/upload-appeal-form#' ? '/check-your-answers#' : oldNext;
  expect(await newApp.submit(path, body)).toBe(expected);
};

const dateOf = (question: string, day: string, month: string, year: string): Body => ({
  [`${question}-day`]: day,
  [`${question}-month`]: month,
  [`${question}-year`]: year,
});

/** Bodies that each have one wrong answer to this question. */
const wrongText = (question: string, ...others: string[]): Body[] =>
  ['', '  ', ...others].map(value => ({ [question]: value }));
/** For questions where the old page removes spaces before showing the answer again. The new one shows what was entered. */
const wrongTrimmedText = (question: string, ...others: string[]): Body[] =>
  ['', ...others].map(value => ({ [question]: value }));
const wrongPlainText = (question: string, ...others: string[]): Body[] =>
  wrongText(question, '[a](https://example.com)', '<b>', '<[a](http://example.com)>', ...others);
const wrongDates = (question: string): Body[] =>
  [
    ['', '', ''],
    ['', '2', '1990'],
    ['1', '', '1990'],
    ['1', '2', ''],
    ['', '', '1990'],
    ['', '2', ''],
    ['1', '', ''],
    [' ', '2', '1990'],
    ['32', '2', '1990'],
    ['1', '13', '1990'],
    ['1', '2', '90'],
    ['30', '2', '1990'],
    ['29', '2', '2023'],
    ['0', '0', '0'],
    ['a', 'b', 'c'],
    ['1.5', '2', '1990'],
  ].map(([day, month, year]) => dateOf(question, day, month, year));

const PAGES: { path: string; valid: Body; invalid: Body[] }[] = [
  {
    path: '/subject-details',
    valid: { subjectFullName: 'Sam Smith', ...dateOf('subjectDateOfBirth', '1', '2', '1990') },
    invalid: [
      ...wrongPlainText('subjectFullName'),
      ...wrongDates('subjectDateOfBirth'),
      dateOf('subjectDateOfBirth', '1', '1', '2999'),
      dateOf('subjectDateOfBirth', '31', '12', '1899'),
    ],
  },
  {
    path: '/subject-contact-details',
    valid: {
      subjectEmailAddress: 'sam@example.com',
      subjectContactNumber: '01632 960 001',
      subjectAgreeContact: ['', 'Yes'],
    },
    invalid: [
      ...wrongTrimmedText('subjectEmailAddress', 'sam', 'sam@', 'sam smith@example.com'),
      ...wrongTrimmedText('subjectContactNumber', '01632', 'a phone number', '0163296000x'),
      { subjectAgreeContact: '' },
    ],
  },
  { path: '/representation', valid: { representation: 'Yes' }, invalid: [{ representation: '' }] },
  {
    path: '/representation-qualified',
    valid: { representationQualified: 'No' },
    invalid: [{ representationQualified: '' }],
  },
  {
    path: '/representative-details',
    valid: {
      representativeFullName: 'Alex Jones',
      representativeOrganisationName: 'Jones & Co',
      representativeContactNumber: '07700 900 982',
      representativeEmailAddress: 'alex@example.com',
    },
    invalid: [
      ...wrongPlainText('representativeFullName'),
      ...wrongPlainText('representativeOrganisationName'),
      ...wrongText('representativeContactNumber', '01632', 'a phone number'),
      ...wrongText('representativeEmailAddress', 'alex', ' alex@example.com'),
    ],
  },
  {
    path: '/cica-reference-number',
    valid: { cicaReferenceNumber: 'X1234' },
    invalid: wrongPlainText('cicaReferenceNumber', '1234', ' X1234'),
  },
  {
    path: '/cica-decision-date',
    valid: dateOf('initialCicaDecisionDate', '1', '2', '2025'),
    invalid: wrongDates('initialCicaDecisionDate'),
  },
];

const completePagesBefore = async (lastPath: string) => {
  for (const { path, valid } of PAGES) {
    if (path === lastPath) {
      return;
    }
    await submitToBoth(path, valid);
  }
};

describe('the new CIC pages match the old ones', () => {
  beforeAll(async () => {
    jest.spyOn(CcdClientModule, 'getCcdClient').mockImplementation(() => new CcdClient(newCcd as never, logger));
    await Promise.all([oldApp.start(), newApp.start()]);
  });

  afterAll(() => Promise.all([oldApp.stop(), newApp.stop()]));

  beforeEach(() => {
    oldCcd = new FakeCcd();
    newCcd = new FakeCcd();
    oldApp.session = { userCase: { id: '' } };
    newApp.session = {};
  });

  describe.each(PAGES)('$path', ({ path, valid, invalid }) => {
    beforeEach(() => completePagesBefore(path));

    test.each(['en', 'cy'])('looks the same before and after it is filled in (%s)', async language => {
      await expectSamePage(`${path}?lng=${language}`);
      await expectSamePage(`${path}?lng=${language}&check-answers`);

      await submitToBoth(path, valid);
      await expectSamePage(path);
    });

    test.each(invalid)('shows the same errors for %j', async wrongAnswer => {
      const body = { ...valid, ...wrongAnswer };
      for (const language of ['en', 'cy']) {
        await submitToBoth(path, body);
        await expectSamePage(`${path}?lng=${language}`);
      }
    });
  });

  test.each(['Yes', 'No'])(
    'saves the same in CCD after each page, with "%s" to having a representative',
    async answer => {
      const differentAnswers: Record<string, Body> = {
        '/representation': { representation: answer },
        // This is saved with a capital letter. The new page still shows what the user entered.
        '/cica-reference-number': { cicaReferenceNumber: 'x1234' },
      };
      const pagesToSkip = answer === 'No' ? ['/representation-qualified', '/representative-details'] : [];

      for (const { path, valid } of PAGES.filter(page => !pagesToSkip.includes(page.path))) {
        await submitToBoth(path, differentAnswers[path] ?? valid);
        expect(newCcd.data).toEqual(oldCcd.data);
      }
      expect(newCcd.data).not.toEqual({});
    }
  );
});
