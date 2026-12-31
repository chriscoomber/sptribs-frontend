import { Page, expect, test } from '@playwright/test';

import { EXISTING_CASE, EXISTING_CASE_POSTCODE, FORBIDDEN_CASE } from '../local/mock-services';

import { answerPagesUntil, ccdEventsFor, clickContinue, expectPath, newAppeal, startAppeal } from './new-appeal';

const lookUp = async (page: Page, caseReference: string): Promise<void> => {
  await page.goto('/login');
  await expectPath(page, '/cica-lookup');
  await page.locator('#ccdReference').fill(caseReference);
  await clickContinue(page);
};

const enterPostcode = async (page: Page, postcode: string): Promise<void> => {
  await expectPath(page, '/cica-postcode-verification');
  await page.locator('#postcode').fill(postcode);
  await clickContinue(page);
};

test('shows and downloads the documents for an existing case', async ({ page }) => {
  await lookUp(page, EXISTING_CASE);
  await enterPostcode(page, EXISTING_CASE_POSTCODE);

  await expectPath(page, '/dashboard');
  await expect(page.locator('main')).toContainText('direction.txt');

  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download' }).click();
  expect((await download).suggestedFilename()).toBe('direction.txt');
});

test('refuses the wrong postcode', async ({ page }) => {
  await lookUp(page, EXISTING_CASE);
  await enterPostcode(page, 'EC1A 1BB');
  await expectPath(page, '/postcode-error');
});

test('refuses a case that belongs to someone else', async ({ page }) => {
  await lookUp(page, FORBIDDEN_CASE);
  await expectPath(page, '/not-authorised');
});

test('offers a new appeal when the case is not found', async ({ page }) => {
  await lookUp(page, '9999888877776666');
  await expectPath(page, '/cica-confirm-new');
  await page.locator('input[type=radio]').first().check();
  await clickContinue(page);
  await expectPath(page, '/subject-details');
});

test('an unfinished appeal is kept while the dashboard is used', async ({ page }) => {
  const appeal = newAppeal();
  await startAppeal(page);
  await answerPagesUntil(page, appeal, '/representation');

  await lookUp(page, EXISTING_CASE);
  await enterPostcode(page, EXISTING_CASE_POSTCODE);
  await expectPath(page, '/dashboard');
  await lookUp(page, '9999888877776666');
  await expectPath(page, '/cica-confirm-new');
  await page.locator('input[value=Yes]').check();
  await clickContinue(page);

  await expectPath(page, '/subject-details');
  await expect(page.locator('#subjectFullName')).toHaveValue(appeal.subjectName);
  await answerPagesUntil(page, appeal, '/cica-reference-number');
  const events = (await ccdEventsFor(appeal)).map(event => event.type);
  expect(events).toEqual(['citizen-cic-create-dss-application', 'citizen-cic-update-dss-application']);
});
