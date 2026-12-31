import { PARKING_APPEAL } from '../../../test/example-journey/journey';
import { ANYTHING_ELSE } from '../../../test/example-journey/pages/anything-else';
import { BEFORE_YOU_SUBMIT } from '../../../test/example-journey/pages/before-you-submit';
import { CHECK_YOUR_ANSWERS } from '../../../test/example-journey/pages/check-your-answers';
import { PHOTOS } from '../../../test/example-journey/pages/photos';
import {
  CONTINUE,
  app,
  ccd,
  cdam,
  completeUpTo,
  getState,
  useParkingAppeal,
} from '../../../test/unit/utils/parkingAppeal';
import { ErrorCode } from '../error-codes';

import { UploadPageController } from './UploadPageController';

const { path } = PHOTOS;
const SAME_PAGE = `${path}#`;

const jpg = (name = 'car.jpg', size = 10) => new File([new Uint8Array(size)], name, { type: 'image/jpeg' });

const upload = (file?: File, whatPhotoShows = '') => app.submitWithFile(path, { whatPhotoShows }, file);
const pressContinue = (whatPhotoShows = '') => app.submitWithFile(path, { ...CONTINUE, whatPhotoShows });
const deleteFile = (name: string) => app.submit(path, { deleteDocument: `id-of-${name}` });

const openPage = async () => (await app.open(path)).html;
const listedFiles = async () =>
  [...(await openPage()).matchAll(/name="deleteDocument"\s+value="id-of-(.*?)"/g)].map(m => m[1]);

/** The errors in the summary, as what each one links to and its wording. */
const shownErrors = async () => {
  const summary = (await openPage()).split('govuk-error-summary__body')[1]?.split('</ul>')[0] ?? '';
  return [...summary.matchAll(/href="(.*?)">(.*?)</g)].map(([, link, wording]) => [link, wording]);
};
const wordingFor = (error: ErrorCode, question = 'photos') => PHOTOS.text.en.errors![question][error];

