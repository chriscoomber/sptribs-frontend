/**
 * Zod schemas for kinds of answer that more than one page asks for.
 *
 * A schema validates an answer, and can also change it into the form we want to keep. Every rule needs an `ErrorCode` for
 * when it fails. It goes where Zod takes a message, and replaces Zod's own message, which is in English and not suitable
 * for users.
 *
 * To use several rules on one answer, chain them with `.pipe()`. Each one only runs if those before it passed.
 *
 * The rules in `app/form/validation.ts` move here once no page uses the old form code.
 */
import { z } from 'zod';

import { CaseDate } from '../app/case/case';
import { YesOrNo } from '../app/case/definition';
import { DateValidator, isDateInputInvalid, isDateInputNotFilled } from '../app/form/validation';

import { ErrorCode } from './error-codes';

/** Text that can't be empty or only spaces. */
export const requiredText = z
  // The error if there is no answer, or it isn't text.
  .string(ErrorCode.REQUIRED)
  // The error if this check fails.
  .refine(value => value.trim() !== '', ErrorCode.REQUIRED);

export const requiredYesOrNo = z.enum([YesOrNo.YES, YesOrNo.NO], ErrorCode.REQUIRED);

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

/** Removes spaces around the numbers in a date. Use it with `.transform()`, after the rules. */
export const trimDate = ({ day, month, year }: CaseDate): CaseDate => ({
  day: day.trim(),
  month: month.trim(),
  year: year.trim(),
});
