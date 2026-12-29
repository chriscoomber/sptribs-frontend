/** Steps shared by the browser tests: starting an appeal, answering its pages, and reading what reached CCD. */
import { randomUUID } from 'crypto';

import { Page, expect } from '@playwright/test';

const MOCKS = `http://localhost:${process.env.MOCK_PORT ?? 4100}/__mock`;

export interface Appeal {
  /** Tests run at the same time against the same mocks, so each finds its own case by this name. */
  subjectName: string;
  hasRepresentative: boolean;
}

export const newAppeal = (details: Partial<Appeal> = {}): Appeal => ({
  subjectName: `Subject ${randomUUID()}`,
  hasRepresentative: false,
  ...details,
});

export const PDF = { name: 'form.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') };

const fillDate = async (page: Page, field: string, [day, month, year]: string[]): Promise<void> => {
  await page.locator(`#${field}-day`).fill(day);
  await page.locator(`#${field}-month`).fill(month);
  await page.locator(`#${field}-year`).fill(year);
};

const chooseRadio = (page: Page, value: 'Yes' | 'No'): Promise<void> =>
  page.locator(`input[type=radio][value=${value}]`).check();

interface JourneyPage {
  path: string;
  answer: (page: Page, appeal: Appeal) => Promise<void>;
  onlyWithRepresentative?: boolean;
}

/** The pages in the order users see them. `/equality` is missing because it passes users straight through. */
const PAGES: JourneyPage[] = [
  {
    path: '/subject-details',
    answer: async (page, appeal) => {
      await page.locator('#subjectFullName').fill(appeal.subjectName);
      await fillDate(page, 'subjectDateOfBirth', ['1', '2', '1980']);
    },
  },
  {
    path: '/subject-contact-details',
    answer: async page => {
      await page.locator('#subjectEmailAddress').fill('subject@example.com');
      await page.locator('#subjectContactNumber').fill('07700900982');
      await page.locator('input[name=subjectAgreeContact][type=checkbox]').check();
    },
  },
  {
    path: '/representation',
    answer: (page, appeal) => chooseRadio(page, appeal.hasRepresentative ? 'Yes' : 'No'),
  },
  {
    path: '/representation-qualified',
    answer: page => chooseRadio(page, 'Yes'),
    onlyWithRepresentative: true,
  },
  {
    path: '/representative-details',
    answer: async page => {
      await page.locator('#representativeFullName').fill('Test Representative');
      await page.locator('#representativeOrganisationName').fill('Test Organisation');
      await page.locator('#representativeContactNumber').fill('01632960001');
      await page.locator('#representativeEmailAddress').fill('representative@example.com');
    },
    onlyWithRepresentative: true,
  },
  {
    path: '/cica-reference-number',
    answer: page => page.locator('#cicaReferenceNumber').fill('x1234567890'),
  },
  {
    path: '/cica-decision-date',
    answer: page => fillDate(page, 'initialCicaDecisionDate', ['3', '4', '2024']),
  },
  { path: '/upload-appeal-form', answer: page => uploadFile(page) },
  { path: '/upload-supporting-documents', answer: page => uploadFile(page) },
  {
    path: '/upload-other-information',
    answer: page => page.locator('#additionalInformation').fill('Some more information'),
  },
];

export const CHECK_YOUR_ANSWERS = '/check-your-answers';

/** Signs in, which the mocks do without asking for anything, and chooses to start a new appeal. */
export const startAppeal = async (page: Page): Promise<void> => {
  await page.goto('/login');
  await page.locator('#main-form-cancel').click();
  await expectPath(page, '/subject-details');
};

/**
 * Answers each page in turn, checking that they come in the expected order, and stops on arriving at `stopAt`.
 * `beforeAnswering` runs on each page before it is filled in.
 */
export const answerPagesUntil = async (
  page: Page,
  appeal: Appeal,
  stopAt: string,
  beforeAnswering?: (path: string) => Promise<void>
): Promise<void> => {
  for (const { path, answer, onlyWithRepresentative } of PAGES) {
    if (path === stopAt) {
      break;
    }
    if (onlyWithRepresentative && !appeal.hasRepresentative) {
      continue;
    }
    await expectPath(page, path);
    await beforeAnswering?.(path);
    await answer(page, appeal);
    await clickContinue(page);
  }
  await expectPath(page, stopAt);
};

export const clickContinue = (page: Page): Promise<void> => page.locator('button[name=saveAndContinue]').click();

/** Chooses a file and presses "Upload file", without checking that the app accepts it. */
export const tryToUpload = async (page: Page, file = PDF): Promise<void> => {
  await page.locator('#file-upload-1').setInputFiles(file);
  await page.locator('form.formRow button:not([name])').click();
};

export const uploadFile = async (page: Page, file = PDF): Promise<void> => {
  const uploaded = page.locator('.uploadedFile');
  const filesBefore = await uploaded.count();
  await tryToUpload(page, file);
  await expect(uploaded).toHaveCount(filesBefore + 1);
};

/** Checks which questions the error summary links to, and that each error says something, whatever its wording. */
export const expectErrorsFor = async (page: Page, fields: string[]): Promise<void> => {
  const errors = page.locator('.govuk-error-summary__list a');
  await expect(errors).toHaveCount(fields.length);
  for (const [index, field] of fields.entries()) {
    await expect(errors.nth(index)).toHaveAttribute('href', `#${field}`);
    await expect(errors.nth(index)).not.toBeEmpty();
  }
};

/**
 * Compares the path only, so that query strings such as `?check-answers` don't matter. Then waits for the page to load:
 * the app saves the session just before it finishes sending a page, and a quicker test would use the old session.
 */
export const expectPath = async (page: Page, path: string): Promise<void> => {
  await expect(page).toHaveURL(url => url.pathname === path);
  await page.waitForLoadState();
};

type RecordedCall = { type: string; caseId?: string; documentId?: string; data?: Record<string, any> };

/** Every request the app has made to the mock CCD and CDAM, oldest first. */
export const recordedCalls = async (): Promise<RecordedCall[]> => (await fetch(`${MOCKS}/calls`)).json();

/** The CCD events that belong to this appeal's case, oldest first. */
export const ccdEventsFor = async (appeal: Appeal): Promise<RecordedCall[]> => {
  const calls = await recordedCalls();
  const caseId = calls.find(call => call.data?.dssCaseDataSubjectFullName === appeal.subjectName)?.caseId;
  return calls.filter(call => caseId && call.caseId === caseId);
};
