import { FormError, FormField } from '../app/form/Form';

import { ErrorCode } from './error-codes';
import { QuestionPage } from './page';
import { AcceptedAnswers, TypedInput } from './state';

const DATE_PARTS = ['day', 'month', 'year'];

/** Picks out what was sent for each question on the page. Anything else in the request is dropped. */
export const readForm = (page: QuestionPage, body: Record<string, unknown>): TypedInput =>
  Object.fromEntries(Object.entries(page.fields).map(([name, field]) => [name, readField(name, field, body)]));

const readField = (name: string, field: FormField, body: Record<string, unknown>): unknown => {
  switch (field.type) {
    case 'date':
      // The browser sends one value for each box, such as `dateOfBirth-day`.
      return Object.fromEntries(DATE_PARTS.map(part => [part, body[`${name}-${part}`] ?? '']));
    default:
      return body[name];
  }
};

type ValidationResult = { answers: AcceptedAnswers; errors?: undefined } | { answers?: undefined; errors: FormError[] };

/** Checks what was typed against the page's schema. Returns the answers to keep, or the first error for each question. */
export const validate = (page: QuestionPage, typed: TypedInput): ValidationResult => {
  const result = page.schema.safeParse(typed);
  if (result.success) {
    return { answers: result.data };
  }

  const errors = new Map<string, FormError>();
  for (const { path, message } of result.error.issues) {
    const [question, part] = path.map(String);
    if (!Object.values<string>(ErrorCode).includes(message)) {
      throw new Error(`The schema for ${question} on ${page.url} returned "${message}", which is not an ErrorCode`);
    }

    const error = errors.get(question) ?? { propertyName: question, errorType: message };
    if (part && error.errorType === message) {
      // The error is about part of the answer, such as the day in a date, so highlight only that.
      error.subitemNames = [...(error.subitemNames ?? []), part];
    }
    errors.set(question, error);
  }
  return { errors: [...errors.values()] };
};
