import { expect, test } from '@playwright/test';

import {
  CHECK_YOUR_ANSWERS,
  answerPagesUntil,
  ccdEventsFor,
  clickContinue,
  expectErrors,
  expectPath,
  newAppeal,
  startAppeal,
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

test('submits an appeal without a representative', async ({ page }) => {
  const appeal = newAppeal();
  await startAppeal(page);
  await answerPagesUntil(page, appeal, CHECK_YOUR_ANSWERS);
  await clickContinue(page);

  await expectPath(page, '/application-submitted');
  await expect(page.locator('main')).toContainText('Tribunal form sent');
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
  const headings: string[] = [];
  const recordHeading = async () => {
    await expect(page.locator('html')).toHaveAttribute('lang', 'cy');
    headings.push(await page.locator('h1').first().innerText());
  };

  await startAppeal(page);
  await page.getByRole('link', { name: 'Cymraeg' }).click();
  await answerPagesUntil(page, appeal, CHECK_YOUR_ANSWERS, recordHeading);
  await recordHeading();
  await clickContinue(page);
  await expectPath(page, '/application-submitted');
  await recordHeading();

  expect(headings).toEqual([
    "Pwy sy'n destun yr apêl hon?",
    'Rhowch fanylion cyswllt',
    'A oes cynrychiolydd wedi’i enwi ar y ffurflen tribiwnlys sydd wedi’i llenwi?',
    'A yw’r cynrychiolydd a enwyd wedi cymhwyso yn y gyfraith?',
    'Manylion y cynrychiolydd',
    'Rhowch eich cyfeirnod Awdurdod Digolledu am Anafiadau Troseddol (CICA)',
    'Rhowch ddyddiad eich llythyr adolygiad cychwynnol o benderfyniad yr Awdurdod Digolledu am Anafiadau Troseddol (CICA)',
    'Llwytho ffurflen y tribiwnlys',
    'Llwytho dogfennau ategol',
    'Ychwanegu gwybodaeth i apêl',
    'Gwiriwch eich atebion cyn cyflwyno eich ffurflen tribiwnlys',
    'Ffurflen y tribiwnlys wedi’i hanfon',
  ]);
  expect((await ccdEventsFor(appeal)).at(-1)?.data?.dssCaseDataLanguagePreference).toBe('WELSH');
});

test('asks for the missing answers when a page is left empty', async ({ page }) => {
  const errorsByPage: Record<string, string[]> = {
    '/subject-details': ['Enter full name', 'Enter date of birth'],
    '/subject-contact-details': [
      'Enter an email address',
      'Enter a contact number',
      'You must agree to be contacted using the details provided to continue',
    ],
    '/representation': ['You must select an answer before you can proceed further'],
    '/representation-qualified': ['You must select an answer before you can proceed further'],
    '/representative-details': [
      'Enter full name of the representative',
      'Enter organisation or business name of the representative',
      'Enter a contact number of the representative',
      'Enter an email address of the representative',
    ],
    '/cica-reference-number': ['Enter CICA reference number'],
    '/cica-decision-date': ['Enter date of CICA initial review decision letter'],
    '/upload-appeal-form': ['You must upload the application before you can proceed further'],
    '/upload-supporting-documents': ['You must upload supporting documentation before you can proceed further'],
  };

  await startAppeal(page);
  await answerPagesUntil(page, newAppeal({ hasRepresentative: true }), CHECK_YOUR_ANSWERS, async path => {
    if (path in errorsByPage) {
      await clickContinue(page);
      await expectErrors(page, errorsByPage[path]);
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
  await expectErrors(page, ['CICA reference number must begin with the letter X or G']);

  await page.locator('#cicaReferenceNumber').fill('G999');
  await clickContinue(page);
  await expectPath(page, CHECK_YOUR_ANSWERS);
  await expect(page.locator('main')).toContainText('G999');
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
