import { z } from 'zod';

import { CaseDate } from '../app/case/case';
import { YesOrNo } from '../app/case/definition';
import { DateValidator } from '../app/form/validation';

import { ErrorCode } from './error-codes';

/** Text that can't be empty or only spaces. */
export const requiredText = z
  .string({ error: ErrorCode.REQUIRED })
  .refine(value => value.trim() !== '', ErrorCode.REQUIRED);

export const requiredYesOrNo = z.enum([YesOrNo.YES, YesOrNo.NO], { error: ErrorCode.REQUIRED });

const datePart = z.string().catch('');

/** A day, month and year. The checks run in order, and the first one that fails gives the error. */
export const dateWith = (...checks: DateValidator[]): z.ZodType<CaseDate> =>
  z
    .object({ day: datePart, month: datePart, year: datePart })
    .superRefine((date, context) => {
      for (const check of checks) {
        const error = check(date);
        if (error) {
          const paths = error.subitemNames?.map(part => [part]) ?? [[]];
          paths.forEach(path => context.addIssue({ code: 'custom', message: error.errorType, path }));
          return;
        }
      }
    })
    .transform(({ day, month, year }) => ({ day: day.trim(), month: month.trim(), year: year.trim() }));
