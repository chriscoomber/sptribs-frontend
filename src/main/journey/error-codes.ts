/**
 * The error codes that validation can return, which pages turn into wording.
 */

/**
 * Every way an answer can be wrong.
 *
 * Each question's wording for these is in its page's text, under `errors`, then the question's name. If a question has no
 * wording for a code, the wording with that name in `steps/common/common.content.ts` is used. Only `required` has any
 * there. If there is no wording in either place, showing the error fails, so give each question wording for every code
 * that its schema can return. TypeScript can't check this.
 */
export enum ErrorCode {
  REQUIRED = 'required',
  NOT_SELECTED = 'notSelected',
  INVALID = 'invalid',
  CONTAINS_MARKDOWN_LINK = 'containsMarkdownLink',
  CONTAINS_INVALID_CHARACTERS = 'containsInvalidCharacters',
  INCOMPLETE_DAY_AND_MONTH = 'incompleteDayAndMonth',
  INCOMPLETE_DAY_AND_YEAR = 'incompleteDayAndYear',
  INCOMPLETE_MONTH_AND_YEAR = 'incompleteMonthAndYear',
  INCOMPLETE_DAY = 'incompleteDay',
  INCOMPLETE_MONTH = 'incompleteMonth',
  INCOMPLETE_YEAR = 'incompleteYear',
  INVALID_DAY = 'invalidDay',
  INVALID_MONTH = 'invalidMonth',
  INVALID_YEAR = 'invalidYear',
  INVALID_DATE_IN_FUTURE = 'invalidDateInFuture',
  INVALID_DATE_OBSOLETE = 'invalidDateObsolete',

  // For pages where users upload files.
  NO_FILE_CHOSEN = 'noFileChosen',
  FILE_TOO_BIG = 'fileTooBig',
  WRONG_FILE_TYPE = 'wrongFileType',
  TOO_MANY_FILES = 'tooManyFiles',
  /** Something went wrong while uploading or deleting a file. */
  UPLOAD_FAILED = 'uploadFailed',
}

export const isErrorCode = (value: string): value is ErrorCode => Object.values<string>(ErrorCode).includes(value);
