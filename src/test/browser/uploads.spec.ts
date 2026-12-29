import { expect, test } from '@playwright/test';

import {
  PDF,
  answerPagesUntil,
  ccdEventsFor,
  clickContinue,
  expectErrors,
  expectPath,
  newAppeal,
  recordedCalls,
  startAppeal,
  tryToUpload,
  uploadFile,
} from './new-appeal';

const DOCUMENTS_FIELD = 'dssCaseDataTribunalFormDocuments';

test('uploads several files and saves them to CCD', async ({ page }) => {
  const appeal = newAppeal();
  await startAppeal(page);
  await answerPagesUntil(page, appeal, '/upload-appeal-form');
  await uploadFile(page, { ...PDF, name: 'first.pdf' });
  await uploadFile(page, { ...PDF, name: 'second.pdf' });
  await clickContinue(page);
  await expectPath(page, '/upload-supporting-documents');

  const saved = (await ccdEventsFor(appeal)).at(-1)?.data?.[DOCUMENTS_FIELD];
  expect(saved.map(document => document.value.documentLink.document_filename)).toEqual(['first.pdf', 'second.pdf']);
});

test('deletes an uploaded file', async ({ page }) => {
  await startAppeal(page);
  await answerPagesUntil(page, newAppeal(), '/upload-appeal-form');
  await uploadFile(page, { ...PDF, name: 'keep.pdf' });
  await uploadFile(page, { ...PDF, name: 'delete.pdf' });
  await page.locator('.uploadedFile', { hasText: 'delete.pdf' }).getByText('Delete').click();

  await expect(page.locator('.uploadedFile')).toHaveCount(1);
  await expect(page.locator('.uploadedFile')).toContainText('keep.pdf');
  expect((await recordedCalls()).some(call => call.type === 'document-deleted')).toBe(true);
});

test('rejects a file of the wrong type', async ({ page }) => {
  await startAppeal(page);
  await answerPagesUntil(page, newAppeal(), '/upload-appeal-form');
  await tryToUpload(page, { ...PDF, name: 'archive.zip', mimeType: 'application/zip' });
  await expectErrors(page, ['This service only accepts files in the formats - MS Word, PDF']);
  await expect(page.locator('.uploadedFile')).toHaveCount(0);
});

test('rejects a sixth file', async ({ page }) => {
  await startAppeal(page);
  await answerPagesUntil(page, newAppeal(), '/upload-appeal-form');
  for (let i = 1; i <= 5; i++) {
    await uploadFile(page);
  }
  await tryToUpload(page);
  await expectErrors(page, ['You can upload 5 files only. Delete one of the uploaded files and retry']);
  await expect(page.locator('.uploadedFile')).toHaveCount(5);
});
