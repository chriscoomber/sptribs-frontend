/**
 * Checks that the new pages do the same as the ones they will replace, by using both in the same way, and comparing what
 * the user sees and what is saved in CCD. This is deleted along with the old pages.
 */

// Tells this lint rule that `expectSamePage` makes assertions too. By default, it only looks for `expect`.
/* eslint jest/expect-expect: ['warn', { assertFunctionNames: ['expect', 'expectSamePage', 'expectSameContents'] }] */
import axios from 'axios';
import { isEqual, omit, omitBy } from 'lodash';

import { TestApp } from '../../../test/unit/utils/testApp';
import { CaseApi } from '../../app/case/CaseApi';
import { CaseDocumentManagementClient } from '../../app/document/CaseDocumentManagementClient';
import { CcdClient } from '../../journey/ccd/CcdClient';
import * as CcdClientModule from '../../journey/ccd/CcdClient';
import { registerJourney } from '../../journey/register';
import { CdamClient } from '../../journey/uploads/CdamClient';
import * as CdamClientModule from '../../journey/uploads/CdamClient';
import { Routes } from '../../routes';

import { NEW_CIC_APPEAL } from './journey';

jest.mock('../../app/auth/service/get-service-auth-token', () => ({ getServiceAuthToken: () => 'token' }));

type Body = Record<string, string | string[]>;

const logger = { info: jest.fn(), error: jest.fn() } as never;

const CASE_ID = '1234567812345678';

/** Stands in for CCD, and holds the case that has been saved. */
class FakeCcd {
  data: Record<string, unknown> = {};

  get = async () => ({ data: { token: 'token' } });

  post = async (_url: string, { data }: { data: Record<string, unknown> }) => {
    // Blanking a field and never having set it are the same.
    this.data = omitBy({ ...this.data, ...data }, value => value === null);
    return { data: { id: CASE_ID, state: 'Draft', data: this.data } };
  };
}

/** Stands in for CDAM, and gives each file a different ID. */
class FakeCdam {
  private count = 0;

  post = async (_url: string, form: { getBuffer: () => Buffer }) => {
    this.count++;
    const href = `http://cdam/cases/documents/${this.count}`;
    const originalDocumentName = form
      .getBuffer()
      .toString()
      .match(/filename="(.*?)"/)?.[1];
    return {
      data: { documents: [{ originalDocumentName, _links: { self: { href }, binary: { href: `${href}/binary` } } }] },
    };
  };

  delete = jest.fn().mockResolvedValue({});
}

let oldCcd: FakeCcd;
let newCcd: FakeCcd;
let oldCdam: FakeCdam;
let newCdam: FakeCdam;

