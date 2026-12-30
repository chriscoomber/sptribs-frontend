/**
 * Bugs that the refactor will fix. Each test describes the right behaviour and is expected to fail for now.
 * When a fix makes one pass, Playwright reports it as an error: change `test.fail` to `test`.
 */
import { expect, test } from '@playwright/test';

import { EXISTING_CASE, EXISTING_CASE_POSTCODE } from '../local/mock-services';

import {
  Appeal,
  CHECK_YOUR_ANSWERS,
  PDF,
  answerPagesUntil,
  ccdEventsFor,
  clickContinue,
  expectPath,
  newAppeal,
  startAppeal,
  uploadFile,
} from './new-appeal';

const eventTypesFor = async (appeal: Appeal): Promise<string[]> =>
  (await ccdEventsFor(appeal)).map(event => event.type);

test('a new appeal gets its own case after viewing an existing one', async ({ page }) => {
  await page.goto('/login');
  await page.locator('#ccdReference').fill(EXISTING_CASE);
  await clickContinue(page);
  await page.locator('#postcode').fill(EXISTING_CASE_POSTCODE);
  await clickContinue(page);
  await expectPath(page, '/dashboard');

  const appeal = newAppeal();
  await startAppeal(page);
  await answerPagesUntil(page, appeal, '/representation');
  expect(await eventTypesFor(appeal)).toContain('citizen-cic-create-dss-application');
});

test('a new appeal gets its own case after submitting another', async ({ page }) => {
  const first = newAppeal();
  await startAppeal(page);
  await answerPagesUntil(page, first, CHECK_YOUR_ANSWERS);
  await clickContinue(page);
  await expectPath(page, '/application-submitted');

  const second = newAppeal();
  await startAppeal(page);
  await expect(page.locator('#subjectFullName')).toHaveValue('');
  await answerPagesUntil(page, second, '/upload-appeal-form');
  expect(await eventTypesFor(second)).toContain('citizen-cic-create-dss-application');
  await expect(page.locator('.uploadedFile')).toHaveCount(0);
});

test.fail('a corrected email address is the one submitted', async ({ page }) => {
  const appeal = newAppeal();
  await startAppeal(page);
  await answerPagesUntil(page, appeal, CHECK_YOUR_ANSWERS);
  await page.locator('a[href*="/subject-contact-details"]').first().click();
  await page.locator('#subjectEmailAddress').fill('corrected@example.com');
  await clickContinue(page);
  await page.locator('a[href*="/cica-reference-number"]').click();
  await clickContinue(page);
  await expectPath(page, CHECK_YOUR_ANSWERS);
  await clickContinue(page);
  await expectPath(page, '/application-submitted');

  const submitted = (await ccdEventsFor(appeal)).at(-1);
  expect(submitted?.data?.dssCaseDataSubjectEmailAddress).toBe('corrected@example.com');
});

test.fail('an incomplete appeal cannot be submitted', async ({ page }) => {
  const appeal = newAppeal();
  await startAppeal(page);
  await answerPagesUntil(page, appeal, '/representation');
  // Continue on whichever page the app shows: check your answers today, the first unanswered page once this is fixed.
  await page.goto(CHECK_YOUR_ANSWERS);
  const response = page.waitForResponse(res => res.request().method() === 'POST');
  await clickContinue(page);
  await response;
  expect(await eventTypesFor(appeal)).not.toContain('citizen-cic-submit-dss-application');
});

test.fail('a deleted file is no longer sent to CCD', async ({ page }) => {
  const appeal = newAppeal();
  await startAppeal(page);
  await answerPagesUntil(page, appeal, '/upload-appeal-form');
  await uploadFile(page, { ...PDF, name: 'keep.pdf' });
  await uploadFile(page, { ...PDF, name: 'delete.pdf' });
  await clickContinue(page);
  await expectPath(page, '/upload-supporting-documents');

  await page.goto('/upload-appeal-form');
  await page.locator('.uploadedFile', { hasText: 'delete.pdf' }).getByText('Delete').click();
  await expect(page.locator('.uploadedFile')).toHaveCount(1);
  await clickContinue(page);
  await expectPath(page, '/upload-supporting-documents');

  const saved = (await ccdEventsFor(appeal)).at(-1)?.data?.dssCaseDataTribunalFormDocuments;
  expect(saved.map(document => document.value.documentLink.document_filename)).toEqual(['keep.pdf']);
});

test('a form cannot change which case is saved', async ({ page }) => {
  await startAppeal(page);
  await answerPagesUntil(page, newAppeal(), '/representation');
  await page.locator('#main-form').evaluate(form => {
    form.insertAdjacentHTML('beforeend', '<input type="hidden" name="id" value="9999">');
  });
  await page.locator('input[value=No]').check();
  await clickContinue(page);
  await expectPath(page, '/cica-reference-number');
});

test('timing out does not cause an error', async ({ page }) => {
  await page.clock.install();
  await startAppeal(page);
  const failedRequests: string[] = [];
  page.on('response', response => {
    if (response.status() >= 400) {
      failedRequests.push(`${response.status()} ${response.url()}`);
    }
  });
  await page.clock.fastForward('20:01');
  await expectPath(page, '/timed-out');
  expect(failedRequests).toEqual([]);
});

test.fail('opening the equality page too early does not cause an error', async ({ page }) => {
  await startAppeal(page);
  const response = await page.goto('/equality');
  expect(response?.status()).toBeLessThan(400);
});
