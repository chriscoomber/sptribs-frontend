import { Page } from '../page';

/** Values to send to CCD, by CCD field name. Null blanks a field. */
export type CcdData = Record<string, unknown>;

/** How a journey's answers are saved in CCD. */
export interface CcdDetails<Answers = any> {
  caseType: string;
  events: { create: string; update: string; submit: string };
  /**
   * The case is created once this page is complete, with every answer so far. After that, each question page is saved as
   * the user continues. Every user must go through this page.
   */
  createCaseAfter: Page;
  /**
   * Where each answer is saved: the name of a CCD field, or a function for an answer that needs converting or is part of
   * a larger field. No two answers can use the same CCD field. An answer that is missing from here doesn't compile.
   */
  fields: { [Name in keyof Answers]-?: string | ((answer: Answers[Name]) => CcdData) };
}

/** Converts answers to CCD's field names and formats. */
export const toCcdData = (ccd: CcdDetails, answers: Record<string, unknown>): CcdData =>
  Object.assign(
    {},
    ...Object.entries(answers)
      .filter(([, answer]) => answer !== undefined)
      .map(([name, answer]) => {
        const field = ccd.fields[name];
        return typeof field === 'function' ? field(answer) : { [field]: answer };
      })
  );

/** Blanks the CCD fields that these answers were saved in. */
export const toBlankCcdData = (ccd: CcdDetails, answers: Record<string, unknown>): CcdData =>
  Object.fromEntries(Object.keys(toCcdData(ccd, answers)).map(field => [field, null]));
