/**
 * Zod schemas for kinds of answer that more than one page asks for.
 *
 * A schema validates an answer, and can also change it into the form we want to keep. Every rule needs an `ErrorCode` for
 * when it fails. It goes where Zod takes a message, and replaces Zod's own message, which is in English and not suitable
 * for users.
 *
 * A schema can have several rules, added with `.refine()`. The user sees an error for each one that fails. If a rule has
 * `abort: true` and it fails, the rules after it don't run. For example, an empty email address is only reported as missing,
 * and not as being in the wrong format too.
 *
 * To use several schemas on one answer, chain them with `.pipe()`. Each one only runs if those before it passed.
 *
 * The rules in `app/form/validation.ts` move here once no page uses the old form code.
 */
import { last } from 'lodash';
import { z } from 'zod';

import { CaseDate } from '../app/case/case';
import { YesOrNo } from '../app/case/definition';
import {
  DateValidator,
  containsInvalidCharacters,
  isDateInputInvalid,
  isDateInputNotFilled,
  isEmailValid,
  isFutureDate,
  isMarkDownLinkIncluded,
  isObsoleteDate,
  isPhoneNoValid,
} from '../app/form/validation';

import { ErrorCode } from './error-codes';

/** Text that can't be empty or only spaces. */
export const requiredText = z
  // The error if there is no answer, or it isn't text.
  .string(ErrorCode.REQUIRED)
  // The error if this check fails.
  .refine(value => value.trim() !== '', { error: ErrorCode.REQUIRED, abort: true });

/**
 * Text that can be empty, but can't include a link or HTML. Browsers send a text box even when it's empty, so there is only
 * no answer at all if the request didn't come from our page. If it includes both, the user sees both errors.
 */
export const optionalPlainText = z
  .string(ErrorCode.REQUIRED)
  .refine(value => !isMarkDownLinkIncluded(value), ErrorCode.CONTAINS_MARKDOWN_LINK)
  .refine(value => !containsInvalidCharacters(value), ErrorCode.CONTAINS_INVALID_CHARACTERS);

/**
 * Text such as a name, which can't be empty, or include a link or HTML. The user only sees the first of these errors. That is
 * different from {@link optionalPlainText}, because the old pages that these replace do the same.
 */
export const requiredPlainText = requiredText
  .refine(value => !isMarkDownLinkIncluded(value), { error: ErrorCode.CONTAINS_MARKDOWN_LINK, abort: true })
  .refine(value => !containsInvalidCharacters(value), { error: ErrorCode.CONTAINS_INVALID_CHARACTERS, abort: true });

export const requiredEmailAddress = requiredText.refine(value => !isEmailValid(value), ErrorCode.INVALID);

export const requiredPhoneNumber = requiredText.refine(value => !isPhoneNoValid(value), ErrorCode.INVALID);

export const requiredYesOrNo = z.enum([YesOrNo.YES, YesOrNo.NO], ErrorCode.REQUIRED);

/**
 * A single checkbox that has to be ticked, and has the value "Yes".
 *
 * The template for checkboxes also sends an empty value, so that something is sent when the box isn't ticked. So we get
 * either `''` or `['', 'Yes']`, and the last value is the one that counts.
 */
export const requiredCheckbox = z.preprocess(
  value => (Array.isArray(value) ? last(value) : value),
  z.literal(YesOrNo.YES, ErrorCode.REQUIRED)
);

/** What was entered in one box of a date. A box that is missing from the request counts as empty. */
const datePart = z.string().catch('');

/** Makes a schema from one of the date rules that the old form code also uses. */
const dateRule = (validator: DateValidator) =>
  z.object({ day: datePart, month: datePart, year: datePart }, ErrorCode.REQUIRED).superRefine((date, context) => {
    const error = validator(date);
    if (error) {
      // `custom` is the code that Zod has for rules that aren't built in. `subitemNames` says which boxes to highlight.
      context.addIssue({ code: 'custom', message: error.errorType, params: { subitemNames: error.subitemNames } });
    }
  });

/** A date with something in all three boxes. */
export const filledInDate = dateRule(isDateInputNotFilled);

/** A date that exists. Use it after {@link filledInDate}. */
export const realDate = dateRule(isDateInputInvalid);

/** A date that is today or earlier. Use it after {@link realDate}. */
export const dateNotInFuture = dateRule(isFutureDate);

/** A date in 1900 or later. Use it after {@link realDate}. */
export const dateSince1900 = dateRule(isObsoleteDate);

/** Removes spaces around the numbers in a date. Use it with `.transform()`, after the rules. */
export const trimDate = ({ day, month, year }: CaseDate): CaseDate => ({
  day: day.trim(),
  month: month.trim(),
  year: year.trim(),
});