describe('UploadPageController', () => {
  useParkingAppeal();

  beforeEach(() => completeUpTo(ANYTHING_ELSE.path));

  test('only works for upload pages', () => {
    expect(() => new UploadPageController(PARKING_APPEAL, ANYTHING_ELSE)).toThrow(ANYTHING_ELSE.path);
  });

  test('uploads files one at a time, then saves them when the user continues', async () => {
    ccd.updateCase.mockClear();

    expect(await upload(jpg('one.jpg'), 'My car')).toBe(SAME_PAGE);
    expect(await upload(jpg('two.jpg'))).toBe(SAME_PAGE);
    expect(await listedFiles()).toEqual(['one.jpg', 'two.jpg']);
    expect(await openPage()).toContain('My car');
    expect(cdam.upload).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'one.jpg' }),
      'ParkingAppeal',
      'ParkingTribunal'
    );
    expect(ccd.updateCase).not.toHaveBeenCalled();

    expect(await pressContinue()).toBe(`${BEFORE_YOU_SUBMIT.path}#`);
    const toCcd = (name: string, description: string) => ({
      id: `id-of-${name}`,
      value: {
        file: {
          document_url: `http://cdam/${name}`,
          document_filename: name,
          document_binary_url: `http://cdam/${name}/binary`,
        },
        description,
      },
    });
    expect(ccd.updateCase).toHaveBeenCalledTimes(1);
    expect(ccd.updateCase).toHaveBeenCalledWith('1234567812345678', 'update-parking-appeal', {
      photos: [toCcd('one.jpg', 'My car'), toCcd('two.jpg', '')],
    });
  });

  describe('files that are not accepted', () => {
    test.each([
      ['no file', undefined, ErrorCode.NO_FILE_CHOSEN],
      ['a file that is too big', jpg('big.jpg', 1024 * 1024 + 1), ErrorCode.FILE_TOO_BIG],
      ['the wrong type of file', new File(['a'], 'a.pdf', { type: 'application/pdf' }), ErrorCode.WRONG_FILE_TYPE],
    ])('%s', async (_name, file, error) => {
      expect(await upload(file, 'My car')).toBe(SAME_PAGE);

      expect(cdam.upload).not.toHaveBeenCalled();
      expect(await shownErrors()).toEqual([['#file-upload-1', wordingFor(error)]]);
      // Only shown once. The description is still there.
      expect(await shownErrors()).toEqual([]);
      expect(await openPage()).toContain('value="My car"');
    });

    test('a file with several problems, showing them all in the summary and next to the box', async () => {
      await upload(new File([new Uint8Array(1024 * 1024 + 1)], 'big.pdf', { type: 'application/pdf' }));

      const html = await openPage();
      for (const error of [ErrorCode.FILE_TOO_BIG, ErrorCode.WRONG_FILE_TYPE]) {
        expect(html.split(wordingFor(error))).toHaveLength(3);
      }
    });

    test('a description with several problems, showing them all in the summary and next to the box', async () => {
      await upload(jpg(), '<b>[My car](https://example.com)</b>');

      const html = await openPage();
      for (const error of [ErrorCode.CONTAINS_MARKDOWN_LINK, ErrorCode.CONTAINS_INVALID_CHARACTERS]) {
        expect(html.split(wordingFor(error, 'whatPhotoShows'))).toHaveLength(3);
      }
    });

    test('a file of the biggest size is accepted', async () => {
      await upload(jpg('big.jpg', 1024 * 1024));
      expect(await listedFiles()).toEqual(['big.jpg']);
    });

    test('one more than the maximum', async () => {
      await upload(jpg('one.jpg'));
      await upload(jpg('two.jpg'));
      await upload(jpg('three.jpg'));

      expect(await shownErrors()).toEqual([['#filesUploaded', wordingFor(ErrorCode.TOO_MANY_FILES)]]);
      expect(await listedFiles()).toEqual(['one.jpg', 'two.jpg']);
    });

    test('one that cannot be stored', async () => {
      cdam.upload.mockRejectedValueOnce(new Error('CDAM is down'));
      await upload(jpg());

      expect(await shownErrors()).toEqual([['#file-upload-1', wordingFor(ErrorCode.UPLOAD_FAILED)]]);
      expect(await listedFiles()).toEqual([]);
    });

    test.each([
      ['uploading', (text: string) => upload(jpg(), text)],
      ['continuing', pressContinue],
    ])('one with HTML in its description, when %s', async (_name, submit) => {
      expect(await submit('<b>My car</b>')).toBe(SAME_PAGE);

      expect(cdam.upload).not.toHaveBeenCalled();
      const wording = wordingFor(ErrorCode.CONTAINS_INVALID_CHARACTERS, 'whatPhotoShows');
      expect(await shownErrors()).toEqual([['#whatPhotoShows', wording]]);
    });
  });

  test('cannot be given a list of files in the form', async () => {
    await app.submit(path, { ...CONTINUE, whatPhotoShows: '', photos: 'someone-elses-file' });
    expect(getState().accepted[path]).toEqual({ photos: [] });
  });

  describe('deleting', () => {
    beforeEach(async () => {
      await upload(jpg('one.jpg'));
      await upload(jpg('two.jpg'));
    });

    test('removes the file, and it is no longer sent to CCD', async () => {
      await pressContinue();
      ccd.updateCase.mockClear();

      expect(await deleteFile('one.jpg')).toBe(SAME_PAGE);
      expect(cdam.delete.mock.calls).toEqual([['id-of-one.jpg']]);
      expect(await listedFiles()).toEqual(['two.jpg']);

      await pressContinue();
      const [, , update] = ccd.updateCase.mock.calls[0];
      expect(update.photos).toEqual([expect.objectContaining({ id: 'id-of-two.jpg' })]);
    });

    test('ignores a file that is not on the page', async () => {
      expect(await deleteFile('someone-elses.jpg')).toBe(SAME_PAGE);
      expect(cdam.delete).not.toHaveBeenCalled();
      expect(await listedFiles()).toEqual(['one.jpg', 'two.jpg']);
    });

    test('keeps the file if it cannot be deleted', async () => {
      cdam.delete.mockRejectedValueOnce(new Error('CDAM is down'));
      await deleteFile('one.jpg');

      expect(await shownErrors()).toEqual([['#filesUploaded', wordingFor(ErrorCode.UPLOAD_FAILED)]]);
      expect(await listedFiles()).toEqual(['one.jpg', 'two.jpg']);
    });
  });

  test.each([
    ['uploading', () => upload(jpg('two.jpg'))],
    ['deleting', () => deleteFile('one.jpg')],
  ])('the user has to press Continue again after %s a file', async (_name, change) => {
    await upload(jpg('one.jpg'));
    await pressContinue();
    await app.submit(BEFORE_YOU_SUBMIT.path, {});
    expect((await app.open(CHECK_YOUR_ANSWERS.path)).status).toBe(200);

    await change();
    expect((await app.open(CHECK_YOUR_ANSWERS.path)).redirect).toBe(path);
    expect(await app.submitWithFile(`${path}?check-answers`, { ...CONTINUE, whatPhotoShows: '' })).toBe(
      `${CHECK_YOUR_ANSWERS.path}#`
    );
  });
});
