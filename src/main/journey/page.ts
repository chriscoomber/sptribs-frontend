import { z } from 'zod';

import { FormField } from '../app/form/Form';

import { ErrorCode } from './error-codes';

export type PageUrl = `/${string}`;

/** A page's wording in one language. Labels and hints can use any other names, which `fields` and templates look up. */
export interface PageText {
  title: string;
  [name: string]: unknown;
}

interface BasePage {
  /** The whole address, including any path that the journey's pages share, such as `/parking-appeal/your-details`. */
  url: PageUrl;
  text: { en: PageText; cy: PageText };
  /** A Nunjucks template under `src/main/steps`. Leave out to show the title, then the fields. */
  template?: string;
}

/** A page that asks questions. Users can't go past it until they have submitted valid answers. */
export interface QuestionPage<Schema extends z.ZodObject = z.ZodObject> extends BasePage {
  /**
   * Checks what was typed, and tidies it into the answers that are kept. Errors must be an {@link ErrorCode}. Answers
   * are stored in the session as JSON, so they can't be things like a `Date`.
   */
  schema: Schema;
  /** How to show each question in the schema. Anything else in a request is ignored. */
  fields: Record<keyof z.input<Schema>, FormField>;
}

/** A page that asks nothing, so it never stops users reaching later pages. */
export type InformationPage = BasePage;

export type Page = QuestionPage | InformationPage;

export const isQuestionPage = (page: Page): page is QuestionPage => 'schema' in page;

/** The answers a page collects, once they are valid. */
export type AnswersTo<P> = P extends QuestionPage<infer Schema> ? z.output<Schema> : never;

type ErrorText<Schema extends z.ZodObject> = Record<keyof z.input<Schema>, Partial<Record<ErrorCode, string>>>;

/**
 * Describes a page that asks questions. This only adds type checks: every question needs a field and error wording, and
 * the Welsh text must have everything that the English has.
 */
export const definePage = <Schema extends z.ZodObject, Text extends PageText & { errors: ErrorText<Schema> }>(page: {
  url: PageUrl;
  schema: Schema;
  fields: QuestionPage<Schema>['fields'];
  text: { en: Text; cy: NoInfer<Text> };
  template?: string;
}): QuestionPage<Schema> => page;

/** Describes a page that asks nothing, with the same check on the Welsh text. */
export const defineInformationPage = <Text extends PageText>(page: {
  url: PageUrl;
  text: { en: Text; cy: NoInfer<Text> };
  template?: string;
}): InformationPage => page;
