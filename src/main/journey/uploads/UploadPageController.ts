/**
 * Handles requests for pages where users upload files.
 */
import { UploadedFile } from 'express-fileupload';
import { omit } from 'lodash';
import { z } from 'zod';

import { AppRequest } from '../../app/controller/AppRequest';
import { FormError } from '../../app/form/Form';
import { PageController } from '../PageController';
import { getCdamClient } from '../ccd/CdamClient';
import { ErrorCode } from '../error-codes';
import { readForm, validate } from '../form';
import { Journey } from '../journey';
import { Page } from '../page';
import { JourneyState, RawInput } from '../state';

import { isFileOfType } from './file-types';
import type { UploadPage, UploadedDocument } from './upload-page';

/** The names of the buttons in the template. The browser only sends the one that was pressed. */
const CONTINUE_BUTTON = 'saveAndContinue';
const DELETE_BUTTON = 'deleteDocument';

/** The name of the box for choosing a file. */
const FILE_INPUT = 'documents';

/** The IDs of the parts of the template that errors link to. */
const FILE_INPUT_ID = 'file-upload-1';
const FILE_LIST_ID = 'filesUploaded';

const BYTES_PER_MEGABYTE = 1024 * 1024;

const isUploadPage = <Answers>(page: Page<Answers>): page is UploadPage<Partial<Answers>> => 'upload' in page;

/**
 * The user uploads files one at a time, and can delete them again. Each time, they stay on the page, and see the new list.
 *
 * Until they press Continue, the list is part of the page's raw input. Then it is validated and accepted like any other
 * answer, so CCD is always sent the whole of the current list.
 */
export class UploadPageController<Answers> extends PageController<Answers> {
  private readonly uploadPage: UploadPage<Partial<Answers>>;

  constructor(journey: Journey<Answers>, page: Page<Answers>) {
    super(journey, page);
    if (!isUploadPage(page)) {
      throw new Error(`${page.path} isn't an upload page. Use defineUploadPage to create it`);
    }
    this.uploadPage = page;
  }

  protected getTemplateData(_req: AppRequest, state: JourneyState<Answers>): Record<string, unknown> {
    const { description } = this.uploadPage.upload;
    return {
      uploadedDocuments: this.getDocuments(state),
      descriptionFields: description ? { [description.name]: description.field } : {},
    };
  }

  protected async handleForm(req: AppRequest, state: JourneyState<Answers>): Promise<boolean> {
    const { path, upload } = this.uploadPage;
    const body = (req.body ?? {}) as Record<string, unknown>;

    if (DELETE_BUTTON in body) {
      await this.deleteFile(req, state, body[DELETE_BUTTON]);
      return false;
    }

    const isContinuing = CONTINUE_BUTTON in body;
    const rawInput = this.readUploadForm(body, state);
    let errors = this.validateUploadForm(rawInput);
    if (!isContinuing) {
      // They are still adding files, so it doesn't matter yet if there aren't enough.
      errors = errors.filter(error => error.propertyName !== upload.question);
    }

    if (errors.length > 0) {
      state.rawInput[path] = rawInput;
      state.errors[path] = errors;
      return false;
    }

    if (isContinuing) {
      // Any description is dropped, because it's for a file that wasn't uploaded.
      return this.saveAnswers(req, state, this.uploadPage, omit(rawInput, upload.description?.name ?? ''));
    }
    await this.uploadFile(req, state, rawInput);
    return false;
  }

  /** The files on this page, whether or not the user has pressed Continue since uploading them. */
  private getDocuments(state: JourneyState<Answers>): UploadedDocument[] {
    const { path, upload } = this.uploadPage;
    return (state.rawInput[path]?.[upload.question] ?? []) as UploadedDocument[];
  }

  /**
   * Reads the answers from the form. The list of files comes from the session instead. If it came from the form, someone
   * could add another user's files to their own case.
   */
  private readUploadForm(body: Record<string, unknown>, state: JourneyState<Answers>): RawInput {
    const { upload } = this.uploadPage;
    const rawInput = {
      ...readForm<Partial<Answers>>(this.uploadPage, body),
      [upload.question]: this.getDocuments(state),
    };
    if (upload.description) {
      rawInput[upload.description.name] = body[upload.description.name];
    }
    return rawInput;
  }

