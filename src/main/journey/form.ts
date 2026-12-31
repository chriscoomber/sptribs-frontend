/**
 * Reads and validates what a user submits on a page.
 */
import { FormError } from '../app/form/Form';

import { isErrorCode } from './error-codes';
import { QuestionPage } from './page';
import { RawInput } from './state';

/** Picks out what was sent for each question on the page. Anything else in the POST request is ignored. */
export const readForm = <Answers>(
  page: Pick<QuestionPage<Answers>, 'fields'>,
  body: Record<string, unknown>
): RawInput => Object.fromEntries(Object.keys(page.fields).map(question => [question, readAnswer(question, body)]));

/**
 * Some questions have several boxes, and the browser sends each one separately. They are put together here, so `born-day`
 * and `born-month` become `born: { day, month }`.
 */
const readAnswer = (question: string, body: Record<string, unknown>): unknown => {
  const prefix = `${question}-`;
  const parts = Object.entries(body)
    .filter(([name]) => name.startsWith(prefix))
    .map(([name, value]) => [name.slice(prefix.length), value]);

  return parts.length > 0 ? Object.fromEntries(parts) : body[question];
};

/**
 * Validates the raw input with the page's schema. Returns either the answers to keep, or the errors to show.
 *
 * The user sees every error that the schema gives, so a question can have more than one. Use `abort` in the schema, as
 * explained in `schemas.ts`, for a rule that makes the ones after it pointless.
 */
export const validate = <Answers>(
  page: Pick<QuestionPage<Answers>, 'path' | 'schema'>,
  rawInput: RawInput
): { answers: Answers } | { errors: FormError[] } => {
  const result = page.schema.safeParse(rawInput);
  if (result.success) {
    return { answers: result.data };
  }

  const errors: FormError[] = [];
  for (const issue of result.error.issues) {
    const propertyName = String(issue.path[0]);
    // Zod's own `issue.code` has a fixed set of values, such as `invalid_type`, so schemas give our code as the message.
    const errorType = issue.message;
    if (!isErrorCode(errorType)) {
      throw new Error(
        `The schema for ${propertyName} on ${page.path} returned "${errorType}", which is not an ErrorCode`
      );
    }

    const subitemNames = issue.code === 'custom' ? issue.params?.subitemNames : undefined;
    errors.push({ propertyName, errorType, ...(subitemNames && { subitemNames }) });
  }
  return { errors };
};
