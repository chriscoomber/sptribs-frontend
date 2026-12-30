/**
 * Every way an answer can be wrong. Validation returns one of these, and each page has English and Welsh wording for the
 * ones it uses.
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
}
