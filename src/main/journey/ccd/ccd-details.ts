/**
 * How a journey's answers are saved in CCD.
 *
 * Answers are only ever sent to CCD. The session is where the app reads them from, so nothing converts them back.
 */
import { merge } from 'lodash';

/** Values to send to CCD, by CCD field name. Null blanks a field. */
export type CcdData = Record<string, unknown>;

export interface CcdDetails<Answers> {
  caseType: string;
  events: { create: string; update: string; submit: string };
  /**
   * Where each answer is saved. An answer that is missing from here doesn't compile.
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
   *     witnessPhoneNumber: phoneNumber => ({ witness: { phoneNumber } })
   *
   * As with `witness` here, several answers can be parts of one CCD field, even if they are asked on different pages. The
   * parts are merged.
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
      merge(data, typeof field === 'string' ? { [field]: answer } : field(answer));
    }
  }
  return data;
};

/**
 * What to send to CCD after some answers change: every CCD field that they are saved in, or null for a field that no
 * answer uses any more.
 *
 * CCD replaces the whole of each field that it is sent. So if a field is made from several answers, all of them have to
 * be sent, even if only one has changed.
 *
 * @param answers every answer in the journey, after the change
 * @param changed the answers that were added or removed. An answer that was replaced can be given twice: old and new.
 */
export const toCcdUpdate = <Answers>(
  ccd: CcdDetails<Answers>,
  answers: Partial<Answers>,
  changed: Partial<Answers>[]
): CcdData => {
  const data = toCcdData(ccd, answers);
  const changedFields = changed.flatMap(group => Object.keys(toCcdData(ccd, group)));
  return Object.fromEntries(changedFields.map(field => [field, data[field] ?? null]));
};
