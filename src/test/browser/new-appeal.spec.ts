import { expect, test } from '@playwright/test';

import {
  CHECK_YOUR_ANSWERS,
  answerPagesUntil,
  ccdEventsFor,
  clickContinue,
  expectErrorsFor,
  expectPath,
  newAppeal,
  startAppeal,
  uploadFile,
} from './new-appeal';

const uploadedPdf = {
  id: expect.any(String),
  value: {
    documentLink: {
      document_url: expect.any(String),
      document_filename: 'form.pdf',
      document_binary_url: expect.any(String),
    },
    comment: null,
  },
};

const submittedWithoutRepresentative = {
  dssCaseDataSubjectDateOfBirth: '1980-02-01',
  dssCaseDataSubjectEmailAddress: 'subject@example.com',
  dssCaseDataSubjectContactNumber: '07700900982',
  dssCaseDataSubjectAgreeContact: 'Yes',
  dssCaseDataRepresentation: 'No',
  dssCaseDataRepresentationQualified: null,
  dssCaseDataRepresentativeFullName: null,
  dssCaseDataRepresentativeOrganisationName: null,
  dssCaseDataRepresentativeContactNumber: null,
  dssCaseDataRepresentativeEmailAddress: null,
  editCicaCaseDetails: { cicaReferenceNumber: 'X1234567890' },
  cicCaseInitialCicaDecisionDate: '2024-04-03',
  dssCaseDataTribunalFormDocuments: [uploadedPdf],
  dssCaseDataSupportingDocuments: [uploadedPdf],
  dssCaseDataOtherInfoDocuments: [],
  dssCaseDataAdditionalInformation: 'Some more information',
  dssCaseDataPcqId: expect.any(String),
  dssCaseDataLanguagePreference: 'ENGLISH',
};

test('opens the start page from an old link', async ({ page }) => {
  await page.goto('/?edgecaseType=CIC');
  await expect(page.locator('main a[href="/login"]')).toBeVisible();
});

test('submits an appeal without a representative', async ({ page }) => {
  const appeal = newAppeal();
  await startAppeal(page);
  await answerPagesUntil(page, appeal, CHECK_YOUR_ANSWERS);
  await clickContinue(page);

  await expectPath(page, '/application-submitted');
  await expect(page.locator('main')).toContainText('subject@example.com');

  const events = await ccdEventsFor(appeal);
  expect(events[0].type).toBe('citizen-cic-create-dss-application');
  expect(events.filter(event => event.type === 'citizen-cic-create-dss-application')).toHaveLength(1);
  expect(events.at(-1)).toEqual({
    type: 'citizen-cic-submit-dss-application',
    caseId: events[0].caseId,
    data: { ...submittedWithoutRepresentative, dssCaseDataSubjectFullName: appeal.subjectName },
  });
});

test('submits an appeal with a representative', async ({ page }) => {
  const appeal = newAppeal({ hasRepresentative: true });
  await startAppeal(page);
  await answerPagesUntil(page, appeal, CHECK_YOUR_ANSWERS);

  const answers = page.locator('.govuk-summary-list__value');
  await expect(answers).toHaveText([
    appeal.subjectName,
    '1 February 1980',
    'subject@example.com',
    '07700900982',
    'Yes',
    'Yes',
    'Test Representative',
    'Test Organisation',
    '01632960001',
    'representative@example.com',
    'X1234567890',
    '3 April 2024',
    'form.pdf',
    'form.pdf',
    'Some more information',
  ]);

  await clickContinue(page);
  await expectPath(page, '/application-submitted');
  expect((await ccdEventsFor(appeal)).at(-1)?.data).toEqual({
    ...submittedWithoutRepresentative,
    dssCaseDataSubjectFullName: appeal.subjectName,
    dssCaseDataRepresentation: 'Yes',
    dssCaseDataRepresentationQualified: 'Yes',
    dssCaseDataRepresentativeFullName: 'Test Representative',
    dssCaseDataRepresentativeOrganisationName: 'Test Organisation',
    dssCaseDataRepresentativeContactNumber: '01632960001',
    dssCaseDataRepresentativeEmailAddress: 'representative@example.com',
  });
});

