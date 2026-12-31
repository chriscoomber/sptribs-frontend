/**
 * How a journey's answers are saved in CCD.
 *
 * Answers are only ever sent to CCD. The session is where the app reads them from, so nothing converts them back.
 */
import { InformationPage } from '../page';

/** Values to send to CCD, by CCD field name. Null blanks a field. */
export type CcdData = Record<string, unknown>;

export interface CcdDetails<Answers> {
  caseType: string;
  events: { create: string; update: string; submit: string };
  /**
   * The case is created once this page is complete, with every answer so far. After that, each question page is saved as
   * the user continues. Every user must go through this page.
   */
  createCaseAfter: InformationPage;
  /**
   * Where each answer is saved. An answer that is missing from here doesn't compile. No two answers can use the same CCD
   * field.
   *
   * Usually this is the name of a CCD field, and the answer is saved there as it is:
   *
   *     fullName: 'appellantName'
   *
   * Use a function if CCD needs the answer in another format, or if it is part of a larger field. It returns the CCD
   * fields to save:
   *
   *     dateOfBirth: ({ day, month, year }) => ({ appellantDateOfBirth: `${year}-${month}-${day}` })
   *     witnessName: name => ({ witness: { name } })
   */
  fields: { [Question in keyof Answers]-?: string | ((answer: Required<Answers>[Question]) => CcdData) };
}

/** Converts answers to CCD's field names and formats. */
export const toCcdData = <Answers>(ccd: CcdDetails<Answers>, answers: Partial<Answers>): CcdData => {
  const data: CcdData = {};
  for (const question in answers) {
    const answer = answers[question];
    const field = ccd.fields[question];
    if (answer !== undefined) {
      Object.assign(data, typeof field === 'string' ? { [field]: answer } : field(answer));
    }
  }
  return data;
};

/** Blanks the CCD fields that these answers were saved in. */
export const toBlankCcdData = <Answers>(ccd: CcdDetails<Answers>, answers: Partial<Answers>): CcdData =>
  Object.fromEntries(Object.keys(toCcdData(ccd, answers)).map(field => [field, null]));
