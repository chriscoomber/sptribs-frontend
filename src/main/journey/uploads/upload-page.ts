/**
 * What a page that asks for files is made of, and what is kept about each file.
 */
import { z } from 'zod';

import { FormField } from '../../app/form/Form';
import { ErrorCode } from '../error-codes';
import { PagePath, PageText, QuestionPage, QuestionPageText } from '../page';

import { UploadPageController } from './UploadPageController';
import { FileType } from './file-types';

/**
 * A file that the user has uploaded. The file itself is in CDAM, which is the HMCTS service that stores documents. This is
 * the answer that we keep: the name to show, and where to find the file.
 */
export interface UploadedDocument {
  /** The file's ID in CDAM. */
  id: string;
  name: string;
  url: string;
  /** Where the contents of the file can be downloaded. */
  binaryUrl: string;
  /** What the user said about it, if the page asks. */
  description?: string;
}

/** What a page accepts. Its wording has to tell the user about the limits, because it isn't worked out from them. */
export interface UploadDetails<Answers> {
  /** The question whose answer is the list of files. */
  question: keyof Answers & string;
  fileTypes: FileType[];
  maxFiles: number;
  /** The size of the largest file, in megabytes. The app refuses anything over 100 MB, so this can't be more than that. */
  maxFileSize: number;
  /** A question to ask about each file as it is uploaded. Default: don't ask one. */
  description?: {
    /** The name of the text box. Its error wording goes in the page's `errors`, under this name. */
    name: string;
    schema: z.ZodType<string>;
    field: FormField;
  };
}

/**
 * A page where users upload files, one at a time, then continue. It can ask other questions too, which come after the
 * files.
 */
export interface UploadPage<Answers> extends QuestionPage<Answers, typeof UploadPageController> {
  upload: UploadDetails<Answers>;
}

/** What can go wrong with one file. */
type UploadError =
  | ErrorCode.NO_FILE_CHOSEN
  | ErrorCode.FILE_TOO_BIG
  | ErrorCode.WRONG_FILE_TYPE
  | ErrorCode.TOO_MANY_FILES
  | ErrorCode.UPLOAD_FAILED;

/** The wording that the template needs, as well as the title, hint and paragraphs that any page can have. */
interface UploadPageText<Question extends string> extends PageText {
  /** The link that opens the list of requirements. */
  requirementsLabel: string;
  requirements: string[];
  /** Shown under the list of requirements. */
  requirementsWarning: string;
  uploadGuidance: string;
  uploadButton: string;
  /** `Question` is the one for the files. Any other question's errors go here too. */
  errors: Record<Question, Record<UploadError, string>>;
}

/**
 * Creates a page where users upload files. It has the same checks as `defineQuestionPage`, and one more: the question for
 * the files needs wording for each {@link UploadError}.
 */
export const defineUploadPage = <
  Answers,
  Question extends keyof Answers & string,
  Text extends QuestionPageText<Answers> & UploadPageText<Question>,
>(page: {
  path: PagePath;
  upload: UploadDetails<Answers> & { question: Question };
  schema: z.ZodType<Answers>;
  fields: { [Name in keyof Answers]-?: FormField };
  text: { en: Text; cy: NoInfer<Text> };
  /** Only needed if the page has to show something that the default template can't. */
  template?: string;
}): UploadPage<Answers> => ({ template: 'uploads/upload-page', controller: UploadPageController, ...page });

/** The files on a page. The app makes this list itself, as files are uploaded, so there is nothing in it to validate. */
export const optionalDocumentsSchema = z.array(z.custom<UploadedDocument>());

export const requiredDocumentsSchema = optionalDocumentsSchema.min(1, ErrorCode.REQUIRED);

/** Converts a file to CCD's own `Document` type, which links a case to a file in CDAM. */
export const toCcdDocument = (document: UploadedDocument): Record<string, string> => ({
  document_url: document.url,
  document_filename: document.name,
  document_binary_url: document.binaryUrl,
});