test('submits an appeal in Welsh', async ({ page }) => {
  const appeal = newAppeal({ hasRepresentative: true });
  const switchLanguage = async (language: 'en' | 'cy') => {
    await page.locator('a.language').click();
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    // The app has saved the chosen language once the page has loaded
    await page.waitForLoadState();
    return page.locator('h1').first().innerText();
  };
  /** Compares the page's two headings, so that the test doesn't depend on their wording. */
  const expectTranslatedHeading = async () => {
    const english = await switchLanguage('en');
    const welsh = await switchLanguage('cy');
    expect(welsh).not.toBe(english);
  };

  await startAppeal(page);
  await switchLanguage('cy');
  await answerPagesUntil(page, appeal, CHECK_YOUR_ANSWERS, expectTranslatedHeading);
  await expectTranslatedHeading();
  await clickContinue(page);
  await expectPath(page, '/application-submitted');
  await expectTranslatedHeading();

  expect((await ccdEventsFor(appeal)).at(-1)?.data?.dssCaseDataLanguagePreference).toBe('WELSH');
});

test('asks for the missing answers when a page is left empty', async ({ page }) => {
  const requiredFields: Record<string, string[]> = {
    '/subject-details': ['subjectFullName', 'subjectDateOfBirth-day'],
    '/subject-contact-details': ['subjectEmailAddress', 'subjectContactNumber', 'subjectAgreeContact'],
    '/representation': ['representation'],
    '/representation-qualified': ['representationQualified'],
    '/representative-details': [
      'representativeFullName',
      'representativeOrganisationName',
      'representativeContactNumber',
      'representativeEmailAddress',
    ],
    '/cica-reference-number': ['cicaReferenceNumber'],
    '/cica-decision-date': ['initialCicaDecisionDate-day'],
    '/upload-appeal-form': ['file-upload-1'],
    '/upload-supporting-documents': ['file-upload-1'],
  };

  await startAppeal(page);
  await answerPagesUntil(page, newAppeal({ hasRepresentative: true }), CHECK_YOUR_ANSWERS, async path => {
    if (path in requiredFields) {
      await clickContinue(page);
      await expectErrorsFor(page, requiredFields[path]);
    }
  });
});

test('changes an answer from check your answers', async ({ page }) => {
  const appeal = newAppeal({ hasRepresentative: false });
  await startAppeal(page);
  await answerPagesUntil(page, appeal, CHECK_YOUR_ANSWERS);

  await page.locator('a[href*="/cica-reference-number"]').click();
  await expect(page.locator('#cicaReferenceNumber')).toHaveValue('X1234567890');
  await page.locator('#cicaReferenceNumber').fill('1234');
  await clickContinue(page);
  await expectErrorsFor(page, ['cicaReferenceNumber']);

  await page.locator('#cicaReferenceNumber').fill('G999');
  await clickContinue(page);
  await expectPath(page, CHECK_YOUR_ANSWERS);
  await expect(page.locator('main')).toContainText('G999');
});

test('keeps the additional information that was typed when a file is uploaded', async ({ page }) => {
  await startAppeal(page);
  await answerPagesUntil(page, newAppeal(), '/upload-other-information');
  await page.locator('#additionalInformation').fill('Typed before uploading');
  await uploadFile(page);
  await expect(page.locator('#additionalInformation')).toHaveValue('Typed before uploading');
});

test('asks for representative details when the answer changes to yes', async ({ page }) => {
  const appeal = newAppeal({ hasRepresentative: false });
  await startAppeal(page);
  await answerPagesUntil(page, appeal, CHECK_YOUR_ANSWERS);

  await page.locator('a[href*="/representation?"]').click();
  await page.locator('input[value=Yes]').check();
  await clickContinue(page);
  await expectPath(page, '/representation-qualified');
  await page.locator('input[value=No]').check();
  await clickContinue(page);
  await expectPath(page, '/representative-details');
  await page.locator('#representativeFullName').fill('New Representative');
  await page.locator('#representativeOrganisationName').fill('New Organisation');
  await page.locator('#representativeContactNumber').fill('01632960001');
  await page.locator('#representativeEmailAddress').fill('new@example.com');
  await clickContinue(page);

  await expectPath(page, CHECK_YOUR_ANSWERS);
  await expect(page.locator('main')).toContainText('New Representative');
});

test('removes representative details when the answer changes to no', async ({ page }) => {
  const appeal = newAppeal({ hasRepresentative: true });
  await startAppeal(page);
  await answerPagesUntil(page, appeal, CHECK_YOUR_ANSWERS);

  await page.locator('a[href*="/representation?"]').click();
  await page.locator('input[value=No]').check();
  await clickContinue(page);
  await expectPath(page, CHECK_YOUR_ANSWERS);
  await expect(page.locator('main')).not.toContainText('Test Representative');

  await clickContinue(page);
  await expectPath(page, '/application-submitted');
  expect((await ccdEventsFor(appeal)).at(-1)?.data).toMatchObject({
    dssCaseDataRepresentation: 'No',
    dssCaseDataRepresentativeFullName: null,
  });
});
