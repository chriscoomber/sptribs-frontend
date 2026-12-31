import { ErrorCode } from '../../journey/error-codes';
import { validate } from '../../journey/form';
import { ControllerClass, QuestionPage, isQuestionPage } from '../../journey/page';

import { CicAnswers, NEW_CIC_APPEAL } from './journey';

const TEXT = 'Sam Smith';
const LINK = '[Sam](https://example.com)';
const HTML = '<b>Sam</b>';
const EMAIL = 'sam@example.com';
const PHONE = '01632 960 001';

const DOCUMENT = { id: '1', name: 'form.pdf', url: 'http://cdam/1', binaryUrl: 'http://cdam/1/binary' };

const date = (day: string, month: string, year: string) => ({ day, month, year });
const tomorrow = (() => {
  const day = new Date();
  day.setDate(day.getDate() + 1);
  return date(`${day.getDate()}`, `${day.getMonth() + 1}`, `${day.getFullYear()}`);
})();

const requiredText: [unknown, ErrorCode][] = [
  [undefined, ErrorCode.REQUIRED],
  ['', ErrorCode.REQUIRED],
  ['  ', ErrorCode.REQUIRED],
];
const linkOrHtml: [unknown, ErrorCode][] = [
  [LINK, ErrorCode.CONTAINS_MARKDOWN_LINK],
  [HTML, ErrorCode.CONTAINS_INVALID_CHARACTERS],
];
const plainText: [unknown, ErrorCode][] = [...requiredText, ...linkOrHtml];
const email: [unknown, ErrorCode][] = [...requiredText, ['sam', ErrorCode.INVALID]];
const phone: [unknown, ErrorCode][] = [
  ...requiredText,
  ['01632', ErrorCode.INVALID],
  ['a phone number', ErrorCode.INVALID],
];
const realDate: [unknown, ErrorCode][] = [
  [undefined, ErrorCode.REQUIRED],
  [date('', '', ''), ErrorCode.REQUIRED],
  [date('', '2', '1990'), ErrorCode.INCOMPLETE_DAY],
  [date('1', '', '1990'), ErrorCode.INCOMPLETE_MONTH],
  [date('1', '2', ''), ErrorCode.INCOMPLETE_YEAR],
  [date('', '', '1990'), ErrorCode.INCOMPLETE_DAY_AND_MONTH],
  [date('', '2', ''), ErrorCode.INCOMPLETE_DAY_AND_YEAR],
  [date('1', '', ''), ErrorCode.INCOMPLETE_MONTH_AND_YEAR],
  [date('32', '2', '1990'), ErrorCode.INVALID_DAY],
  [date('1', '13', '1990'), ErrorCode.INVALID_MONTH],
  [date('1', '2', '90'), ErrorCode.INVALID_YEAR],
  [date('30', '2', '1990'), ErrorCode.INVALID],
];

interface Question {
  valid: unknown;
  /** What the valid answer is kept as, if that is different from what was entered. */
  keptAs?: unknown;
  invalid: [unknown, ErrorCode][];
}

/** A valid answer to each question, and every way that it can be wrong. */
const QUESTIONS: Record<keyof CicAnswers, Question> = {
  subjectFullName: { valid: TEXT, invalid: plainText },
  subjectDateOfBirth: {
    valid: date(' 1', '2 ', '1990'),
    keptAs: date('1', '2', '1990'),
    invalid: [
      ...realDate,
      [tomorrow, ErrorCode.INVALID_DATE_IN_FUTURE],
      [date('31', '12', '1899'), ErrorCode.INVALID_DATE_OBSOLETE],
    ],
  },
  subjectEmailAddress: { valid: ` ${EMAIL} `, keptAs: EMAIL, invalid: email },
  subjectContactNumber: { valid: ` ${PHONE} `, keptAs: PHONE, invalid: phone },
  subjectAgreeContact: {
    valid: ['', 'Yes'],
    keptAs: 'Yes',
    invalid: [
      [undefined, ErrorCode.REQUIRED],
      ['', ErrorCode.REQUIRED],
    ],
  },
  representation: { valid: 'No', invalid: [[undefined, ErrorCode.REQUIRED]] },
  representationQualified: { valid: 'Yes', invalid: [[undefined, ErrorCode.REQUIRED]] },
  representativeFullName: { valid: TEXT, invalid: plainText },
  representativeOrganisationName: { valid: TEXT, invalid: plainText },
  representativeContactNumber: { valid: PHONE, invalid: phone },
  representativeEmailAddress: { valid: EMAIL, invalid: email },
  cicaReferenceNumber: { valid: 'x1234', keptAs: 'X1234', invalid: [...plainText, ['1234', ErrorCode.INVALID]] },
  initialCicaDecisionDate: { valid: date('1', '2', '2025'), invalid: realDate },
  tribunalFormDocuments: { valid: [DOCUMENT], invalid: [[[], ErrorCode.REQUIRED]] },
  supportingDocuments: { valid: [DOCUMENT], invalid: [[[], ErrorCode.REQUIRED]] },
  otherInfoDocuments: { valid: [], invalid: [] },
  additionalInformation: { valid: '', invalid: linkOrHtml },
  pcqId: { valid: undefined, invalid: [] },
};

/** Submits a valid answer to every question on the page, except for the one being tested. */
const submit = (
  page: QuestionPage<Partial<CicAnswers>, ControllerClass<CicAnswers>>,
  question: string,
  answer: unknown
) => {
  const input = Object.fromEntries(Object.keys(page.fields).map(name => [name, QUESTIONS[name].valid]));
  return validate(page, { ...input, [question]: answer });
};

describe.each(
  NEW_CIC_APPEAL.pages
    .map(({ page }) => page)
    .filter(isQuestionPage)
    .flatMap(page => Object.keys(page.fields).map(question => ({ question, page })))
)('$question', ({ question, page }) => {
  const { valid, keptAs, invalid }: Question = QUESTIONS[question];

  test('accepts a valid answer', () => {
    expect(submit(page, question, valid)).toEqual({
      answers: expect.objectContaining({ [question]: keptAs ?? valid }),
    });
  });

  for (const [answer, errorCode] of invalid) {
    test(`rejects ${JSON.stringify(answer)} as ${errorCode}, with wording in both languages`, () => {
      expect(submit(page, question, answer)).toEqual({
        errors: [expect.objectContaining({ propertyName: question, errorType: errorCode })],
      });
      expect(page.text.en.errors![question][errorCode]).toBeTruthy();
      expect(page.text.cy.errors![question][errorCode]).toBeTruthy();
    });
  }
});