const oldApp = new TestApp(express => {
  express.use((req, _res, next) => {
    const documentApi = new CaseDocumentManagementClient({} as never);
    documentApi.client = oldCdam as never;
    Object.assign(req, { locals: { logger, api: new CaseApi(oldCcd as never, logger), documentApi } });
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
    .replace(/<!-- \d* -->/, '')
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
  expect(await newApp.submit(path, body)).toBe(oldNext);
};

/**
 * The words on a page and what the user can fill in. The newer pages for uploading and checking answers have different HTML
 * from the old ones, but these are the same.
 */
// The old upload pages have `documentUploadProceed`, which nothing uses.
const INPUTS_TO_IGNORE = ['_csrf', 'deleteDocument', 'documentUploadProceed'];
const getContents = (html: string) => {
  const main = html.match(/<main.*<\/main>/s)?.[0] ?? '';
  const inputs = [...main.matchAll(/<(input|textarea|button)[^>]*>/g)]
    .map(([tag]) => tag.match(/ name="(.*?)"/)?.[1])
    .filter(name => name && !INPUTS_TO_IGNORE.includes(name));
  const words = main
    .replace(/<!--.*?-->/gs, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
  return { title: html.match(/<title>\s*(.*?)\s*<\/title>/s)?.[1].replace(/\s+/g, ' '), words, inputs };
};

const expectSameContents = async (path: string) => {
  const [oldPage, newPage] = [await oldApp.open(path), await newApp.open(path)];
  expect(newPage.status).toBe(200);
  expect(getContents(newPage.html)).toEqual(getContents(oldPage.html));
};

const uploadToBoth = async (path: string, body: Record<string, string>, file?: File) => {
  const oldNext = await oldApp.submitWithFile(path, body, file);
  expect(await newApp.submitWithFile(path, body, file)).toBe(oldNext);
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

/** Only the last upload page has these, and the others ignore them. */
const TEXT_BOXES = { documentRelevance: '', additionalInformation: '' };

const UPLOAD_PAGES = [
  { path: '/upload-appeal-form', goodType: 'application/pdf', badType: 'image/png', maxFiles: 5 },
  { path: '/upload-supporting-documents', goodType: 'image/png', badType: 'audio/mpeg', maxFiles: 5 },
  {
    path: '/upload-other-information',
    goodType: 'audio/mpeg',
    badType: 'application/zip',
    maxFiles: 20,
    isOptional: true,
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

  beforeAll(() => {
    jest.spyOn(CdamClientModule, 'getCdamClient').mockImplementation(() => new CdamClient(newCdam as never, logger));
  });

  afterAll(() => Promise.all([oldApp.stop(), newApp.stop()]));

  beforeEach(() => {
    oldCcd = new FakeCcd();
    newCcd = new FakeCcd();
    oldCdam = new FakeCdam();
    newCdam = new FakeCdam();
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

  describe.each(UPLOAD_PAGES)('$path', ({ path, goodType, badType, maxFiles, isOptional }) => {
    const file = (name = 'form.pdf', type = goodType) => new File(['contents'], name, { type });

    beforeEach(async () => {
      await completePagesBefore('');
      for (const page of UPLOAD_PAGES.slice(
        0,
        UPLOAD_PAGES.findIndex(item => item.path === path)
      )) {
        await uploadToBoth(page.path, {}, file('earlier.pdf', 'application/pdf'));
        await uploadToBoth(page.path, { saveAndContinue: 'true' });
      }
    });

    test.each(['en', 'cy'])('has the same contents, and the same errors (%s)', async language => {
      await expectSameContents(`${path}?lng=${language}`);
      await uploadToBoth(path, TEXT_BOXES);
      await expectSameContents(path);
      await uploadToBoth(path, TEXT_BOXES, file('a.zip', badType));
      await expectSameContents(path);

      if (!isOptional) {
        await uploadToBoth(path, { ...TEXT_BOXES, saveAndContinue: 'true' });
        await expectSameContents(path);
      }

      for (let i = 1; i <= maxFiles; i++) {
        await uploadToBoth(path, TEXT_BOXES, file(`${i}.pdf`));
      }
      await expectSameContents(path);
      await uploadToBoth(path, TEXT_BOXES, file('one-more.pdf'));
      await expectSameContents(path);
    });

    test('saves the same in CCD', async () => {
      await uploadToBoth(path, TEXT_BOXES, file('a.pdf'));
      await uploadToBoth(path, TEXT_BOXES, file('b.pdf'));
      await uploadToBoth(path, { ...TEXT_BOXES, saveAndContinue: 'true' });
      // The old pages also save an empty answer for each of the upload pages that the user hasn't reached.
      const isEmptyAnswer = (value: unknown) => value === '' || isEqual(value, []);
      expect(omitBy(newCcd.data, isEmptyAnswer)).toEqual(omitBy(oldCcd.data, isEmptyAnswer));
      expect(JSON.stringify(newCcd.data)).toContain('b.pdf');
    });
  });

  describe('the end of the journey', () => {
    const pdf = new File(['contents'], 'form.pdf', { type: 'application/pdf' });
    const information = { additionalInformation: 'Some more information', documentRelevance: '' };

    beforeEach(async () => {
      jest.spyOn(axios, 'get').mockResolvedValue({ data: { status: 'UP' } });
      await completePagesBefore('');
      await uploadToBoth('/upload-appeal-form', {}, pdf);
      await uploadToBoth('/upload-appeal-form', {}, pdf);
      await uploadToBoth('/upload-appeal-form', { saveAndContinue: 'true' });
      await uploadToBoth('/upload-supporting-documents', {}, pdf);
      await uploadToBoth('/upload-supporting-documents', { saveAndContinue: 'true' });
      const relevant = { ...information, documentRelevance: 'It shows what happened' };
      await uploadToBoth('/upload-other-information', relevant, pdf);
      await uploadToBoth('/upload-other-information', information, pdf);
    });

    test.each(['en', 'cy'])('shows and saves the same (%s)', async language => {
      for (const text of ['<b>', '[a](https://example.com)', '<b>[a](https://example.com)</b>']) {
        const wrong = { additionalInformation: text, documentRelevance: text };
        await uploadToBoth('/upload-other-information', { ...wrong, saveAndContinue: 'true' });
        await expectSameContents(`/upload-other-information?lng=${language}`);
      }
      await uploadToBoth('/upload-other-information', { ...information, saveAndContinue: 'true' });
      expect(newCcd.data).toEqual(oldCcd.data);

      const [oldUrl, newUrl] = [await oldApp.open('/equality'), await newApp.open('/equality')].map(
        ({ redirect }) => new URL(`${redirect}`)
      );
      expect(newUrl.origin + newUrl.pathname).toBe(oldUrl.origin + oldUrl.pathname);
      const [oldParams, newParams] = [oldUrl, newUrl].map(url => Object.fromEntries(url.searchParams));
      expect(Object.keys(newParams)).toEqual(Object.keys(oldParams));
      const DIFFERENT = ['pcqId', 'token', 'returnUrl'];
      expect(omit(newParams, DIFFERENT)).toEqual(omit(oldParams, DIFFERENT));

      await newApp.open('/equality?finished');
      await expectSameContents('/check-your-answers');

      expect(await newApp.submit('/check-your-answers', {})).toBe('/application-submitted#');
      await oldApp.submit('/check-your-answers', { saveAndContinue: 'true' });
      expect(omit(newCcd.data, 'dssCaseDataPcqId')).toEqual(omit(oldCcd.data, 'dssCaseDataPcqId'));
      expect(newCcd.data.dssCaseDataPcqId).toBe(newParams.pcqId);
      await expectSameContents('/application-submitted');
    });
  });
});
