/**
 * How a journey's answers are saved in CCD.
 *
 * Answers are only ever sent to CCD. The session is where the app reads them from, so nothing converts them back.
 */
import { isEqual, merge } from 'lodash';

import { CaseDate } from '../../app/case/case';
import type { Language } from '../../steps/common/common.content';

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
  /** The CCD jurisdiction that the case type belongs to. Only needed for uploading files, to say which cases they are for. */
  readonly jurisdiction: string;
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
  /**
   * Any other CCD fields to save when the user submits, which aren't answers to questions. `language` is the one the user
   * has chosen for the service.
   */
  readonly extraFieldsOnSubmit?: (language: Language) => CcdData;

  constructor(
    details: Pick<CcdDetails<Answers>, 'caseType' | 'jurisdiction' | 'events' | 'fields' | 'extraFieldsOnSubmit'>
  ) {
    this.caseType = details.caseType;
    this.jurisdiction = details.jurisdiction;
    this.events = details.events;
    this.fields = details.fields;
    this.extraFieldsOnSubmit = details.extraFieldsOnSubmit;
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

  /**
   * Works out what to send to CCD when the user submits: every answer, whether or not it was saved earlier. It also blanks
   * any field that was sent earlier in the journey but isn't used by any answer now. Usually those are blank already, and
   * this makes sure of it. So whatever happened on the way, the submitted case has the answers that the user checked.
   *
   * For example, if the user first gave a witness, then said that there wasn't one:
   *
   *     toCcdSubmission({ fullName: 'Sam Smith' }, ['appellantName', 'witness'], 'en')
   *
   * returns:
   *
   *     { appellantName: 'Sam Smith', witness: null }
   *
   * along with any `extraFieldsOnSubmit`.
   *
   * @param answers every answer in the journey
   * @param sentFields the name of every CCD field that has been sent for this case
   */
  toCcdSubmission(answers: Partial<Answers>, sentFields: string[], language: Language): CcdData {
    const submission: CcdData = {};
    for (const field of sentFields) {
      submission[field] = null;
    }
    Object.assign(submission, this.toCcdData(answers), this.extraFieldsOnSubmit?.(language));
    return submission;
  }
}
