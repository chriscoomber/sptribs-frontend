import { Page, expect, test } from '@playwright/test';

import { EXISTING_CASE, EXISTING_CASE_POSTCODE, FORBIDDEN_CASE } from '../local/mock-services';

import { clickContinue, expectPath } from './new-appeal';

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
  await expect(page.locator('h1')).toHaveText('You are not authorised to view this appeal');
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