  /** Validates every question on the page, along with the description of the next file. */
  private validateUploadForm(rawInput: RawInput): FormError[] {
    const { path, upload } = this.uploadPage;
    const errors: FormError[] = [];

    if (upload.description) {
      const { name, schema } = upload.description;
      const result = validate({ path, schema: z.object({ [name]: schema }) }, rawInput);
      errors.push(...('errors' in result ? result.errors : []));
    }

    const result = validate(this.uploadPage, rawInput);
    for (const error of 'errors' in result ? result.errors : []) {
      errors.push(error.propertyName === upload.question ? this.createFileError(ErrorCode.REQUIRED) : error);
    }
    return errors;
  }

  /** Stores the file, and adds it to the list. If that isn't possible, leaves an error to show. */
  private async uploadFile(req: AppRequest, state: JourneyState<Answers>, rawInput: RawInput): Promise<void> {
    const { path, upload } = this.uploadPage;
    const { ccd } = this.journey;
    const documents = this.getDocuments(state);
    // Keeps what the user entered, whether or not the file is accepted.
    state.rawInput[path] = rawInput;

    const file = getChosenFile(req);
    if (!file) {
      state.errors[path] = [this.createFileError(ErrorCode.NO_FILE_CHOSEN)];
      return;
    }
    if (documents.length >= upload.maxFiles) {
      state.errors[path] = [this.createFileError(ErrorCode.TOO_MANY_FILES, FILE_LIST_ID)];
      return;
    }

    const errors: FormError[] = [];
    if (file.size > upload.maxFileSize * BYTES_PER_MEGABYTE) {
      errors.push(this.createFileError(ErrorCode.FILE_TOO_BIG));
    }
    if (!isFileOfType(file.mimetype, upload.fileTypes)) {
      errors.push(this.createFileError(ErrorCode.WRONG_FILE_TYPE));
    }
    if (errors.length > 0) {
      state.errors[path] = errors;
      return;
    }

    let document: UploadedDocument;
    try {
      const client = getCdamClient(req.session.user, req.locals.logger);
      document = await client.upload(file, ccd.caseType, ccd.jurisdiction);
    } catch (error) {
      req.locals.logger.error(`Error uploading a file on ${path}`, error);
      state.errors[path] = [this.createFileError(ErrorCode.UPLOAD_FAILED)];
      return;
    }

    if (upload.description) {
      const { name } = upload.description;
      document.description = rawInput[name] as string;
      // Empties the box, ready for the next file.
      delete state.rawInput[path][name];
    }
    this.replaceDocuments(state, [...documents, document]);
  }

  /** Deletes the file, and takes it off the list. If that isn't possible, leaves an error to show. */
  private async deleteFile(req: AppRequest, state: JourneyState<Answers>, id: unknown): Promise<void> {
    const { path } = this.uploadPage;
    const documents = this.getDocuments(state);

    const document = documents.find(item => item.id === id);
    if (!document) {
      return;
    }

    try {
      await getCdamClient(req.session.user, req.locals.logger).delete(document.id);
    } catch (error) {
      req.locals.logger.error(`Error deleting a file on ${path}`, error);
      state.errors[path] = [this.createFileError(ErrorCode.UPLOAD_FAILED, FILE_LIST_ID)];
      return;
    }

    this.replaceDocuments(
      state,
      documents.filter(item => item !== document)
    );
  }

  /**
   * Changes the list of files. If the page was complete, it no longer is, so the user has to press Continue again before
   * they can submit. Otherwise they could submit a file that has been deleted, or leave out one that they have just added.
   */
  private replaceDocuments(state: JourneyState<Answers>, documents: UploadedDocument[]): void {
    const { path, upload } = this.uploadPage;
    state.rawInput[path] = { ...state.rawInput[path], [upload.question]: documents };
    delete state.accepted[path];
  }

  private createFileError(errorType: ErrorCode, linkTo = FILE_INPUT_ID): FormError {
    return { propertyName: this.uploadPage.upload.question, errorType, linkTo };
  }
}

/** The file that the user chose, or undefined if they didn't choose one. The page only lets them choose one at a time. */
const getChosenFile = (req: AppRequest): UploadedFile | undefined => {
  const files = req.files as Record<string, UploadedFile | UploadedFile[]> | null | undefined;
  return [files?.[FILE_INPUT] ?? []].flat()[0];
};
