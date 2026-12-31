/**
 * How a journey's answers are saved in CCD.
 *
 * Answers are only ever sent to CCD. The session is where the app reads them from, so nothing converts them back.
 */
import { isEqual, merge } from 'lodash';

import { CaseDate } from '../../app/case/case';

/** Values to send to CCD, by CCD field name. Null blanks a field. */
export type CcdData = Record<string, unknown>;

/** Converts a date to the format that CCD needs, such as `1980-03-27`. */
export const toCcdDate = ({ day, month, year }: CaseDate): string =>
  `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;

/**
 * A journey's CCD case type, events and fields. It uses them to convert the journey's answers to what CCD expects.
 */
export class CcdDetails<Answers> {
  readonly caseType: string;
  readonly events: { create: string; update: string; submit: string };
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
   *     dateOfBirth: date => ({ appellantDateOfBirth: toCcdDate(date) })
   *     witnessName: name => ({ witness: { name } })
   *     witnessPhoneNumber: phoneNumber => ({ witness: { phoneNumber } })
   *
   * As with `witness` here, several answers can be parts of one CCD field, even if they are asked on different pages. The
   * parts are merged.
   */
  readonly fields: { [Question in keyof Answers]-?: string | ((answer: Required<Answers>[Question]) => CcdData) };

  constructor(details: Pick<CcdDetails<Answers>, 'caseType' | 'events' | 'fields'>) {
    this.caseType = details.caseType;
    this.events = details.events;
    this.fields = details.fields;
  }

  /**
   * Converts answers to CCD's field names and formats. Questions that haven't been answered are left out.
   *
   * For example, with the `fields` in the examples above:
   *
   *     toCcdData({
   *       dateOfBirth: { day: '27', month: '03', year: '1980' },
   *       witnessName: 'Jo Jones',
   *       witnessPhoneNumber: '01234 567890',
   *     })
   *
   * returns:
   *
   *     {
   *       appellantDateOfBirth: '1980-03-27',
   *       witness: { name: 'Jo Jones', phoneNumber: '01234 567890' },
   *     }
   */
  toCcdData(answers: Partial<Answers>): CcdData {
    const data: CcdData = {};
    for (const question in answers) {
      const answer = answers[question];
      const field = this.fields[question];
      if (answer !== undefined) {
        merge(data, typeof field === 'string' ? { [field]: answer } : field(answer));
      }
    }
    return data;
  }

  /**
   * Works out what to send to CCD when the user's answers change: the CCD fields that are different.
   *
   * CCD replaces the whole of each field that it is sent. So if a field is made from several answers, all of them are
   * sent, even if only one has changed. For example, if the user corrects the witness's phone number:
   *
   *     toCcdUpdate(
   *       { fullName: 'Sam Smith', witnessName: 'Jo Jones', witnessPhoneNumber: '01234 567809' },
   *       { fullName: 'Sam Smith', witnessName: 'Jo Jones', witnessPhoneNumber: '01234 567890' }
   *     )
   *
   * returns the whole of `witness`, but not the user's name, which hasn't changed:
   *
   *     { witness: { name: 'Jo Jones', phoneNumber: '01234 567890' } }
   *
   * If no answer uses a field any more, it is blanked. For example, if the user now says that there was no witness:
   *
   *     toCcdUpdate(
   *       { fullName: 'Sam Smith', witnessName: 'Jo Jones', witnessPhoneNumber: '01234 567890' },
   *       { fullName: 'Sam Smith' }
   *     )
   *
   * returns:
   *
   *     { witness: null }
   *
   * @param oldAnswers every answer in the journey, before the change
   * @param newAnswers every answer in the journey, after the change
   */
  toCcdUpdate(oldAnswers: Partial<Answers>, newAnswers: Partial<Answers>): CcdData {
    const oldData = this.toCcdData(oldAnswers);
    const newData = this.toCcdData(newAnswers);

    const update: CcdData = {};
    for (const field of Object.keys(newData)) {
      if (!isEqual(newData[field], oldData[field])) {
        update[field] = newData[field];
      }
    }
    for (const field of Object.keys(oldData)) {
      if (!(field in newData)) {
        update[field] = null;
      }
    }
    return update;
  }
}
